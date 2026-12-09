from django.urls import path

from .views import (
    MyProfileView,
    ProfileDetailUnlockView,
    ProfileListCreateView,
    ProfilePhotoUploadView,
)

urlpatterns = [
    path("", ProfileListCreateView.as_view(), name="profile-list-create"),
    path("me/", MyProfileView.as_view(), name="my-profile"),

    # Keep this before the dynamic profile_code route.
    path(
        "photos/upload/",
        ProfilePhotoUploadView.as_view(),
        name="profile-photo-upload",
    ),

    path(
        "<str:profile_code>/",
        ProfileDetailUnlockView.as_view(),
        name="profile-detail-unlock",
    ),
]