from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.profiles.models import CustomerProfile
from .models import Payment, ProfileView, Subscription, SubscriptionUsage


class QuotaExceededError(Exception):
    pass


@transaction.atomic
def activate_subscription_for_payment(payment: Payment) -> Subscription:
    """Activate only an already verified/captured payment; safe to retry."""
    locked = Payment.objects.select_for_update().select_related("user", "plan").get(pk=payment.pk)
    if locked.status != "Captured" or not locked.razorpay_payment_id:
        raise ValueError("A verified captured payment is required.")

    # This model has no payment-to-subscription FK. Reuse a current matching
    # subscription on callback retries to avoid duplicate active subscriptions.
    existing = Subscription.objects.filter(
        user=locked.user, plan=locked.plan, is_active=True, expires_at__gt=timezone.now()
    ).order_by("-starts_at").first()
    if existing:
        CustomerProfile.objects.filter(user=locked.user, status="Pending Approval").update(
            status="Approved", updated_at=timezone.now()
        )
        return existing

    now = timezone.now()
    subscription = Subscription.objects.create(
        user=locked.user, plan=locked.plan, is_active=True,
        expires_at=now + timedelta(days=locked.plan.validity_days),
    )
    SubscriptionUsage.objects.create(
        subscription=subscription, total_quota=locked.plan.profile_view_limit, views_used=0
    )
    CustomerProfile.objects.filter(user=locked.user, status="Pending Approval").update(
        status="Approved", updated_at=now
    )
    return subscription


@transaction.atomic
def unlock_profile_for_user(user, profile):
    if profile.user_id == user.id or user.is_staff:
        return None

    existing_view = ProfileView.objects.filter(viewer=user, viewed_profile=profile).exists()
    subscription = (
        Subscription.objects.select_for_update()
        .filter(user=user, is_active=True, expires_at__gt=timezone.now())
        .order_by("-expires_at").first()
    )
    if existing_view:
        return subscription.usage if subscription else None
    if not subscription:
        raise QuotaExceededError("Active membership required to view full profiles.")

    usage = SubscriptionUsage.objects.select_for_update().get(subscription=subscription)
    if usage.remaining_views <= 0:
        raise QuotaExceededError("Profile view quota exhausted. Please upgrade or renew.")

    ProfileView.objects.create(viewer=user, viewed_profile=profile, subscription=subscription)
    usage.views_used += 1
    usage.save(update_fields=["views_used"])
    return usage
