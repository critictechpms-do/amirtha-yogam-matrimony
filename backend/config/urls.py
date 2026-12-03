from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

def health_check(_request):
    return JsonResponse({"status": "ok", "service": "amirtha-yogam-api"})

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/profiles/", include("apps.profiles.urls")),
    path("api/matchmaking/", include("apps.matchmaking.urls")),
    path("api/subscriptions/", include("apps.subscriptions.urls")),
    path("api/admin/", include("apps.administration.urls")),
]
