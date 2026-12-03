from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from apps.profiles.models import CustomerProfile

User = get_user_model()


class ProfileAndAdminFlowTests(APITestCase):
    def setUp(self):
        self.member = User.objects.create_user(
            username="member@example.com", email="member@example.com", password="Password123!", first_name="Karthik"
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com", email="admin@example.com", password="Password123!"
        )

    def test_create_and_admin_approve_profile(self):
        self.client.force_authenticate(user=self.member)
        res = self.client.post(
            reverse("profile-list-create"),
            {
                "full_name": "Karthik Subramanian",
                "gender": "Groom",
                "age": 28,
                "work_location": "Chennai",
                "education": "B.E. CSE",
                "occupation": "Software Engineer",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        code = res.data["profile_code"]
        self.assertEqual(res.data["status"], "Pending Approval")

        self.client.force_authenticate(user=self.admin)
        approve_res = self.client.post(reverse("admin-approve-profile", args=[code]), format="json")
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.assertEqual(CustomerProfile.objects.get(profile_code=code).status, "Approved")
