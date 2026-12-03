import uuid
from django.db import transaction
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.subscriptions.services import QuotaExceededError, unlock_profile_for_user
from .models import (
    CareerDetails,
    CustomerProfile,
    EducationDetails,
    FamilyDetails,
    HoroscopeDetails,
    PartnerPreferences,
)


def serialize_profile_summary(p):
    return {
        "profile_code": p.profile_code,
        "display_name": p.display_name,
        "gender": p.gender,
        "age": p.age,
        "height_cm": p.height_cm,
        "marital_status": p.marital_status,
        "location": p.location,
        "mother_tongue": p.mother_tongue,
        "religion": p.religion,
        "community": p.community,
        "is_verified": p.is_verified,
        "status": p.status,
    }


def serialize_profile_full(p):
    data = serialize_profile_summary(p)
    edu = getattr(p, "education", None)
    career = getattr(p, "career", None)
    family = getattr(p, "family", None)
    horoscope = getattr(p, "horoscope", None)
    prefs = getattr(p, "preferences", None)
    data.update({
        "education": edu.highest_education if edu else "",
        "college": edu.college if edu else "",
        "occupation": career.occupation if career else "",
        "income": career.annual_income_range if career else "",
        "work_location": career.work_location if career else "",
        "father_occ": family.father_occupation if family else "",
        "mother_occ": family.mother_occupation if family else "",
        "family_type": family.family_type if family else "",
        "family_values": family.family_values if family else "",
        "native_place": family.native_place if family else "",
        "rasi": horoscope.rasi if horoscope else "",
        "nakshatra": horoscope.nakshatra if horoscope else "",
        "lagnam": horoscope.lagnam if horoscope else "",
        "gothram": horoscope.gothram if horoscope else "",
        "preferred_location": prefs.preferred_location if prefs else "",
        "expectations": prefs.expectations if prefs else "",
    })
    return data


class ProfileListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get(self, request):
        qs = CustomerProfile.objects.filter(status="Approved").select_related("education", "career").order_by("-created_at")
        gender = request.query_params.get("gender")
        location = request.query_params.get("location")
        mother_tongue = request.query_params.get("mother_tongue")
        query = request.query_params.get("q")
        if gender and gender != "All":
            qs = qs.filter(gender__iexact=gender)
        if location and location != "All":
            qs = qs.filter(location__icontains=location)
        if mother_tongue and mother_tongue != "All":
            qs = qs.filter(mother_tongue__iexact=mother_tongue)
        if query:
            qs = qs.filter(profile_code__icontains=query) | qs.filter(display_name__icontains=query)

        results = [serialize_profile_summary(p) for p in qs[:50]]
        return Response({"count": len(results), "results": results})

    @transaction.atomic
    def post(self, request):
        d = request.data
        existing = CustomerProfile.objects.filter(user=request.user).first()
        code = existing.profile_code if existing else f"AY-{uuid.uuid4().hex[:6].upper()}"
        profile, _ = CustomerProfile.objects.update_or_create(
            user=request.user,
            defaults={
                "profile_code": code,
                "display_name": d.get("full_name", request.user.first_name or "Member"),
                "gender": d.get("gender", "Bride"),
                "age": int(d.get("age", 26)),
                "height_cm": int(d.get("height_cm", 165)),
                "marital_status": d.get("marital_status", "Never Married"),
                "mother_tongue": d.get("mother_tongue", "Tamil"),
                "religion": d.get("religion", "Hindu"),
                "community": d.get("community", ""),
                "location": d.get("work_location", "Chennai"),
                "status": "Pending Approval",
            },
        )
        EducationDetails.objects.update_or_create(
            profile=profile,
            defaults={"highest_education": d.get("education", ""), "college": d.get("college", "")},
        )
        CareerDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "occupation": d.get("occupation", ""),
                "annual_income_range": d.get("income", ""),
                "work_location": d.get("work_location", ""),
            },
        )
        FamilyDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "father_occupation": d.get("father_occ", ""),
                "mother_occupation": d.get("mother_occ", ""),
                "family_type": d.get("family_type", "Nuclear"),
                "family_values": d.get("family_values", "Traditional"),
                "native_place": d.get("native_place", ""),
            },
        )
        HoroscopeDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "rasi": d.get("rasi", ""),
                "nakshatra": d.get("nakshatra", ""),
                "lagnam": d.get("lagnam", ""),
                "gothram": d.get("gothram", ""),
            },
        )
        PartnerPreferences.objects.update_or_create(
            profile=profile,
            defaults={
                "preferred_location": d.get("pref_location", "Chennai"),
                "expectations": d.get("pref_expectations", ""),
            },
        )
        return Response({"profile_code": profile.profile_code, "status": profile.status}, status=status.HTTP_201_CREATED)


class MyProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = CustomerProfile.objects.filter(user=request.user).select_related(
            "education", "career", "family", "horoscope", "preferences"
        ).first()
        if not profile:
            return Response({"profile": None})
        return Response({"profile": serialize_profile_full(profile)})


class ProfileDetailUnlockView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, profile_code):
        profile = CustomerProfile.objects.filter(profile_code=profile_code, status="Approved").select_related(
            "education", "career", "family", "horoscope", "preferences"
        ).first()
        if not profile:
            return Response({"detail": "Profile not found or not approved."}, status=404)
        try:
            usage = unlock_profile_for_user(request.user, profile)
        except QuotaExceededError as exc:
            return Response({"detail": str(exc), "remaining_views": 0}, status=status.HTTP_403_FORBIDDEN)
        data = serialize_profile_full(profile)
        data["remaining_views"] = usage.remaining_views if usage else None
        return Response(data)
