
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthFlowTests(APITestCase):

    @patch("apps.accounts.views.send_otp")
    def test_register_verify_otp_and_login(self, mock_send_otp):
        # Register a new user without sending a real SMS.
        reg_res = self.client.post(
            reverse("register"),
            {
                "full_name": "Priya Venkatesh",
                "email": "priya@example.com",
                "mobile_number": "9840012345",
                "password": "Password123!",
                "gender": "Bride",
            },
            format="json",
        )

        self.assertEqual(
            reg_res.status_code,
            status.HTTP_201_CREATED,
            reg_res.data,
        )

        # Confirm the OTP sender was called.
        mock_send_otp.assert_called_once()

        # Capture the actual randomly generated OTP.
        generated_otp = mock_send_otp.call_args.args[1]

        self.assertEqual(len(generated_otp), 6)
        self.assertTrue(generated_otp.isdigit())

        # Verify using the actual generated OTP.
        otp_res = self.client.post(
            reverse("verify-otp"),
            {
                "mobile_number": "9840012345",
                "otp": generated_otp,
            },
            format="json",
        )

        self.assertEqual(
            otp_res.status_code,
            status.HTTP_200_OK,
            otp_res.data,
        )
        self.assertTrue(otp_res.data["verified"])

        # Test login after verification.
        login_res = self.client.post(
            reverse("token-obtain"),
            {
                "email": "priya@example.com",
                "password": "Password123!",
            },
            format="json",
        )

        self.assertEqual(
            login_res.status_code,
            status.HTTP_200_OK,
            login_res.data,
        )
        self.assertIn("access", login_res.data)
