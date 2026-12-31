
from django.conf import settings
from django.db import models


class CustomerProfile(models.Model):
    STATUS_CHOICES = [
        ("Pending Approval", "Pending Approval"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
        ("Suspended", "Suspended"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile"
    )
    profile_code = models.CharField(
        max_length=16,
        unique=True,
        db_index=True
    )
    display_name = models.CharField(max_length=120)
    gender = models.CharField(max_length=16, db_index=True)

    # Date of birth; age will be calculated from this in the API.
    date_of_birth = models.DateField(
        null=True,
        blank=True,
        db_index=True
    )
    age = models.PositiveSmallIntegerField(db_index=True)

    height_cm = models.PositiveSmallIntegerField(default=165)
    marital_status = models.CharField(max_length=32, db_index=True)
    mother_tongue = models.CharField(
        max_length=32,
        default="Tamil",
        db_index=True
    )
    religion = models.CharField(max_length=32, default="Hindu")
    community = models.CharField(max_length=64, blank=True)
    location = models.CharField(max_length=120, db_index=True)
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default="Pending Approval",
        db_index=True
    )
    is_verified = models.BooleanField(default=False, db_index=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class EducationDetails(models.Model):
    profile = models.OneToOneField(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="education"
    )
    highest_education = models.CharField(max_length=120)
    degree = models.CharField(max_length=120, blank=True)
    college = models.CharField(max_length=160, blank=True)


class CareerDetails(models.Model):
    profile = models.OneToOneField(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="career"
    )
    occupation = models.CharField(max_length=120)
    designation = models.CharField(max_length=120, blank=True)
    company_name = models.CharField(max_length=120, blank=True)
    annual_income_range = models.CharField(max_length=64, blank=True)
    work_location = models.CharField(max_length=120, blank=True)


class FamilyDetails(models.Model):
    profile = models.OneToOneField(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="family"
    )
    father_occupation = models.CharField(max_length=120, blank=True)
    mother_occupation = models.CharField(max_length=120, blank=True)
    brothers_count = models.PositiveSmallIntegerField(default=0)
    sisters_count = models.PositiveSmallIntegerField(default=0)
    family_type = models.CharField(max_length=32, default="Nuclear")
    family_values = models.CharField(max_length=64, default="Traditional")
    native_place = models.CharField(max_length=120, blank=True)


class HoroscopeDetails(models.Model):
    profile = models.OneToOneField(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="horoscope"
    )
    rasi = models.CharField(max_length=32, blank=True)
    nakshatra = models.CharField(max_length=32, blank=True)
    lagnam = models.CharField(max_length=32, blank=True)
    gothram = models.CharField(max_length=64, blank=True)
    birth_time = models.CharField(max_length=32, blank=True)
    birth_place = models.CharField(max_length=120, blank=True)
    horoscope_document_url = models.URLField(blank=True)


class PartnerPreferences(models.Model):
    profile = models.OneToOneField(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="preferences"
    )
    preferred_age_min = models.PositiveSmallIntegerField(default=21)
    preferred_age_max = models.PositiveSmallIntegerField(default=35)
    preferred_location = models.CharField(max_length=120, blank=True)
    expectations = models.TextField(blank=True)


class ProfilePhoto(models.Model):
    profile = models.ForeignKey(
        CustomerProfile,
        on_delete=models.CASCADE,
        related_name="photos"
    )
    image_url = models.URLField()
    is_primary = models.BooleanField(default=False)
    moderation_status = models.CharField(max_length=24, default="Pending")
    uploaded_at = models.DateTimeField(auto_now_add=True)
