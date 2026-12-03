from django.urls import path
from .views import (
    CreateRazorpayOrderView,
    MySubscriptionView,
    PlanListView,
    RazorpayWebhookView,
    VerifyRazorpayPaymentView,
)

urlpatterns = [
    path("plans/", PlanListView.as_view(), name="plan-list"),
    path("me/", MySubscriptionView.as_view(), name="my-subscription"),
    path("create-order/", CreateRazorpayOrderView.as_view(), name="create-order"),
    path("verify-payment/", VerifyRazorpayPaymentView.as_view(), name="verify-payment"),
    path("webhook/razorpay/", RazorpayWebhookView.as_view(), name="razorpay-webhook"),
]
