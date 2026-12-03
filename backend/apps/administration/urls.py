from django.urls import path
from .views import (
    AdminApproveProfileView,
    AdminAuditLogListView,
    AdminEnquiryListView,
    AdminProfileListView,
    AdminRejectProfileView,
    EnquiryCreateView,
)

urlpatterns = [
    path("profiles/", AdminProfileListView.as_view(), name="admin-profile-list"),
    path("profiles/<str:profile_code>/approve/", AdminApproveProfileView.as_view(), name="admin-approve-profile"),
    path("profiles/<str:profile_code>/reject/", AdminRejectProfileView.as_view(), name="admin-reject-profile"),
    path("audit-logs/", AdminAuditLogListView.as_view(), name="admin-audit-logs"),
    path("enquiries/", EnquiryCreateView.as_view(), name="enquiry-create"),
    path("enquiries/list/", AdminEnquiryListView.as_view(), name="admin-enquiry-list"),
]
