from datetime import date
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models

def validate_adult(dob):
    today = date.today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    if age < 18:
        raise ValidationError("Members must be at least 18 years old.")

class User(AbstractUser):
    CREATED_BY_CHOICES = [
        ("Self", "Self"),
        ("Parent", "Parent"),
        ("Guardian", "Guardian"),
        ("Sibling", "Sibling"),
        ("Relative", "Relative"),
    ]
    email = models.EmailField(unique=True)
    mobile_number = models.CharField(max_length=15, unique=True, null=True, blank=True)
    gender = models.CharField(max_length=16, choices=[("Bride", "Bride"), ("Groom", "Groom")], blank=True)
    date_of_birth = models.DateField(null=True, blank=True, validators=[validate_adult])
    marital_status = models.CharField(max_length=32, default="Never Married")
    profile_created_by = models.CharField(max_length=20, choices=CREATED_BY_CHOICES, default="Self")
    is_mobile_verified = models.BooleanField(default=False)
    is_email_verified = models.BooleanField(default=False)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)
    is_suspended = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]
