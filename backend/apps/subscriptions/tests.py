from django.contrib.auth import get_user_model
from django.test import TestCase
from apps.profiles.models import CustomerProfile
from .models import MembershipPlan, Payment
from .services import QuotaExceededError, activate_subscription_for_payment, unlock_profile_for_user

User = get_user_model()

class QuotaEnforcementTests(TestCase):
    def setUp(self):
        self.plan = MembershipPlan.objects.create(name="Amirtha Basic", price_inr=500, profile_view_limit=10, validity_days=90)
        self.buyer = User.objects.create_user(username="buyer", email="buyer@example.com", password="Password123!")
        self.profiles = []
        for i in range(11):
            owner = User.objects.create_user(username=f"u{i}", email=f"u{i}@example.com", password="Password123!")
            self.profiles.append(
                CustomerProfile.objects.create(
                    user=owner, profile_code=f"AY-20{i:02d}", display_name=f"Member {i}",
                    gender="Bride", age=25, marital_status="Never Married", location="Chennai", status="Approved"
                )
            )

    def test_ten_unique_profile_quota(self):
        payment = Payment.objects.create(user=self.buyer, plan=self.plan, razorpay_order_id="order_test_1", amount_inr=500)
        sub = activate_subscription_for_payment(payment)
        self.assertEqual(sub.usage.remaining_views, 10)

        # Open 1st profile -> 9 remaining
        usage = unlock_profile_for_user(self.buyer, self.profiles[0])
        self.assertEqual(usage.remaining_views, 9)

        # Reopen same profile -> still 9 remaining
        usage = unlock_profile_for_user(self.buyer, self.profiles[0])
        self.assertEqual(usage.remaining_views, 9)

        # Open 9 more unique profiles -> 0 remaining
        for i in range(1, 10):
            usage = unlock_profile_for_user(self.buyer, self.profiles[i])
        self.assertEqual(usage.remaining_views, 0)

        # 11th unique profile must be blocked
        with self.assertRaises(QuotaExceededError):
            unlock_profile_for_user(self.buyer, self.profiles[10])
