from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from .models import Payment, ProfileView, Subscription, SubscriptionUsage

class QuotaExceededError(Exception):
    pass

@transaction.atomic
def activate_subscription_for_payment(payment: Payment) -> Subscription:
    if payment.status == "Captured":
        return Subscription.objects.filter(user=payment.user, plan=payment.plan, is_active=True).latest("starts_at")
    payment.status = "Captured"
    payment.save(update_fields=["status"])
    sub = Subscription.objects.create(
        user=payment.user,
        plan=payment.plan,
        is_active=True,
        expires_at=timezone.now() + timedelta(days=payment.plan.validity_days),
    )
    SubscriptionUsage.objects.create(subscription=sub, total_quota=payment.plan.profile_view_limit, views_used=0)
    return sub

@transaction.atomic
def unlock_profile_for_user(user, profile):
    if profile.user_id == user.id or user.is_staff:
        return None
    if ProfileView.objects.filter(viewer=user, viewed_profile=profile).exists():
        sub = Subscription.objects.filter(user=user, is_active=True, expires_at__gt=timezone.now()).first()
        return sub.usage if sub else None

    sub = (
        Subscription.objects.select_for_update()
        .filter(user=user, is_active=True, expires_at__gt=timezone.now())
        .order_by("-expires_at")
        .first()
    )
    if not sub:
        raise QuotaExceededError("Active membership required to view full profiles.")

    usage = SubscriptionUsage.objects.select_for_update().get(subscription=sub)
    if usage.remaining_views <= 0:
        raise QuotaExceededError("Profile view quota exhausted. Please upgrade or renew.")

    ProfileView.objects.create(viewer=user, viewed_profile=profile, subscription=sub)
    usage.views_used += 1
    usage.save(update_fields=["views_used"])
    return usage
