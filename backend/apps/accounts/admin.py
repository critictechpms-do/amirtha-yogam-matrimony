
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from unfold.admin import ModelAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin, ModelAdmin):

    list_display = (
        "email",
        "first_name",
        "mobile_number",
        "gender",
        "is_mobile_verified",
        "is_staff",
        "is_active",
    )

    list_filter = (
        "gender",
        "is_mobile_verified",
        "is_staff",
        "is_active",
    )

    search_fields = (
        "email",
        "first_name",
        "mobile_number",
    )

    ordering = ("-date_joined",)

    list_per_page = 25

    readonly_fields = (
        "last_login",
        "date_joined",
    )
