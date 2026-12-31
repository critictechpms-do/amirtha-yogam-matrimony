
import io
import uuid
from datetime import date

import cloudinary
import cloudinary.uploader

from PIL import (
    Image,
    ImageDraw,
    ImageFont,
    ImageOps,
    UnidentifiedImageError,
)

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date

from .astrology import calculate_vedic_birth_details

from rest_framework import permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.subscriptions.services import unlock_profile_for_user

from .models import (
    CareerDetails,
    CustomerProfile,
    EducationDetails,
    FamilyDetails,
    HoroscopeDetails,
    PartnerPreferences,
    ProfilePhoto,
)


MAX_PHOTO_BYTES = 5 * 1024 * 1024
MAX_PHOTOS_PER_PROFILE = 5
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


# =====================================================
# DATE OF BIRTH AND AGE
# =====================================================

def calculate_age(dob):
    """Calculate completed years from date of birth."""
    today = timezone.localdate()

    return (
        today.year
        - dob.year
        - ((today.month, today.day) < (dob.month, dob.day))
    )


def validate_date_of_birth(value):
    if not value:
        return None

    dob = parse_date(str(value))

    if not dob:
        raise ValueError(
            "Enter a valid Date of Birth in YYYY-MM-DD format."
        )

    if dob > timezone.localdate():
        raise ValueError(
            "Date of Birth cannot be in the future."
        )

    age = calculate_age(dob)

    if age < 18 or age > 100:
        raise ValueError(
            "Profile registration is allowed only for ages 18 to 100."
        )

    return dob


# =====================================================
# PHOTO SERIALIZATION
# =====================================================

def _approved_photo_payload(profile, include_pending=False):

    photos_query = profile.photos.all()

    if not include_pending:
        photos_query = photos_query.filter(
            moderation_status="Approved"
        )

    photos = list(
        photos_query.order_by(
            "-is_primary",
            "-uploaded_at",
        )
    )

    return [
        {
            "id": photo.id,
            "image_url": photo.image_url,
            "is_primary": photo.is_primary,
            "moderation_status": photo.moderation_status,
        }
        for photo in photos
    ]


# =====================================================
# PROFILE SERIALIZATION
# =====================================================

def serialize_profile_summary(profile, include_pending=False):

    photos = _approved_photo_payload(
        profile,
        include_pending=include_pending,
    )

    primary_photo = next(
        (photo for photo in photos if photo["is_primary"]),
        None,
    )

    if primary_photo is None and photos:
        primary_photo = photos[0]

    return {
        "profile_code": profile.profile_code,
        "display_name": profile.display_name,
        "gender": profile.gender,
        "date_of_birth": (
            profile.date_of_birth.isoformat()
            if profile.date_of_birth else None
        ),
        "age": profile.age,
        "height_cm": profile.height_cm,
        "marital_status": profile.marital_status,
        "location": profile.location,
        "mother_tongue": profile.mother_tongue,
        "religion": profile.religion,
        "community": profile.community,
        "is_verified": profile.is_verified,
        "status": profile.status,
        "primary_photo_url": (
            primary_photo["image_url"]
            if primary_photo else None
        ),
        "photos": photos,
    }


def serialize_profile_full(profile, include_pending=False):

    data = serialize_profile_summary(
        profile,
        include_pending=include_pending,
    )

    education = getattr(profile, "education", None)
    career = getattr(profile, "career", None)
    family = getattr(profile, "family", None)
    horoscope = getattr(profile, "horoscope", None)
    preferences = getattr(profile, "preferences", None)

    data.update({
        "education": (
            education.highest_education if education else ""
        ),
        "college": education.college if education else "",
        "occupation": career.occupation if career else "",
        "income": (
            career.annual_income_range if career else ""
        ),
        "work_location": (
            career.work_location if career else ""
        ),
        "father_occ": (
            family.father_occupation if family else ""
        ),
        "mother_occ": (
            family.mother_occupation if family else ""
        ),
        "family_type": (
            family.family_type if family else ""
        ),
        "family_values": (
            family.family_values if family else ""
        ),
        "native_place": (
            family.native_place if family else ""
        ),
        "rasi": horoscope.rasi if horoscope else "",
        "nakshatra": (
            horoscope.nakshatra if horoscope else ""
        ),
        "lagnam": horoscope.lagnam if horoscope else "",
        "gothram": horoscope.gothram if horoscope else "",
        "birth_time": (
            horoscope.birth_time if horoscope else ""
        ),
        "birth_place": (
            horoscope.birth_place if horoscope else ""
        ),
        "preferred_location": (
            preferences.preferred_location if preferences else ""
        ),
        "expectations": (
            preferences.expectations if preferences else ""
        ),
    })

    return data


# =====================================================
# IMAGE PROCESSING AND WATERMARK
# =====================================================

