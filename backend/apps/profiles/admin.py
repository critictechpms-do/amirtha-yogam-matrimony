
from django.contrib import admin, messages
from django.utils import timezone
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
        "is_featured",
        "created_at",
    )

    list_filter = (
        "status",
        "gender",
        "is_verified",
        "is_featured",
        "religion",
        "mother_tongue",
    )

    search_fields = (
        "profile_code",
        "display_name",
        "location",
        "user__email",
        "user__mobile_number",
    )

    readonly_fields = (
        "profile_code",
        "created_at",
        "updated_at",
    )

    ordering = ("-created_at",)
    list_per_page = 25

    actions = (
        "approve_profiles",
        "reject_profiles",
        "suspend_profiles",
        "reactivate_profiles",
    )

    @admin.action(description="Approve selected profiles")
    def approve_profiles(self, request, queryset):
        updated = queryset.update(status="Approved")

        self.message_user(
            request,
            f"{updated} profile(s) approved.",
            messages.SUCCESS,
        )

    @admin.action(description="Reject selected profiles")
    def reject_profiles(self, request, queryset):
        updated = queryset.update(status="Rejected")

        self.message_user(
            request,
            f"{updated} profile(s) rejected.",
            messages.WARNING,
        )

    @admin.action(description="Suspend selected profiles")
    def suspend_profiles(self, request, queryset):
        updated = queryset.update(status="Suspended")

        self.message_user(
            request,
            f"{updated} profile(s) suspended.",
            messages.WARNING,
        )

    @admin.action(description="Reactivate selected profiles")
    def reactivate_profiles(self, request, queryset):
        updated = queryset.update(status="Approved")

        self.message_user(
            request,
            f"{updated} profile(s) reactivated.",
            messages.SUCCESS,
        )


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
        "uploaded_at",
    )

    search_fields = (
        "profile__profile_code",
        "profile__display_name",
        "profile__user__email",
    )

    ordering = ("-uploaded_at",)
    list_per_page = 25

    actions = (
        "approve_photos",
        "reject_photos",
    )

    @admin.action(description="Approve selected photos")
    def approve_photos(self, request, queryset):
        updated = queryset.update(
            moderation_status="Approved"
        )

        self.message_user(
            request,
            f"{updated} photo(s) approved.",
            messages.SUCCESS,
        )

    @admin.action(description="Reject selected photos")
    def reject_photos(self, request, queryset):
        updated = queryset.update(
            moderation_status="Rejected"
        )

        self.message_user(
            request,
            f"{updated} photo(s) rejected.",
            messages.WARNING,
        )


@admin.register(EducationDetails)
class EducationDetailsAdmin(ModelAdmin):
    list_display = ("profile", "highest_education", "degree", "college")
    search_fields = ("profile__profile_code", "highest_education", "degree")


@admin.register(CareerDetails)
class CareerDetailsAdmin(ModelAdmin):
    list_display = ("profile", "occupation", "designation", "work_location")
    search_fields = ("profile__profile_code", "occupation", "company_name")


@admin.register(FamilyDetails)
class FamilyDetailsAdmin(ModelAdmin):
    list_display = ("profile", "family_type", "native_place")
    search_fields = ("profile__profile_code", "native_place")


@admin.register(HoroscopeDetails)
class HoroscopeDetailsAdmin(ModelAdmin):
    list_display = ("profile", "rasi", "nakshatra", "lagnam")
    search_fields = ("profile__profile_code", "rasi", "nakshatra")


@admin.register(PartnerPreferences)
class PartnerPreferencesAdmin(ModelAdmin):
    list_display = (
        "profile",
        "preferred_age_min",
        "preferred_age_max",
        "preferred_location",
    )
    search_fields = ("profile__profile_code", "preferred_location")
