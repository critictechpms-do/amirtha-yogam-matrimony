
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from .models import Payment, ProfileView, Subscription, SubscriptionUsage


class QuotaExceededError(Exception):
    pass


@transaction.atomic
def activate_subscription_for_payment(payment: Payment) -> Subscription:
    """
    Retain historical subscription activation for previously
    captured and verified payments.
    """

    locked = (
        Payment.objects.select_for_update()
        .select_related("user", "plan")
        .get(pk=payment.pk)
    )

    if locked.status != "Captured" or not locked.razorpay_payment_id:
        raise ValueError("A verified captured payment is required.")

    existing = Subscription.objects.filter(
        user=locked.user,
        plan=locked.plan,
        is_active=True,
        expires_at__gt=timezone.now(),
    ).order_by("-starts_at").first()

    if existing:
        return existing

    now = timezone.now()

    subscription = Subscription.objects.create(
        user=locked.user,
        plan=locked.plan,
        is_active=True,
        expires_at=now + timedelta(days=locked.plan.validity_days),
    )

    SubscriptionUsage.objects.create(
        subscription=subscription,
        total_quota=locked.plan.profile_view_limit,
        views_used=0,
    )

    return subscription


@transaction.atomic
def unlock_profile_for_user(user, profile):
    """
    Allow authenticated users to view approved profiles for free.
    No paid subscription or profile-view quota is required.
    """

    if not user or not user.is_authenticated:
        raise PermissionError("Login is required to view profiles.")

    if profile.status != "Approved":
        raise PermissionError("This profile is not approved.")

    if profile.user_id == user.id or user.is_staff:
        return None

    existing_view = ProfileView.objects.filter(
        viewer=user,
        viewed_profile=profile,
    ).first()

    if existing_view:
        return None

    ProfileView.objects.create(
        viewer=user,
        viewed_profile=profile,
        subscription=None,
    )

    return None
