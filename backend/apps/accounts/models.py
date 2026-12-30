
import os
import uuid
from datetime import date

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from django.db import models


def validate_adult(dob):
    today = date.today()
    age = today.year - dob.year - (
        (today.month, today.day) < (dob.month, dob.day)
    )

    if age < 18:
        raise ValidationError(
            "Members must be at least 18 years old."
        )


def validate_id_document_size(file):
    max_size = 5 * 1024 * 1024  # 5 MB

    if file.size > max_size:
        raise ValidationError(
            "ID document must not exceed 5 MB."
        )


def id_document_upload_path(instance, filename):
    extension = os.path.splitext(filename)[1].lower()
    return f"private/id_documents/{uuid.uuid4().hex}{extension}"


class User(AbstractUser):
    CREATED_BY_CHOICES = [
        ("Self", "Self"),
        ("Parent", "Parent"),
        ("Guardian", "Guardian"),
        ("Sibling", "Sibling"),
        ("Relative", "Relative"),
    ]

    email = models.EmailField(unique=True)

    mobile_number = models.CharField(
        max_length=15,
        unique=True,
        null=True,
        blank=True,
    )

    gender = models.CharField(
        max_length=16,
        choices=[
            ("Bride", "Bride"),
            ("Groom", "Groom"),
        ],
        blank=True,
    )

    date_of_birth = models.DateField(
        null=True,
        blank=True,
        validators=[validate_adult],
    )

    marital_status = models.CharField(
        max_length=32,
        default="Never Married",
    )

    profile_created_by = models.CharField(
        max_length=20,
        choices=CREATED_BY_CHOICES,
        default="Self",
    )

    is_mobile_verified = models.BooleanField(default=False)
    is_email_verified = models.BooleanField(default=False)

    terms_accepted_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    is_suspended = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]


class IDDocument(models.Model):
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
    ]

    DOCUMENT_TYPE_CHOICES = [
        ("Aadhaar", "Aadhaar Card"),
        ("PAN", "PAN Card"),
        ("Passport", "Passport"),
        ("Driving License", "Driving License"),
        ("Voter ID", "Voter ID"),
        ("Other", "Other"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="id_document",
    )

    document_type = models.CharField(
        max_length=30,
        choices=DOCUMENT_TYPE_CHOICES,
    )

    document_file = models.FileField(
        upload_to=id_document_upload_path,
        validators=[
            FileExtensionValidator(
                allowed_extensions=["pdf", "jpg", "jpeg", "png"]
            ),
            validate_id_document_size,
        ],
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending",
    )

    rejection_reason = models.TextField(
        blank=True,
    )

    uploaded_at = models.DateTimeField(
        auto_now_add=True,
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_id_documents",
    )

    def __str__(self):
        return f"{self.user.email} - {self.document_type} - {self.status}"
