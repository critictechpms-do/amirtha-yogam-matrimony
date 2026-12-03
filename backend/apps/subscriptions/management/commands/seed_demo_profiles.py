from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from apps.administration.models import Enquiry
from apps.profiles.models import (
    CareerDetails,
    CustomerProfile,
    EducationDetails,
    FamilyDetails,
    HoroscopeDetails,
    PartnerPreferences,
)

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds sample approved Tamil matrimonial profiles for local development and testing."

    def handle(self, *args, **options):
        samples = [
            {
                "email": "kavya.demo@example.com",
                "code": "AY-1011",
                "name": "Kavya Sundaram",
                "gender": "Bride",
                "age": 26,
                "height_cm": 162,
                "location": "Chennai",
                "community": "Tamil Iyer",
                "edu": "M.Tech Computer Science",
                "college": "Anna University, Guindy",
                "occ": "Senior Software Engineer",
                "income": "₹16–22 LPA",
                "rasi": "Kanni",
                "nakshatra": "Hastham",
                "lagnam": "Dhanusu",
                "native": "Thanjavur",
            },
            {
                "email": "arjun.demo@example.com",
                "code": "AY-1012",
                "name": "Arjun Natarajan",
                "gender": "Groom",
                "age": 29,
                "height_cm": 178,
                "location": "Bengaluru",
                "community": "Tamil Mudaliar",
                "edu": "MBA Finance",
                "college": "IIM Kozhikode",
                "occ": "Product Manager",
                "income": "₹28–35 LPA",
                "rasi": "Simham",
                "nakshatra": "Magam",
                "lagnam": "Mesham",
                "native": "Coimbatore",
            },
            {
                "email": "divya.demo@example.com",
                "code": "AY-1013",
                "name": "Divya Balasubramanian",
                "gender": "Bride",
                "age": 25,
                "height_cm": 160,
                "location": "Madurai",
                "community": "Tamil Pillai",
                "edu": "B.Arch",
                "college": "SPA Chennai",
                "occ": "Principal Architect",
                "income": "₹10–15 LPA",
                "rasi": "Rishabam",
                "nakshatra": "Rohini",
                "lagnam": "Kumbam",
                "native": "Madurai",
            },
        ]

        for s in samples:
            user, _ = User.objects.get_or_create(
                email=s["email"],
                defaults={
                    "username": s["email"],
                    "first_name": s["name"],
                    "gender": s["gender"],
                    "is_mobile_verified": True,
                    "is_email_verified": True,
                },
            )
            if not user.has_usable_password():
                user.set_password("DemoPass123!")
                user.save()

            profile, created = CustomerProfile.objects.update_or_create(
                user=user,
                defaults={
                    "profile_code": s["code"],
                    "display_name": s["name"],
                    "gender": s["gender"],
                    "age": s["age"],
                    "height_cm": s["height_cm"],
                    "marital_status": "Never Married",
                    "mother_tongue": "Tamil",
                    "religion": "Hindu",
                    "community": s["community"],
                    "location": s["location"],
                    "status": "Approved",
                    "is_verified": True,
                },
            )
            EducationDetails.objects.update_or_create(
                profile=profile,
                defaults={"highest_education": s["edu"], "college": s["college"]},
            )
            CareerDetails.objects.update_or_create(
                profile=profile,
                defaults={
                    "occupation": s["occ"],
                    "annual_income_range": s["income"],
                    "work_location": s["location"],
                },
            )
            FamilyDetails.objects.update_or_create(
                profile=profile,
                defaults={"family_type": "Nuclear", "family_values": "Traditional", "native_place": s["native"]},
            )
            HoroscopeDetails.objects.update_or_create(
                profile=profile,
                defaults={"rasi": s["rasi"], "nakshatra": s["nakshatra"], "lagnam": s["lagnam"]},
            )
            PartnerPreferences.objects.update_or_create(
                profile=profile,
                defaults={"preferred_location": "Chennai / Tamil Nadu", "expectations": "Family-oriented and compatible partner."},
            )
            self.stdout.write(f"{'Created' if created else 'Updated'}: {profile.profile_code} ({profile.display_name})")

        admin_user, admin_created = User.objects.get_or_create(
            email="admin@amirthayogam.com",
            defaults={
                "username": "admin@amirthayogam.com",
                "first_name": "M. Saraswathi",
                "is_staff": True,
                "is_superuser": True,
                "is_mobile_verified": True,
                "is_email_verified": True,
            },
        )
        if admin_created or not admin_user.has_usable_password():
            admin_user.set_password("AdminPass123!")
            admin_user.save()
        self.stdout.write(f"{'Created' if admin_created else 'Verified'} admin user: admin@amirthayogam.com")

        if not Enquiry.objects.exists():
            Enquiry.objects.create(
                name="Sundaramurthy R.",
                phone="9840098400",
                subject="Gold Assisted Plan Enquiry",
                message="Interested in assisted matchmaking for my daughter in Chennai.",
            )
            self.stdout.write("Created sample enquiry.")
