from django.urls import path
from .views import ExpressInterestView, InterestListView, RespondInterestView, ShortlistView

urlpatterns = [
    path("interests/", InterestListView.as_view(), name="interest-list"),
    path("interest/<str:profile_code>/", ExpressInterestView.as_view(), name="express-interest"),
    path("interest/<int:interest_id>/respond/", RespondInterestView.as_view(), name="respond-interest"),
    path("shortlist/", ShortlistView.as_view(), name="shortlist"),
]
