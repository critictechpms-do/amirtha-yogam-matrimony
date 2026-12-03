from django.contrib import admin
from .models import Notification, ProfileInterest, ShortlistedProfile

admin.site.register(ProfileInterest)
admin.site.register(ShortlistedProfile)
admin.site.register(Notification)
