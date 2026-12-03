from django.contrib import admin
from .models import MembershipPlan, Payment, PaymentWebhookEvent, ProfileView, Subscription, SubscriptionUsage


@admin.register(MembershipPlan)
class MembershipPlanAdmin(admin.ModelAdmin):
    list_display = ("name", "price_inr", "profile_view_limit", "validity_days", "is_active")


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ("user", "plan", "is_active", "starts_at", "expires_at")


admin.site.register(SubscriptionUsage)
admin.site.register(ProfileView)
admin.site.register(Payment)
admin.site.register(PaymentWebhookEvent)
