from django.contrib import admin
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
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("profile_code", "display_name", "gender", "age", "location", "status", "is_verified")
    list_filter = ("status", "gender", "is_verified")
    search_fields = ("profile_code", "display_name", "location")


@admin.register(ProfilePhoto)
class ProfilePhotoAdmin(admin.ModelAdmin):
    list_display = ("profile", "is_primary", "moderation_status", "uploaded_at")
    list_filter = ("moderation_status", "is_primary")


admin.site.register(EducationDetails)
admin.site.register(CareerDetails)
admin.site.register(FamilyDetails)
admin.site.register(HoroscopeDetails)
admin.site.register(PartnerPreferences)
