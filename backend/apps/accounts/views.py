
import os
import time

from django.contrib.auth.hashers import check_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from rest_framework import permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, IDDocument


OTP_EXPIRY_SECONDS = 300
OTP_MAX_ATTEMPTS = 5

ALLOWED_ID_EXTENSIONS = {"pdf", "jpg", "jpeg", "png"}
MAX_ID_DOCUMENT_SIZE = 5 * 1024 * 1024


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
                {
                    "detail": (
                        "Name, email, mobile number and a password "
                        "of at least 8 characters are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if gender not in ["Bride", "Groom"]:
            return Response(
                {"detail": "Invalid gender."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        valid_created_by = [
            "Self", "Parent", "Guardian", "Sibling", "Relative"
        ]

        if created_by not in valid_created_by:
            return Response(
                {"detail": "Invalid profile creator."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(email=email).exists():
            return Response(
                {"detail": "This email is already registered."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(mobile_number=mobile).exists():
            return Response(
                {"detail": "This mobile number is already registered."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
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
        except Exception:
            return Response(
                {"detail": "Registration could not be completed. Please try again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "id": user.id,
                "email": user.email,
                "otp_sent": False,
                "detail": "Registered successfully!",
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
            return Response(
                {"detail": "Invalid mobile number or OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if user.is_mobile_verified:
            return Response({
                "verified": True,
                "detail": "Mobile number is already verified.",
            })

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
            return Response(
                {"detail": "OTP expired. Please register again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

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
                    "attempts_remaining": (
                        OTP_MAX_ATTEMPTS - challenge["attempts"]
                    ),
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


class IDDocumentUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        document_type = request.data.get("document_type")
        uploaded_file = request.FILES.get("document_file")

        valid_types = dict(IDDocument.DOCUMENT_TYPE_CHOICES)

        if document_type not in valid_types:
            return Response(
                {"detail": "Select a valid ID document type."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not uploaded_file:
            return Response(
                {"detail": "Please upload your ID document."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        extension = os.path.splitext(uploaded_file.name)[1].lower().lstrip(".")

        if extension not in ALLOWED_ID_EXTENSIONS:
            return Response(
                {"detail": "Only PDF, JPG, JPEG and PNG files are allowed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded_file.size <= 0:
            return Response(
                {"detail": "The uploaded document is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded_file.size > MAX_ID_DOCUMENT_SIZE:
            return Response(
                {"detail": "Maximum document size is 5 MB."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing = IDDocument.objects.filter(user=request.user).first()

        if existing and existing.status in ["Pending", "Approved"]:
            return Response(
                {
                    "detail": (
                        "Your document is already submitted or verified. "
                        "You cannot upload another document at this time."
                    ),
                    "verification_status": existing.status,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            if existing:
                old_file = existing.document_file

                with transaction.atomic():
                    existing.document_type = document_type
                    existing.document_file = uploaded_file
                    existing.status = "Pending"
                    existing.rejection_reason = ""
                    existing.reviewed_at = None
                    existing.reviewed_by = None

                    existing.full_clean()
                    existing.save()

                if old_file and old_file.name != existing.document_file.name:
                    old_file.delete(save=False)

                document = existing

            else:
                document = IDDocument(
                    user=request.user,
                    document_type=document_type,
                    document_file=uploaded_file,
                    status="Pending",
                )
                document.full_clean()
                document.save()

        except (ValidationError, ValueError, OSError) as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "detail": "ID document uploaded successfully.",
                "verification_status": document.status,
                "document_type": document.document_type,
            },
            status=status.HTTP_201_CREATED,
        )

    def get(self, request):
        document = IDDocument.objects.filter(user=request.user).first()

        if not document:
            return Response({
                "uploaded": False,
                "verification_status": "Not Submitted",
            })

        return Response({
            "uploaded": True,
            "document_type": document.document_type,
            "verification_status": document.status,
            "rejection_reason": document.rejection_reason,
            "uploaded_at": document.uploaded_at,
            "reviewed_at": document.reviewed_at,
        })


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        document = IDDocument.objects.filter(user=user).first()

        return Response({
            "id": user.id,
            "email": user.email,
            "full_name": user.first_name,
            "mobile_number": user.mobile_number,
            "gender": user.gender,
            "marital_status": user.marital_status,
            "profile_created_by": user.profile_created_by,
            "is_mobile_verified": user.is_mobile_verified,
            "is_email_verified": user.is_email_verified,
            "is_staff": user.is_staff,
            "is_suspended": user.is_suspended,
            "id_verification_status": (
                document.status if document else "Not Submitted"
            ),
        })
