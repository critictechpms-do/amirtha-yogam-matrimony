from django.conf import settings
from django.db import models
from apps.profiles.models import CustomerProfile

class MembershipPlan(models.Model):
    name = models.CharField(max_length=80)
    price_inr = models.PositiveIntegerField()
    profile_view_limit = models.PositiveIntegerField()
    validity_days = models.PositiveIntegerField(default=90)
    is_active = models.BooleanField(default=True)

class Subscription(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscriptions")
    plan = models.ForeignKey(MembershipPlan, on_delete=models.PROTECT)
    is_active = models.BooleanField(default=False)
    starts_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

class SubscriptionUsage(models.Model):
    subscription = models.OneToOneField(Subscription, on_delete=models.CASCADE, related_name="usage")
    total_quota = models.PositiveIntegerField()
    views_used = models.PositiveIntegerField(default=0)

    @property
    def remaining_views(self):
        return max(0, self.total_quota - self.views_used)

class ProfileView(models.Model):
    viewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    viewed_profile = models.ForeignKey(CustomerProfile, on_delete=models.CASCADE)
    subscription = models.ForeignKey(Subscription, on_delete=models.SET_NULL, null=True)
    first_viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("viewer", "viewed_profile")

class Payment(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    plan = models.ForeignKey(MembershipPlan, on_delete=models.PROTECT)
    razorpay_order_id = models.CharField(max_length=80, unique=True)
    razorpay_payment_id = models.CharField(max_length=80, blank=True)
    amount_inr = models.PositiveIntegerField()
    status = models.CharField(max_length=24, default="Created")
    created_at = models.DateTimeField(auto_now_add=True)

class PaymentWebhookEvent(models.Model):
    event_id = models.CharField(max_length=120, unique=True)
    payload = models.JSONField()
    processed_at = models.DateTimeField(auto_now_add=True)
