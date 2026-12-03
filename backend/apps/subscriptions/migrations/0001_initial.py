from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("profiles", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="MembershipPlan",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=80)),
                ("price_inr", models.PositiveIntegerField()),
                ("profile_view_limit", models.PositiveIntegerField()),
                ("validity_days", models.PositiveIntegerField(default=90)),
                ("is_active", models.BooleanField(default=True)),
            ],
        ),
        migrations.CreateModel(
            name="PaymentWebhookEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("event_id", models.CharField(max_length=120, unique=True)),
                ("payload", models.JSONField()),
                ("processed_at", models.DateTimeField(auto_now_add=True)),
            ],
        ),
        migrations.CreateModel(
            name="Subscription",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("is_active", models.BooleanField(default=False)),
                ("starts_at", models.DateTimeField(auto_now_add=True)),
                ("expires_at", models.DateTimeField()),
                ("plan", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to="subscriptions.membershipplan")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="subscriptions", to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name="SubscriptionUsage",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("total_quota", models.PositiveIntegerField()),
                ("views_used", models.PositiveIntegerField(default=0)),
                ("subscription", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="usage", to="subscriptions.subscription")),
            ],
        ),
        migrations.CreateModel(
            name="Payment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("razorpay_order_id", models.CharField(max_length=80, unique=True)),
                ("razorpay_payment_id", models.CharField(blank=True, max_length=80)),
                ("amount_inr", models.PositiveIntegerField()),
                ("status", models.CharField(default="Created", max_length=24)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("plan", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to="subscriptions.membershipplan")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name="ProfileView",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("first_viewed_at", models.DateTimeField(auto_now_add=True)),
                ("subscription", models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to="subscriptions.subscription")),
                ("viewed_profile", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="profiles.customerprofile")),
                ("viewer", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "unique_together": {("viewer", "viewed_profile")},
            },
        ),
    ]