def make_watermarked_jpeg(uploaded_file):

    if uploaded_file.size > MAX_PHOTO_BYTES:
        raise ValueError(
            "Each photo must be 5 MB or smaller."
        )

    try:
        uploaded_file.seek(0)

        with Image.open(uploaded_file) as source:

            if source.format not in ALLOWED_IMAGE_FORMATS:
                raise ValueError(
                    "Only JPG, PNG and WEBP photos are accepted."
                )

            source.verify()

        uploaded_file.seek(0)

        with Image.open(uploaded_file) as source:

            image = ImageOps.exif_transpose(
                source
            ).convert("RGB")

            image.thumbnail(
                (1800, 1800),
                Image.Resampling.LANCZOS,
            )

        overlay = Image.new(
            "RGBA",
            image.size,
            (0, 0, 0, 0),
        )

        draw = ImageDraw.Draw(overlay)

        watermark = "Amirtha Yogam"

        font_size = max(
            18,
            min(42, image.width // 24),
        )

        try:
            font = ImageFont.truetype(
                "DejaVuSans-Bold.ttf",
                font_size,
            )
        except OSError:
            font = ImageFont.load_default()

        bbox = draw.textbbox(
            (0, 0),
            watermark,
            font=font,
            stroke_width=1,
        )

        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        margin = max(
            14,
            image.width // 50,
        )

        x = max(
            margin,
            image.width - text_width - margin,
        )

        y = max(
            margin,
            image.height - text_height - margin,
        )

        draw.text(
            (x, y),
            watermark,
            font=font,
            fill=(255, 255, 255, 225),
            stroke_width=max(1, font_size // 16),
            stroke_fill=(35, 25, 20, 190),
        )

        watermarked = Image.alpha_composite(
            image.convert("RGBA"),
            overlay,
        ).convert("RGB")

        output = io.BytesIO()

        watermarked.save(
            output,
            format="JPEG",
            quality=88,
            optimize=True,
        )

        output.seek(0)

        return output

    except (UnidentifiedImageError, OSError) as exc:

        raise ValueError(
            "The uploaded file is not a valid supported image."
        ) from exc

    finally:

        try:
            uploaded_file.seek(0)
        except Exception:
            pass


# =====================================================
# PROFILE PHOTO UPLOAD
# =====================================================

class ProfilePhotoUploadView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def post(self, request):

        profile = CustomerProfile.objects.filter(
            user=request.user
        ).first()

        if not profile:
            return Response(
                {
                    "detail": (
                        "Create your matrimony profile before "
                        "uploading photos."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        uploads = (
            request.FILES.getlist("photos")
            or request.FILES.getlist("photo")
        )

        if not uploads:
            return Response(
                {
                    "detail": (
                        "Choose at least one photo. "
                        "Use the photos field."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(uploads) > MAX_PHOTOS_PER_PROFILE:
            return Response(
                {
                    "detail": (
                        f"You can upload up to "
                        f"{MAX_PHOTOS_PER_PROFILE} photos at a time."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        current_count = profile.photos.count()

        if current_count + len(uploads) > MAX_PHOTOS_PER_PROFILE:
            return Response(
                {
                    "detail": (
                        "A profile can have a maximum of "
                        f"{MAX_PHOTOS_PER_PROFILE} photos."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        config = cloudinary.config()

        if not (
            config.cloud_name
            and config.api_key
            and config.api_secret
        ):
            return Response(
                {
                    "detail": (
                        "Photo storage is not configured. "
                        "Please contact the administrator."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        created = []
        uploaded_public_ids = []

        try:

            for uploaded in uploads:

                processed = make_watermarked_jpeg(uploaded)

                result = cloudinary.uploader.upload(
                    processed,
                    folder="amirtha-yogam/profile-photos",
                    resource_type="image",
                    format="jpg",
                    overwrite=False,
                    unique_filename=True,
                    use_filename=False,
                )

                image_url = result.get("secure_url")
                public_id = result.get("public_id")

                if not image_url or not public_id:
                    raise RuntimeError(
                        "Cloudinary did not return the expected file details."
                    )

                uploaded_public_ids.append(public_id)

                photo = ProfilePhoto.objects.create(
                    profile=profile,
                    image_url=image_url,
                    is_primary=(
                        current_count == 0 and not created
                    ),
                    moderation_status="Pending",
                )

                created.append({
                    "id": photo.id,
                    "image_url": photo.image_url,
                    "is_primary": photo.is_primary,
                    "moderation_status": photo.moderation_status,
                })

        except ValueError as exc:

            for item in created:
                ProfilePhoto.objects.filter(
                    pk=item["id"]
                ).delete()

            for public_id in uploaded_public_ids:
                try:
                    cloudinary.uploader.destroy(
                        public_id,
                        resource_type="image",
                    )
                except Exception:
                    pass

            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Exception:

            for item in created:
                ProfilePhoto.objects.filter(
                    pk=item["id"]
                ).delete()

            for public_id in uploaded_public_ids:
                try:
                    cloudinary.uploader.destroy(
                        public_id,
                        resource_type="image",
                    )
                except Exception:
                    pass

            return Response(
                {
                    "detail": (
                        "Photo upload failed. Please try again."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(
            {
                "detail": (
                    "Photo uploaded successfully and sent "
                    "for admin approval."
                ),
                "photos": created,
                "remaining_slots": (
                    MAX_PHOTOS_PER_PROFILE
                    - current_count
                    - len(created)
                ),
            },
            status=status.HTTP_201_CREATED,
        )


# =====================================================
# PROFILE LIST AND CREATE / UPDATE
# =====================================================

class ProfileListCreateView(APIView):

    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly
    ]

    def get(self, request):

        queryset = (
            CustomerProfile.objects
            .filter(status="Approved")
            .select_related(
                "education",
                "career",
            )
            .prefetch_related("photos")
            .order_by("-created_at")
        )

        gender = request.query_params.get("gender")
        location = request.query_params.get("location")
        mother_tongue = request.query_params.get("mother_tongue")
        query = request.query_params.get("q")

        if gender and gender != "All":
            queryset = queryset.filter(
                gender__iexact=gender
            )

        if location and location != "All":
            queryset = queryset.filter(
                location__icontains=location
            )

        if mother_tongue and mother_tongue != "All":
            queryset = queryset.filter(
                mother_tongue__iexact=mother_tongue
            )

        if query:
            queryset = queryset.filter(
                Q(profile_code__icontains=query)
                | Q(display_name__icontains=query)
            )

        results = [
            serialize_profile_summary(profile)
            for profile in queryset[:50]
        ]

        return Response({
            "count": len(results),
            "results": results,
        })

    @transaction.atomic
    def post(self, request):

        data = request.data

        existing = (
            CustomerProfile.objects
            .select_for_update()
            .filter(user=request.user)
            .first()
        )

        is_new = existing is None

        profile_code = (
            existing.profile_code
            if existing
            else f"AY-{uuid.uuid4().hex[:6].upper()}"
        )

        # -------------------------------------------------
        # DATE OF BIRTH AND AGE
        # -------------------------------------------------

        dob_value = data.get("date_of_birth")

        try:

            if dob_value:
                date_of_birth = validate_date_of_birth(
                    dob_value
                )

                age = calculate_age(date_of_birth)

            elif existing and existing.date_of_birth:
                date_of_birth = existing.date_of_birth
                age = calculate_age(date_of_birth)

            else:
                date_of_birth = None

                age = int(
                    data.get(
                        "age",
                        existing.age if existing else 26,
                    )
                )

            height_cm = int(
                data.get(
                    "height_cm",
                    existing.height_cm if existing else 165,
                )
            )

        except (TypeError, ValueError) as exc:

            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            age < 18
            or age > 100
            or height_cm < 100
            or height_cm > 250
        ):
            return Response(
                {
                    "detail": (
                        "Enter a valid age (18+) and height."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # -------------------------------------------------
        # AUTOMATIC VEDIC RASI / NAKSHATRA / LAGNAM
        # -------------------------------------------------

        birth_time_value = str(data.get("birth_time") or "").strip()
        birth_place_value = str(data.get("birth_place") or "").strip()

        calculated_astrology = {}
        if date_of_birth and birth_time_value and birth_place_value:
            try:
                calculated_astrology = calculate_vedic_birth_details(
                    date_of_birth=date_of_birth,
                    birth_time=birth_time_value,
                    birth_place=birth_place_value,
                )
            except ValueError as exc:
                return Response(
                    {"detail": str(exc)},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            except Exception:
                return Response(
                    {
                        "detail": (
                            "We could not calculate the horoscope for the "
                            "birth details provided. Check the birth time "
                            "and birthplace, then try again."
                        )
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        # -------------------------------------------------
        # MAIN PROFILE
        # -------------------------------------------------

        defaults = {

            "profile_code": profile_code,

            "display_name": (
                data.get("display_name")
                or data.get("full_name")
                or (
                    existing.display_name
                    if existing
                    else request.user.first_name or "Member"
                )
            ),

            "gender": data.get(
                "gender",
                existing.gender if existing
                else request.user.gender or "Bride",
            ),

            "date_of_birth": date_of_birth,

            "age": age,
            "height_cm": height_cm,

            "marital_status": data.get(
                "marital_status",
                existing.marital_status if existing
                else request.user.marital_status or "Never Married",
            ),

            "mother_tongue": data.get(
                "mother_tongue",
                existing.mother_tongue if existing else "Tamil",
            ),

            "religion": data.get(
                "religion",
                existing.religion if existing else "Hindu",
            ),

            "community": data.get(
                "community",
                existing.community if existing else "",
            ),

            "location": data.get(
                "location",
                data.get(
                    "work_location",
                    existing.location if existing else "Chennai",
                ),
            ),
        }

        if is_new:

            defaults["status"] = "Pending Approval"

            profile = CustomerProfile.objects.create(
                user=request.user,
                **defaults,
            )

        else:

            # Preserve the existing approval status.
            for field, value in defaults.items():
                setattr(existing, field, value)

            existing.save()
            profile = existing

        # -------------------------------------------------
        # USER ACCOUNT DETAILS
        # -------------------------------------------------

        request.user.first_name = profile.display_name
        request.user.gender = profile.gender
        request.user.marital_status = profile.marital_status

        request.user.save(
            update_fields=[
                "first_name",
                "gender",
                "marital_status",
            ]
        )

        # -------------------------------------------------
        # EDUCATION
        # -------------------------------------------------

        EducationDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "highest_education": data.get(
                    "education",
                    "",
                ),
                "college": data.get(
                    "college",
                    "",
                ),
            },
        )

        # -------------------------------------------------
        # CAREER
        # -------------------------------------------------

        CareerDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "occupation": data.get("occupation", ""),
                "annual_income_range": data.get("income", ""),
                "work_location": data.get("work_location", ""),
            },
        )

        # -------------------------------------------------
        # FAMILY
        # -------------------------------------------------

        FamilyDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "father_occupation": data.get("father_occ", ""),
                "mother_occupation": data.get("mother_occ", ""),
                "family_type": data.get("family_type", "Nuclear"),
                "family_values": data.get("family_values", "Traditional"),
                "native_place": data.get("native_place", ""),
            },
        )

        # -------------------------------------------------
        # HOROSCOPE AND BIRTH DETAILS
        # -------------------------------------------------

        HoroscopeDetails.objects.update_or_create(
            profile=profile,
            defaults={
                "rasi": calculated_astrology.get("rasi") or data.get("rasi", ""),
                "nakshatra": calculated_astrology.get("nakshatra") or data.get("nakshatra", ""),
                "lagnam": calculated_astrology.get("lagnam") or data.get("lagnam", ""),
                "gothram": data.get("gothram", ""),
                "birth_time": birth_time_value,
                "birth_place": birth_place_value,
            },
        )

        # -------------------------------------------------
        # PARTNER PREFERENCES
        # -------------------------------------------------

        PartnerPreferences.objects.update_or_create(
            profile=profile,
            defaults={
                "preferred_location": (
                    data.get("preferred_location")
                    or data.get("pref_location", "Chennai")
                ),
                "expectations": (
                    data.get("expectations")
                    or data.get("pref_expectations", "")
                ),
            },
        )

        return Response(
            {
                "profile_code": profile.profile_code,
                "status": profile.status,
                "created": is_new,
                "date_of_birth": (
                    profile.date_of_birth.isoformat()
                    if profile.date_of_birth else None
                ),
                "age": profile.age,
                "rasi": profile.horoscope.rasi if hasattr(profile, "horoscope") else "",
                "nakshatra": profile.horoscope.nakshatra if hasattr(profile, "horoscope") else "",
                "lagnam": profile.horoscope.lagnam if hasattr(profile, "horoscope") else "",
            },
            status=(
                status.HTTP_201_CREATED
                if is_new
                else status.HTTP_200_OK
            ),
        )


# =====================================================
# MY PROFILE
# =====================================================

class MyProfileView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get(self, request):

        profile = (
            CustomerProfile.objects
            .filter(user=request.user)
            .select_related(
                "education",
                "career",
                "family",
                "horoscope",
                "preferences",
            )
            .prefetch_related("photos")
            .first()
        )

        if not profile:
            return Response({
                "profile": None
            })

        return Response({
            "profile": serialize_profile_full(
                profile,
                include_pending=True,
            )
        })


# =====================================================
# PROFILE DETAIL AND FREE ACCESS
# =====================================================

class ProfileDetailUnlockView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get(self, request, profile_code):

        profile = (
            CustomerProfile.objects
            .filter(
                profile_code=profile_code,
                status="Approved",
            )
            .select_related(
                "education",
                "career",
                "family",
                "horoscope",
                "preferences",
            )
            .prefetch_related("photos")
            .first()
        )

        if not profile:
            return Response(
                {
                    "detail": "Profile not found or not approved."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Free access: no membership or payment is required.
        unlock_profile_for_user(
            request.user,
            profile,
        )

        data = serialize_profile_full(profile)
        data["remaining_views"] = None

        return Response(data)
