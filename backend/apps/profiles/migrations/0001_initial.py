from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CustomerProfile",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("profile_code", models.CharField(db_index=True, max_length=16, unique=True)),
                ("display_name", models.CharField(max_length=120)),
                ("gender", models.CharField(db_index=True, max_length=16)),
                ("age", models.PositiveSmallIntegerField(db_index=True)),
                ("height_cm", models.PositiveSmallIntegerField(default=165)),
                ("marital_status", models.CharField(db_index=True, max_length=32)),
                ("mother_tongue", models.CharField(db_index=True, default="Tamil", max_length=32)),
                ("religion", models.CharField(default="Hindu", max_length=32)),
                ("community", models.CharField(blank=True, max_length=64)),
                ("location", models.CharField(db_index=True, max_length=120)),
                ("status", models.CharField(choices=[("Pending Approval", "Pending Approval"), ("Approved", "Approved"), ("Rejected", "Rejected"), ("Suspended", "Suspended")], db_index=True, default="Pending Approval", max_length=24)),
                ("is_verified", models.BooleanField(db_index=True, default=False)),
                ("is_featured", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("user", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="profile", to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name="EducationDetails",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("highest_education", models.CharField(max_length=120)),
                ("degree", models.CharField(blank=True, max_length=120)),
                ("college", models.CharField(blank=True, max_length=160)),
                ("profile", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="education", to="profiles.customerprofile")),
            ],
        ),
        migrations.CreateModel(
            name="CareerDetails",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("occupation", models.CharField(max_length=120)),
                ("designation", models.CharField(blank=True, max_length=120)),
                ("company_name", models.CharField(blank=True, max_length=120)),
                ("annual_income_range", models.CharField(blank=True, max_length=64)),
                ("work_location", models.CharField(blank=True, max_length=120)),
                ("profile", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="career", to="profiles.customerprofile")),
            ],
        ),
        migrations.CreateModel(
            name="FamilyDetails",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("father_occupation", models.CharField(blank=True, max_length=120)),
                ("mother_occupation", models.CharField(blank=True, max_length=120)),
                ("brothers_count", models.PositiveSmallIntegerField(default=0)),
                ("sisters_count", models.PositiveSmallIntegerField(default=0)),
                ("family_type", models.CharField(default="Nuclear", max_length=32)),
                ("family_values", models.CharField(default="Traditional", max_length=64)),
                ("native_place", models.CharField(blank=True, max_length=120)),
                ("profile", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="family", to="profiles.customerprofile")),
            ],
        ),
        migrations.CreateModel(
            name="HoroscopeDetails",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("rasi", models.CharField(blank=True, max_length=32)),
                ("nakshatra", models.CharField(blank=True, max_length=32)),
                ("lagnam", models.CharField(blank=True, max_length=32)),
                ("gothram", models.CharField(blank=True, max_length=64)),
                ("birth_time", models.CharField(blank=True, max_length=32)),
                ("birth_place", models.CharField(blank=True, max_length=120)),
                ("horoscope_document_url", models.URLField(blank=True)),
                ("profile", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="horoscope", to="profiles.customerprofile")),
            ],
        ),
        migrations.CreateModel(
            name="PartnerPreferences",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("preferred_age_min", models.PositiveSmallIntegerField(default=21)),
                ("preferred_age_max", models.PositiveSmallIntegerField(default=35)),
                ("preferred_location", models.CharField(blank=True, max_length=120)),
                ("expectations", models.TextField(blank=True)),
                ("profile", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="preferences", to="profiles.customerprofile")),
            ],
        ),
        migrations.CreateModel(
            name="ProfilePhoto",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("image_url", models.URLField()),
                ("is_primary", models.BooleanField(default=False)),
                ("moderation_status", models.CharField(default="Pending", max_length=24)),
                ("uploaded_at", models.DateTimeField(auto_now_add=True)),
                ("profile", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="photos", to="profiles.customerprofile")),
            ],
        ),
    ]
