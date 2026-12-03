from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.profiles.models import CustomerProfile
from .models import AuditLog, Enquiry


class AdminProfileListView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get("status")
        qs = CustomerProfile.objects.all().order_by("-created_at")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return Response({
            "results": [
                {
                    "profile_code": p.profile_code,
                    "display_name": p.display_name,
                    "gender": p.gender,
                    "age": p.age,
                    "location": p.location,
                    "status": p.status,
                    "is_verified": p.is_verified,
                }
                for p in qs[:100]
            ]
        })


class AdminApproveProfileView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, profile_code):
        profile = CustomerProfile.objects.filter(profile_code=profile_code).first()
        if not profile:
            return Response({"detail": "Profile not found."}, status=404)
        profile.status = "Approved"
        profile.is_verified = True
        profile.save(update_fields=["status", "is_verified"])
        AuditLog.objects.create(actor=request.user, action=f"Approved & verified {profile_code}")
        return Response({"profile_code": profile_code, "status": "Approved"})


class AdminRejectProfileView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, profile_code):
        profile = CustomerProfile.objects.filter(profile_code=profile_code).first()
        if not profile:
            return Response({"detail": "Profile not found."}, status=404)
        profile.status = "Rejected"
        profile.is_verified = False
        profile.save(update_fields=["status", "is_verified"])
        AuditLog.objects.create(actor=request.user, action=f"Rejected {profile_code}")
        return Response({"profile_code": profile_code, "status": "Rejected"})


class AdminAuditLogListView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        logs = AuditLog.objects.select_related("actor").order_by("-created_at")[:50]
        return Response({
            "results": [
                {
                    "id": log.id,
                    "actor": log.actor.email if log.actor else "System",
                    "action": log.action,
                    "created_at": log.created_at.isoformat(),
                }
                for log in logs
            ]
        })


class EnquiryCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        d = request.data
        name = (d.get("name") or "").strip()
        phone = (d.get("phone") or "").strip()
        subject = (d.get("subject") or "General Enquiry").strip()
        message = (d.get("message") or "").strip()
        if not name or not phone or not message:
            return Response({"detail": "Name, phone, and message are required."}, status=400)
        enq = Enquiry.objects.create(name=name, phone=phone, subject=subject, message=message)
        return Response({"id": enq.id, "status": enq.status}, status=status.HTTP_201_CREATED)


class AdminEnquiryListView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        enquiries = Enquiry.objects.order_by("-created_at")[:50]
        return Response({
            "results": [
                {
                    "id": e.id,
                    "name": e.name,
                    "phone": e.phone,
                    "subject": e.subject,
                    "message": e.message,
                    "status": e.status,
                    "created_at": e.created_at.isoformat(),
                }
                for e in enquiries
            ]
        })
