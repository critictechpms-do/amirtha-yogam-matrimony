
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from unfold.admin import ModelAdmin

from .models import User, IDDocument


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


@admin.register(IDDocument)
class IDDocumentAdmin(ModelAdmin):

    list_display = (
        "user",
        "document_type",
        "status",
        "uploaded_at",
        "reviewed_at",
        "reviewed_by",
    )

    list_filter = (
        "status",
        "document_type",
        "uploaded_at",
    )

    search_fields = (
        "user__email",
        "user__first_name",
        "user__mobile_number",
    )

    ordering = ("-uploaded_at",)

    list_per_page = 25

    readonly_fields = (
        "user",
        "document_type",
        "document_file",
        "uploaded_at",
        "reviewed_at",
        "reviewed_by",
    )

    fields = (
        "user",
        "document_type",
        "document_file",
        "status",
        "rejection_reason",
        "uploaded_at",
        "reviewed_at",
        "reviewed_by",
    )
