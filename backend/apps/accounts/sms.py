import logging
import os

from django.conf import settings

logger = logging.getLogger(__name__)


def send_otp(mobile_number: str, otp: str) -> None:
    """
    Development: print OTP in the Django terminal.
    Production: send OTP through Twilio.
    """

    if settings.DEBUG:
        logger.warning(
            "DEVELOPMENT OTP for %s: %s",
            mobile_number,
            otp,
        )
        return

    from twilio.rest import Client

    account_sid = os.environ.get("TWILIO_ACCOUNT_SID")
    auth_token = os.environ.get("TWILIO_AUTH_TOKEN")
    from_number = os.environ.get("TWILIO_PHONE_NUMBER")

    if not all([account_sid, auth_token, from_number]):
        raise RuntimeError("Twilio SMS credentials are not configured.")

    # Convert a 10-digit Indian mobile number to international format.
    if len(mobile_number) == 10 and mobile_number.isdigit():
        mobile_number = f"+91{mobile_number}"

    client = Client(account_sid, auth_token)

    client.messages.create(
        body=f"Your Amirtha Yogam verification OTP is {otp}. It expires in 5 minutes.",
        from_=from_number,
        to=mobile_number,
    )