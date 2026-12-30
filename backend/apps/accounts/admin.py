
from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.core.exceptions import ValidationError
from django.utils import timezone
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
        "is_email_verified",
        "is_suspended",
        "is_staff",
        "is_active",
    )

    list_filter = (
        "gender",
        "is_mobile_verified",
        "is_email_verified",
        "is_suspended",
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
        "reviewed_at",
    )

    search_fields = (
        "user__email",
        "user__first_name",
        "user__mobile_number",
    )

    ordering = ("-uploaded_at",)

    list_per_page = 25

    actions = (
        "approve_selected_documents",
    )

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

    @admin.action(description="Approve selected ID documents")
    def approve_selected_documents(self, request, queryset):
        updated = 0

        for document in queryset:
            if document.status == "Approved":
                continue

            document.status = "Approved"
            document.rejection_reason = ""
            document.reviewed_by = request.user
            document.reviewed_at = timezone.now()

            document.save(
                update_fields=[
                    "status",
                    "rejection_reason",
                    "reviewed_by",
                    "reviewed_at",
                ]
            )

            updated += 1

        self.message_user(
            request,
            f"{updated} ID document(s) approved successfully.",
            messages.SUCCESS,
        )

    def save_model(self, request, obj, form, change):

        if change:
            previous = IDDocument.objects.get(pk=obj.pk)

            if previous.status != obj.status:

                if obj.status == "Rejected" and not obj.rejection_reason.strip():
                    raise ValidationError(
                        "Please provide a rejection reason before rejecting this document."
                    )

                obj.reviewed_by = request.user
                obj.reviewed_at = timezone.now()

                if obj.status == "Approved":
                    obj.rejection_reason = ""

                elif obj.status == "Pending":
                    obj.reviewed_by = None
                    obj.reviewed_at = None
                    obj.rejection_reason = ""

        super().save_model(request, obj, form, change)
