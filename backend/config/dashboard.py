
from urllib.parse import urlencode

from django.urls import reverse

from apps.accounts.models import User
from apps.profiles.models import CustomerProfile, ProfilePhoto
from apps.subscriptions.models import Subscription
from apps.administration.models import Enquiry


def dashboard_callback(request, context):
    # --------------------------------------------------
    # USER STATISTICS
    # --------------------------------------------------

    total_users = User.objects.count()

    verified_mobile_users = User.objects.filter(
        is_mobile_verified=True
    ).count()

    verified_email_users = User.objects.filter(
        is_email_verified=True
    ).count()

    bride_users = User.objects.filter(gender="Bride").count()
    groom_users = User.objects.filter(gender="Groom").count()

    # --------------------------------------------------
    # PROFILE STATISTICS
    # --------------------------------------------------

    total_profiles = CustomerProfile.objects.count()

    pending_profiles = CustomerProfile.objects.filter(
        status="Pending Approval"
    ).count()

    approved_profiles = CustomerProfile.objects.filter(
        status="Approved"
    ).count()

    rejected_profiles = CustomerProfile.objects.filter(
        status="Rejected"
    ).count()

    suspended_profiles = CustomerProfile.objects.filter(
        status="Suspended"
    ).count()

    verified_profiles = CustomerProfile.objects.filter(
        is_verified=True
    ).count()

    pending_photos = ProfilePhoto.objects.filter(
        moderation_status="Pending"
    ).count()

    # --------------------------------------------------
    # SUBSCRIPTION STATISTICS
    # --------------------------------------------------

    active_subscriptions = Subscription.objects.filter(
        is_active=True
    ).count()

    # --------------------------------------------------
    # RECENT ACTIVITY
    # --------------------------------------------------

    recent_users = User.objects.order_by(
        "-date_joined"
    )[:5]

    recent_profiles = CustomerProfile.objects.order_by(
        "-created_at"
    )[:5]

    recent_enquiries = Enquiry.objects.order_by(
        "-created_at"
    )[:5]

    # --------------------------------------------------
    # QUICK ACTION URLS
    # --------------------------------------------------

    profile_url = reverse(
        "admin:profiles_customerprofile_changelist"
    )

    photo_url = reverse(
        "admin:profiles_profilephoto_changelist"
    )

    quick_actions = [
        {
            "title": "Review Pending Profiles",
            "description": "Approve or reject submitted member profiles.",
            "url": profile_url + "?" + urlencode({
                "status__exact": "Pending Approval"
            }),
            "count": pending_profiles,
        },
        {
            "title": "Manage Members",
            "description": "View and manage registered member accounts.",
            "url": reverse("admin:accounts_user_changelist"),
            "count": total_users,
        },
        {
            "title": "Review Pending Photos",
            "description": "Check member photos awaiting moderation.",
            "url": photo_url + "?" + urlencode({
                "moderation_status": "Pending"
            }),
            "count": pending_photos,
        },
        {
            "title": "Manage Enquiries",
            "description": "Review and respond to customer enquiries.",
            "url": reverse("admin:administration_enquiry_changelist"),
            "count": Enquiry.objects.count(),
        },
        {
            "title": "Manage Subscriptions",
            "description": "View member subscription records.",
            "url": reverse("admin:subscriptions_subscription_changelist"),
            "count": Subscription.objects.count(),
        },
        {
            "title": "Manage Payments",
            "description": "Review payment records.",
            "url": reverse("admin:subscriptions_payment_changelist"),
            "count": None,
        },
    ]

    # --------------------------------------------------
    # DASHBOARD CONTEXT
    # --------------------------------------------------

    context.update({
        "total_users": total_users,
        "verified_mobile_users": verified_mobile_users,
        "verified_email_users": verified_email_users,
        "bride_users": bride_users,
        "groom_users": groom_users,

        "total_profiles": total_profiles,
        "pending_profiles": pending_profiles,
        "approved_profiles": approved_profiles,
        "rejected_profiles": rejected_profiles,
        "suspended_profiles": suspended_profiles,
        "verified_profiles": verified_profiles,
        "pending_photos": pending_photos,

        "active_subscriptions": active_subscriptions,

        "recent_users": recent_users,
        "recent_profiles": recent_profiles,
        "recent_enquiries": recent_enquiries,

        "quick_actions": quick_actions,
    })

    return context
