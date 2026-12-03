import hashlib
import hmac
import uuid
from django.conf import settings
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import MembershipPlan, Payment, PaymentWebhookEvent, ProfileView, Subscription
from .services import activate_subscription_for_payment


class PlanListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        plans = MembershipPlan.objects.filter(is_active=True).order_by("price_inr")
        return Response({
            "results": [
                {
                    "id": p.id,
                    "name": p.name,
                    "price_inr": p.price_inr,
                    "profile_view_limit": p.profile_view_limit,
                    "validity_days": p.validity_days,
                }
                for p in plans
            ]
        })


class MySubscriptionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sub = (
            Subscription.objects.filter(user=request.user, is_active=True, expires_at__gt=timezone.now())
            .select_related("plan", "usage")
            .order_by("-expires_at")
            .first()
        )
        unlocked_codes = list(
            ProfileView.objects.filter(viewer=request.user)
            .select_related("viewed_profile")
            .values_list("viewed_profile__profile_code", flat=True)
        )
        payments = [
            {
                "id": pay.id,
                "plan": pay.plan.name,
                "amount_inr": pay.amount_inr,
                "razorpay_order_id": pay.razorpay_order_id,
                "status": pay.status,
                "created_at": pay.created_at.isoformat(),
            }
            for pay in Payment.objects.filter(user=request.user).select_related("plan").order_by("-created_at")[:20]
        ]
        if not sub:
            return Response({
                "active": False,
                "plan_name": "Free Registration",
                "total_quota": 0,
                "views_used": 0,
                "remaining_views": 0,
                "expires_at": None,
                "unlocked_profile_codes": unlocked_codes,
                "payments": payments,
            })
        usage = getattr(sub, "usage", None)
        return Response({
            "active": True,
            "plan_name": sub.plan.name,
            "total_quota": usage.total_quota if usage else sub.plan.profile_view_limit,
            "views_used": usage.views_used if usage else 0,
            "remaining_views": usage.remaining_views if usage else 0,
            "expires_at": sub.expires_at.isoformat(),
            "unlocked_profile_codes": unlocked_codes,
            "payments": payments,
        })


class CreateRazorpayOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan_id = request.data.get("plan_id")
        plan = MembershipPlan.objects.filter(id=plan_id, is_active=True).first()
        if not plan:
            return Response({"detail": "Membership plan not found."}, status=404)

        order_id = f"order_AY_{uuid.uuid4().hex[:12]}"
        if settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
            import razorpay
            client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
            rzp_order = client.order.create({
                "amount": plan.price_inr * 100,
                "currency": "INR",
                "payment_capture": 1,
            })
            order_id = rzp_order["id"]

        payment = Payment.objects.create(
            user=request.user,
            plan=plan,
            razorpay_order_id=order_id,
            amount_inr=plan.price_inr,
            status="Created",
        )
        return Response({
            "order_id": payment.razorpay_order_id,
            "amount_inr": plan.price_inr,
            "amount_paise": plan.price_inr * 100,
            "currency": "INR",
            "plan_name": plan.name,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID,
        }, status=status.HTTP_201_CREATED)


class VerifyRazorpayPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("razorpay_order_id", "")
        payment_id = request.data.get("razorpay_payment_id", "")
        signature = request.data.get("razorpay_signature", "")

        payment = Payment.objects.filter(razorpay_order_id=order_id, user=request.user).first()
        if not payment:
            return Response({"detail": "Order not found."}, status=404)

        if settings.RAZORPAY_KEY_SECRET:
            expected = hmac.new(
                settings.RAZORPAY_KEY_SECRET.encode(),
                f"{order_id}|{payment_id}".encode(),
                hashlib.sha256,
            ).hexdigest()
            if not hmac.compare_digest(signature, expected):
                return Response({"detail": "Invalid Razorpay payment signature."}, status=400)
        elif not settings.DEBUG:
            return Response({"detail": "Razorpay secret not configured."}, status=500)

        payment.razorpay_payment_id = payment_id or f"pay_AY_{uuid.uuid4().hex[:10]}"
        payment.save(update_fields=["razorpay_payment_id"])
        sub = activate_subscription_for_payment(payment)
        return Response({
            "status": "activated",
            "plan_name": sub.plan.name,
            "remaining_views": sub.usage.remaining_views,
            "expires_at": sub.expires_at.isoformat(),
        })


class RazorpayWebhookView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        sig = request.headers.get("X-Razorpay-Signature", "")
        expected = hmac.new(
            settings.RAZORPAY_WEBHOOK_SECRET.encode(),
            request.body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return Response({"detail": "Invalid signature."}, status=400)

        event_id = request.headers.get("X-Razorpay-Event-Id") or request.data.get("event", "")
        if PaymentWebhookEvent.objects.filter(event_id=event_id).exists():
            return Response({"status": "duplicate_ignored"})

        PaymentWebhookEvent.objects.create(event_id=event_id, payload=request.data)
        order_id = request.data.get("payload", {}).get("payment", {}).get("entity", {}).get("order_id")
        payment = Payment.objects.filter(razorpay_order_id=order_id).first()
        if payment:
            activate_subscription_for_payment(payment)
        return Response({"status": "processed"})
