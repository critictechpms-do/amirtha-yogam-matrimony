
from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import (
    CareerDetails,
    CustomerProfile,
    EducationDetails,
    FamilyDetails,
    HoroscopeDetails,
    PartnerPreferences,
    ProfilePhoto,
)


@admin.register(CustomerProfile)
class CustomerProfileAdmin(ModelAdmin):
    list_display = (
        "profile_code",
        "display_name",
        "gender",
        "age",
        "location",
        "status",
        "is_verified",
    )

    list_filter = (
        "status",
        "gender",
        "is_verified",
    )

    search_fields = (
        "profile_code",
        "display_name",
        "location",
    )

    list_per_page = 20
    ordering = ("-id",)


@admin.register(ProfilePhoto)
class ProfilePhotoAdmin(ModelAdmin):
    list_display = (
        "profile",
        "is_primary",
        "moderation_status",
        "uploaded_at",
    )

    list_filter = (
        "moderation_status",
        "is_primary",
    )

    list_per_page = 20


@admin.register(EducationDetails)
class EducationDetailsAdmin(ModelAdmin):
    list_display = ("id",)
    search_fields = ("id",)


@admin.register(CareerDetails)
class CareerDetailsAdmin(ModelAdmin):
    list_display = ("id",)


@admin.register(FamilyDetails)
class FamilyDetailsAdmin(ModelAdmin):
    list_display = ("id",)


@admin.register(HoroscopeDetails)
class HoroscopeDetailsAdmin(ModelAdmin):
    list_display = ("id",)


@admin.register(PartnerPreferences)
class PartnerPreferencesAdmin(ModelAdmin):
    list_display = ("id",)
