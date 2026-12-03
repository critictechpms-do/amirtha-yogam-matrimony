from django.urls import path
from .views import MyProfileView, ProfileDetailUnlockView, ProfileListCreateView

urlpatterns = [
    path("", ProfileListCreateView.as_view(), name="profile-list-create"),
    path("me/", MyProfileView.as_view(), name="my-profile"),
    path("<str:profile_code>/", ProfileDetailUnlockView.as_view(), name="profile-detail-unlock"),
]
