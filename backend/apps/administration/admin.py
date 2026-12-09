
from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import AuditLog, Enquiry


@admin.register(Enquiry)
class EnquiryAdmin(ModelAdmin):
    list_display = (
        "name",
        "phone",
        "subject",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "name",
        "phone",
        "subject",
    )

    ordering = ("-created_at",)
    list_per_page = 25


@admin.register(AuditLog)
class AuditLogAdmin(ModelAdmin):
    list_display = (
        "actor",
        "action",
        "created_at",
    )

    list_filter = (
        "action",
        "created_at",
    )

    search_fields = (
        "action",
    )

    ordering = ("-created_at",)
    list_per_page = 25
