from django.core.management.base import BaseCommand
from apps.subscriptions.models import MembershipPlan

class Command(BaseCommand):
    help = "Seeds initial Amirtha Yogam membership plans into the database."

    def handle(self, *args, **options):
        plans = [
            ("Free Registration", 0, 0, 365),
            ("Amirtha Basic", 500, 10, 90),
            ("Amirtha Premium", 1500, 35, 180),
            ("Amirtha Gold Assisted", 3000, 100, 365),
        ]
        for name, price, limit, days in plans:
            obj, created = MembershipPlan.objects.update_or_create(
                name=name,
                defaults={"price_inr": price, "profile_view_limit": limit, "validity_days": days, "is_active": True},
            )
            self.stdout.write(f"{'Created' if created else 'Updated'}: {obj.name} (Rs {obj.price_inr})")
