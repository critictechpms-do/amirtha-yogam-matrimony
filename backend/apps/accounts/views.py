import secrets
import time

from django.conf import settings
from django.contrib.auth.hashers import make_password, check_password
from django.core.cache import cache
from django.utils import timezone

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .sms import send_otp


OTP_EXPIRY_SECONDS = 300
OTP_MAX_ATTEMPTS = 5


def otp_cache_key(mobile):
    return f"amirtha_yogam_otp:{mobile}"


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data = request.data

        email = (data.get("email") or "").strip().lower()
        mobile = (data.get("mobile_number") or "").strip()
        password = data.get("password") or ""
        full_name = (data.get("full_name") or "").strip()
        gender = data.get("gender", "Bride")
        marital_status = data.get("marital_status", "Never Married")
        created_by = data.get("profile_created_by", "Self")

        if not email or not mobile or not full_name or len(password) < 8:
            return Response(
                {"detail": "Name, email, mobile number and a password of at least 8 characters are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if gender not in ["Bride", "Groom"]:
            return Response({"detail": "Invalid gender."}, status=400)

        valid_created_by = ["Self", "Parent", "Guardian", "Sibling", "Relative"]
        if created_by not in valid_created_by:
            return Response({"detail": "Invalid profile creator."}, status=400)

        if User.objects.filter(email=email).exists():
            return Response({"detail": "This email is already registered."}, status=400)

        if User.objects.filter(mobile_number=mobile).exists():
            return Response({"detail": "This mobile number is already registered."}, status=400)

        otp = f"{secrets.randbelow(1000000):06d}"

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=full_name,
            mobile_number=mobile,
            gender=gender,
            marital_status=marital_status,
            profile_created_by=created_by,
            terms_accepted_at=timezone.now(),
        )

        cache.set(
            otp_cache_key(mobile),
            {
                "otp_hash": make_password(otp),
                "attempts": 0,
                "expires_at": time.time() + OTP_EXPIRY_SECONDS,
            },
            timeout=OTP_EXPIRY_SECONDS,
        )

        try:
            send_otp(mobile, otp)
        except Exception:
            cache.delete(otp_cache_key(mobile))
            user.delete()
            return Response(
                {"detail": "Could not send verification OTP. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "id": user.id,
                "email": user.email,
                "otp_sent": True,
                "detail": "Verification OTP sent successfully.",
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        mobile = (request.data.get("mobile_number") or "").strip()
        otp = (request.data.get("otp") or "").strip()

        if not mobile or len(otp) != 6 or not otp.isdigit():
            return Response(
                {"detail": "Enter a valid six-digit OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(mobile_number=mobile).first()

        if not user:
            return Response({"detail": "Invalid mobile number or OTP."}, status=400)

        if user.is_mobile_verified:
            return Response({"verified": True, "detail": "Mobile number is already verified."})

        key = otp_cache_key(mobile)
        challenge = cache.get(key)

        if not challenge:
            return Response(
                {"detail": "OTP expired. Please register again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        remaining = int(challenge["expires_at"] - time.time())

        if remaining <= 0:
            cache.delete(key)
            return Response({"detail": "OTP expired. Please register again."}, status=400)

        if challenge["attempts"] >= OTP_MAX_ATTEMPTS:
            cache.delete(key)
            return Response(
                {"detail": "Too many incorrect attempts. Please register again."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        if not check_password(otp, challenge["otp_hash"]):
            challenge["attempts"] += 1

            if challenge["attempts"] >= OTP_MAX_ATTEMPTS:
                cache.delete(key)
                return Response(
                    {"detail": "Too many incorrect attempts. Please register again."},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

            cache.set(key, challenge, timeout=remaining)

            return Response(
                {
                    "detail": "Incorrect OTP.",
                    "attempts_remaining": OTP_MAX_ATTEMPTS - challenge["attempts"],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.is_mobile_verified = True
        user.save(update_fields=["is_mobile_verified"])

        cache.delete(key)

        return Response({
            "verified": True,
            "detail": "Mobile number verified successfully.",
        })


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        u = request.user

        return Response({
            "id": u.id,
            "email": u.email,
            "full_name": u.first_name,
            "mobile_number": u.mobile_number,
            "gender": u.gender,
            "marital_status": u.marital_status,
            "profile_created_by": u.profile_created_by,
            "is_mobile_verified": u.is_mobile_verified,
            "is_email_verified": u.is_email_verified,
            "is_staff": u.is_staff,
        })