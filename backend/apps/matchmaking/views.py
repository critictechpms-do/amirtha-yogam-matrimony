from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.profiles.models import CustomerProfile
from .models import ProfileInterest, ShortlistedProfile


class InterestListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sent = [
            {
                "profile_code": i.receiver_profile.profile_code,
                "display_name": i.receiver_profile.display_name,
                "location": i.receiver_profile.location,
                "status": i.status,
                "created_at": i.created_at.isoformat(),
            }
            for i in ProfileInterest.objects.filter(sender=request.user).select_related("receiver_profile").order_by("-created_at")
        ]
        received = [
            {
                "id": i.id,
                "sender_email": i.sender.email,
                "sender_name": i.sender.first_name or i.sender.email,
                "status": i.status,
                "created_at": i.created_at.isoformat(),
            }
            for i in ProfileInterest.objects.filter(receiver_profile__user=request.user).select_related("sender").order_by("-created_at")
        ]
        return Response({"sent": sent, "received": received})


class ExpressInterestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, profile_code):
        profile = CustomerProfile.objects.filter(profile_code=profile_code, status="Approved").first()
        if not profile:
            return Response({"detail": "Profile not found."}, status=404)
        interest, created = ProfileInterest.objects.get_or_create(sender=request.user, receiver_profile=profile)
        return Response({"profile_code": profile_code, "status": interest.status, "created": created})


class RespondInterestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, interest_id):
        new_status = request.data.get("status")
        if new_status not in ("Accepted", "Declined"):
            return Response({"detail": "Status must be Accepted or Declined."}, status=400)
        interest = ProfileInterest.objects.filter(id=interest_id, receiver_profile__user=request.user).first()
        if not interest:
            return Response({"detail": "Interest not found."}, status=404)
        interest.status = new_status
        interest.save(update_fields=["status"])
        return Response({"id": interest.id, "status": interest.status})


class ShortlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        codes = list(
            ShortlistedProfile.objects.filter(user=request.user)
            .select_related("profile")
            .values_list("profile__profile_code", flat=True)
        )
        return Response({"profile_codes": codes})

    def post(self, request):
        profile_code = request.data.get("profile_code")
        profile = CustomerProfile.objects.filter(profile_code=profile_code, status="Approved").first()
        if not profile:
            return Response({"detail": "Profile not found."}, status=404)
        existing = ShortlistedProfile.objects.filter(user=request.user, profile=profile).first()
        if existing:
            existing.delete()
            return Response({"profile_code": profile_code, "shortlisted": False})
        ShortlistedProfile.objects.create(user=request.user, profile=profile)
        return Response({"profile_code": profile_code, "shortlisted": True})
