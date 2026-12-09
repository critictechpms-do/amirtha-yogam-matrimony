
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = (
        "Demo data generation is disabled. "
        "Amirtha Yogam accepts real user registrations only."
    )

    def handle(self, *args, **options):
        self.stdout.write(
            self.style.WARNING(
                "Demo data generation is disabled. "
                "No users, profiles, enquiries or admin accounts were created."
            )
        )
   