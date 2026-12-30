
from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import (
    Notification,
    ProfileInterest,
    ShortlistedProfile,
)


@admin.register(ProfileInterest)
class ProfileInterestAdmin(ModelAdmin):

    list_display = (
        "id",
        "sender",
        "receiver_profile",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "sender__email",
        "sender__first_name",
        "receiver_profile__profile_code",
        "receiver_profile__display_name",
    )

    ordering = ("-created_at",)
    list_per_page = 25


@admin.register(ShortlistedProfile)
class ShortlistedProfileAdmin(ModelAdmin):

    list_display = (
        "id",
        "user",
        "profile",
        "created_at",
    )

    search_fields = (
        "user__email",
        "profile__profile_code",
        "profile__display_name",
    )

    ordering = ("-created_at",)
    list_per_page = 25


@admin.register(Notification)
class NotificationAdmin(ModelAdmin):

    list_display = (
        "id",
        "user",
        "title",
        "is_read",
        "created_at",
    )

    list_filter = (
        "is_read",
        "created_at",
    )

    search_fields = (
        "user__email",
        "title",
        "body",
    )

    ordering = ("-created_at",)
    list_per_page = 25
