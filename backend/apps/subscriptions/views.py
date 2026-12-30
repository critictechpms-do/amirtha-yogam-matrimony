
import hashlib
import hmac

import razorpay

from django.conf import settings
from django.db import transaction

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    MembershipPlan,
    Payment,
    PaymentWebhookEvent,
    ProfileView,
)
from .services import activate_subscription_for_payment


def _razorpay_client():
    key_id = getattr(settings, "RAZORPAY_KEY_ID", "")
    secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")

    if not key_id or not secret:
        return None

    return razorpay.Client(auth=(key_id, secret))


class PlanListView(APIView):
    """
    Only free plans are exposed to customers.
    Paid membership plans are no longer offered.
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request):

        plans = MembershipPlan.objects.filter(
            is_active=True,
            price_inr=0,
        ).order_by("price_inr")

        return Response({
            "results": [
                {
                    "id": plan.id,
                    "name": plan.name,
                    "price_inr": 0,
                    "profile_view_limit": 0,
                    "validity_days": plan.validity_days,
                }
                for plan in plans
            ]
        })


class MySubscriptionView(APIView):
    """
    Every registered member has free profile access.
    Existing payment history is retained for reference.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        unlocked = list(
            ProfileView.objects.filter(
                viewer=request.user
            ).values_list(
                "viewed_profile__profile_code",
                flat=True,
            )
        )

        payments = [
            {
                "id": payment.id,
                "plan": payment.plan.name,
                "amount_inr": payment.amount_inr,
                "razorpay_order_id": payment.razorpay_order_id,
                "status": payment.status,
                "created_at": payment.created_at.isoformat(),
            }
            for payment in (
                Payment.objects.filter(user=request.user)
                .select_related("plan")
                .order_by("-created_at")[:20]
            )
        ]

        return Response({
            "active": False,
            "plan_name": "Free Registration",
            "total_quota": 0,
            "views_used": len(unlocked),
            "remaining_views": None,
            "expires_at": None,
            "unlocked_profile_codes": unlocked,
            "payments": payments,
            "free_profile_access": True,
        })


class CreateRazorpayOrderView(APIView):
    """
    New paid membership purchases are disabled.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        return Response(
            {
                "detail": (
                    "Paid memberships are no longer available. "
                    "Registration and profile browsing are free."
                ),
                "free_registration": True,
            },
            status=status.HTTP_410_GONE,
        )


class VerifyRazorpayPaymentView(APIView):
    """
    Allows verification of an already-created Razorpay order.
    This preserves completion of payments initiated before
    paid membership sales were disabled.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        order_id = request.data.get(
            "razorpay_order_id", ""
        )
        payment_id = request.data.get(
            "razorpay_payment_id", ""
        )
        signature = request.data.get(
            "razorpay_signature", ""
        )

        if not all([order_id, payment_id, signature]):
            return Response(
                {
                    "detail": "Missing Razorpay payment details."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment = (
            Payment.objects.filter(
                razorpay_order_id=order_id,
                user=request.user,
            )
            .select_related("plan")
            .first()
        )

        if not payment:
            return Response(
                {"detail": "Order not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        client = _razorpay_client()

        if client is None:
            return Response(
                {
                    "detail": "Razorpay is not configured."
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:

            client.utility.verify_payment_signature({
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            })

            gateway_payment = client.payment.fetch(payment_id)

            if (
                gateway_payment.get("order_id") != order_id
                or gateway_payment.get("status") != "captured"
                or gateway_payment.get("amount")
                != payment.amount_inr * 100
                or gateway_payment.get("currency") != "INR"
            ):
                return Response(
                    {
                        "detail": (
                            "Payment is not captured or does not "
                            "match the order."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        except Exception:
            return Response(
                {
                    "detail": "Razorpay payment verification failed."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():

            locked = (
                Payment.objects.select_for_update()
                .select_related("plan", "user")
                .get(pk=payment.pk)
            )

            if locked.status != "Captured":

                locked.razorpay_payment_id = payment_id
                locked.status = "Captured"

                locked.save(
                    update_fields=[
                        "razorpay_payment_id",
                        "status",
                    ]
                )

                activate_subscription_for_payment(locked)

        return Response({
            "status": "verified",
            "detail": "Existing payment verified successfully.",
            "free_profile_access": True,
        })


class RazorpayWebhookView(APIView):
    """
    Retains secure webhook processing for existing Razorpay
    orders and historical payment records.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):

        secret = getattr(
            settings,
            "RAZORPAY_WEBHOOK_SECRET",
            "",
        )

        if not secret:
            return Response(
                {
                    "detail": (
                        "Razorpay webhook secret is not configured."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        signature = request.headers.get(
            "X-Razorpay-Signature",
            "",
        )

        expected = hmac.new(
            secret.encode(),
            request.body,
            hashlib.sha256,
        ).hexdigest()

        if (
            not signature
            or not hmac.compare_digest(signature, expected)
        ):
            return Response(
                {"detail": "Invalid webhook signature."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.data.get("event") != "payment.captured":
            return Response({"status": "event_ignored"})

        entity = (
            request.data.get("payload", {})
            .get("payment", {})
            .get("entity", {})
        )

        order_id = entity.get("order_id")
        payment_id = entity.get("id")

        if not order_id or not payment_id:
            return Response(
                {
                    "detail": (
                        "Webhook payment details are incomplete."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        event_id = (
            request.headers.get("X-Razorpay-Event-Id")
            or hashlib.sha256(request.body).hexdigest()
        )

        with transaction.atomic():

            payment = (
                Payment.objects.select_for_update()
                .filter(razorpay_order_id=order_id)
                .select_related("plan", "user")
                .first()
            )

            if not payment:
                return Response(
                    {"detail": "Matching order not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if (
                entity.get("status") != "captured"
                or entity.get("amount")
                != payment.amount_inr * 100
                or entity.get("currency") != "INR"
            ):
                return Response(
                    {
                        "detail": (
                            "Captured payment details do not match."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            event, created = PaymentWebhookEvent.objects.get_or_create(
                event_id=event_id,
                defaults={"payload": request.data},
            )

            if not created:
                return Response({
                    "status": "duplicate_ignored"
                })

            if payment.status != "Captured":

                payment.razorpay_payment_id = payment_id
                payment.status = "Captured"

                payment.save(
                    update_fields=[
                        "razorpay_payment_id",
                        "status",
                    ]
                )

                activate_subscription_for_payment(payment)

        return Response({"status": "processed"})
