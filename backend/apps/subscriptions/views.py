import hashlib
import hmac

import razorpay

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import MembershipPlan, Payment, PaymentWebhookEvent, ProfileView, Subscription
from .services import activate_subscription_for_payment


def _razorpay_client():
    key_id = getattr(settings, "RAZORPAY_KEY_ID", "")
    secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
    if not key_id or not secret:
        return None
    return razorpay.Client(auth=(key_id, secret))


class PlanListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        plans = MembershipPlan.objects.filter(is_active=True).order_by("price_inr")
        return Response({"results": [{
            "id": p.id, "name": p.name, "price_inr": p.price_inr,
            "profile_view_limit": p.profile_view_limit, "validity_days": p.validity_days,
        } for p in plans]})


class MySubscriptionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sub = (Subscription.objects.filter(
            user=request.user, is_active=True, expires_at__gt=timezone.now()
        ).select_related("plan", "usage").order_by("-expires_at").first())
        unlocked = list(ProfileView.objects.filter(viewer=request.user).values_list(
            "viewed_profile__profile_code", flat=True
        ))
        payments = [{
            "id": p.id, "plan": p.plan.name, "amount_inr": p.amount_inr,
            "razorpay_order_id": p.razorpay_order_id, "status": p.status,
            "created_at": p.created_at.isoformat(),
        } for p in Payment.objects.filter(user=request.user).select_related("plan").order_by("-created_at")[:20]]
        if not sub:
            return Response({"active": False, "plan_name": "Free Registration",
                "total_quota": 0, "views_used": 0, "remaining_views": 0,
                "expires_at": None, "unlocked_profile_codes": unlocked, "payments": payments})
        usage = getattr(sub, "usage", None)
        return Response({"active": True, "plan_name": sub.plan.name,
            "total_quota": usage.total_quota if usage else sub.plan.profile_view_limit,
            "views_used": usage.views_used if usage else 0,
            "remaining_views": usage.remaining_views if usage else 0,
            "expires_at": sub.expires_at.isoformat(),
            "unlocked_profile_codes": unlocked, "payments": payments})


class CreateRazorpayOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan = MembershipPlan.objects.filter(id=request.data.get("plan_id"), is_active=True).first()
        if not plan:
            return Response({"detail": "Membership plan not found."}, status=404)
        client = _razorpay_client()
        if client is None:
            return Response({"detail": "Razorpay is not configured on the server."}, status=503)
        try:
            order = client.order.create({"amount": plan.price_inr * 100, "currency": "INR", "payment_capture": 1})
        except Exception:
            return Response({"detail": "Could not create Razorpay order."}, status=502)
        payment = Payment.objects.create(user=request.user, plan=plan,
            razorpay_order_id=order["id"], amount_inr=plan.price_inr, status="Created")
        return Response({"order_id": payment.razorpay_order_id,
            "amount_inr": payment.amount_inr, "amount_paise": payment.amount_inr * 100,
            "currency": "INR", "plan_name": plan.name,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID}, status=status.HTTP_201_CREATED)


class VerifyRazorpayPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("razorpay_order_id", "")
        payment_id = request.data.get("razorpay_payment_id", "")
        signature = request.data.get("razorpay_signature", "")
        if not all([order_id, payment_id, signature]):
            return Response({"detail": "Missing Razorpay payment details."}, status=400)
        payment = Payment.objects.filter(razorpay_order_id=order_id, user=request.user).select_related("plan").first()
        if not payment:
            return Response({"detail": "Order not found."}, status=404)
        client = _razorpay_client()
        if client is None:
            return Response({"detail": "Razorpay is not configured."}, status=503)
        try:
            client.utility.verify_payment_signature({
                "razorpay_order_id": order_id, "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            })
            gateway_payment = client.payment.fetch(payment_id)
            if (gateway_payment.get("order_id") != order_id
                or gateway_payment.get("status") != "captured"
                or gateway_payment.get("amount") != payment.amount_inr * 100
                or gateway_payment.get("currency") != "INR"):
                return Response({"detail": "Payment is not captured or does not match the order."}, status=400)
        except Exception:
            return Response({"detail": "Razorpay payment verification failed."}, status=400)
        with transaction.atomic():
            locked = Payment.objects.select_for_update().get(pk=payment.pk)
            if locked.status != "Captured":
                locked.razorpay_payment_id = payment_id
                locked.status = "Captured"
                locked.save(update_fields=["razorpay_payment_id", "status"])
            sub = activate_subscription_for_payment(locked)
        usage = getattr(sub, "usage", None)
        return Response({"status": "activated", "plan_name": sub.plan.name,
            "remaining_views": usage.remaining_views if usage else 0,
            "expires_at": sub.expires_at.isoformat()})


class RazorpayWebhookView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        secret = getattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
        if not secret:
            return Response({"detail": "Razorpay webhook secret is not configured."}, status=503)
        signature = request.headers.get("X-Razorpay-Signature", "")
        expected = hmac.new(secret.encode(), request.body, hashlib.sha256).hexdigest()
        if not signature or not hmac.compare_digest(signature, expected):
            return Response({"detail": "Invalid webhook signature."}, status=400)

        if request.data.get("event") != "payment.captured":
            return Response({"status": "event_ignored"})
        entity = request.data.get("payload", {}).get("payment", {}).get("entity", {})
        order_id, payment_id = entity.get("order_id"), entity.get("id")
        if not order_id or not payment_id:
            return Response({"detail": "Webhook payment details are incomplete."}, status=400)

        event_id = request.headers.get("X-Razorpay-Event-Id") or hashlib.sha256(request.body).hexdigest()
        with transaction.atomic():
            payment = Payment.objects.select_for_update().filter(razorpay_order_id=order_id).select_related("plan").first()
            if not payment:
                return Response({"detail": "Matching order not found."}, status=404)
            if (entity.get("status") != "captured"
                or entity.get("amount") != payment.amount_inr * 100
                or entity.get("currency") != "INR"):
                return Response({"detail": "Captured payment details do not match."}, status=400)
            event, created = PaymentWebhookEvent.objects.get_or_create(
                event_id=event_id, defaults={"payload": request.data}
            )
            if not created:
                return Response({"status": "duplicate_ignored"})
            if payment.status != "Captured":
                payment.razorpay_payment_id = payment_id
                payment.status = "Captured"
                payment.save(update_fields=["razorpay_payment_id", "status"])
            activate_subscription_for_payment(payment)
        return Response({"status": "processed"})
