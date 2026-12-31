"""
Vedic birth-chart calculations for Amirtha Yogam.

Calculation convention:
- Lahiri ayanamsa
- Rasi: Moon's sidereal sign
- Nakshatra: Moon's sidereal 13°20' division
- Lagnam: sidereal ascendant sign

The birthplace is geocoded to coordinates and an IANA timezone. The entered
birth time is interpreted as local civil time at that birthplace.
"""
from datetime import datetime, time
from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import swisseph as swe
from geopy.geocoders import Nominatim
from timezonefinderL import TimezoneFinder


RASI_NAMES = (
    "Mesham",
    "Rishabam",
    "Mithunam",
    "Kadagam",
    "Simmam",
    "Kanni",
    "Thulam",
    "Viruchigam",
    "Dhanusu",
    "Magaram",
    "Kumbam",
    "Meenam",
)

NAKSHATRA_NAMES = (
    "Ashwini",
    "Bharani",
    "Krittika",
    "Rohini",
    "Mrigashirsha",
    "Arudra",
    "Punarvasu",
    "Pushya",
    "Ashlesha",
    "Magha",
    "Purva Phalguni",
    "Uttara Phalguni",
    "Hasta",
    "Chitra",
    "Swati",
    "Vishakha",
    "Anuradha",
    "Jyeshtha",
    "Mula",
    "Purva Ashadha",
    "Uttara Ashadha",
    "Shravana",
    "Dhanishta",
    "Shatabhisha",
    "Purva Bhadrapada",
    "Uttara Bhadrapada",
    "Revati",
)

_timezone_finder = TimezoneFinder()


@lru_cache(maxsize=256)
def _geocode_birthplace(place: str):
    """Return latitude, longitude and IANA timezone for a birthplace."""
    cleaned_place = " ".join(place.split())
    if not cleaned_place:
        raise ValueError("Please enter the birthplace.")

    geolocator = Nominatim(
        user_agent="amirtha-yogam-matrimony/1.0",
        timeout=15,
    )

    try:
        result = geolocator.geocode(
            cleaned_place,
            exactly_one=True,
            addressdetails=False,
        )
    except Exception as exc:
        raise ValueError(
            "Birthplace lookup is temporarily unavailable. Check your "
            "internet connection and try again."
        ) from exc

    if result is None:
        raise ValueError(
            "Birthplace could not be found. Enter the town or village, "
            "district and state."
        )

    latitude = float(result.latitude)
    longitude = float(result.longitude)

    timezone_name = _timezone_finder.timezone_at(
        lat=latitude,
        lng=longitude,
    )
    if not timezone_name:
        raise ValueError(
            "Could not determine the timezone for this birthplace. "
            "Please enter a more specific location."
        )

    return latitude, longitude, timezone_name


def _parse_birth_time(value: str) -> time:
    """Accept HTML time input (HH:MM) and common 12-hour formats."""
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Please enter your exact birth time.")

    value = value.strip()
    for fmt in ("%H:%M", "%H:%M:%S", "%I:%M %p", "%I:%M:%S %p"):
        try:
            return datetime.strptime(value, fmt).time()
        except ValueError:
            continue

    raise ValueError(
        "Enter a valid birth time, such as 07:30 or 07:30 PM."
    )


def _sign_name(longitude: float) -> str:
    sign_index = int((longitude % 360.0) // 30.0)
    return RASI_NAMES[sign_index]


def calculate_vedic_birth_details(
    *,
    date_of_birth,
    birth_time: str,
    birth_place: str,
) -> dict:
    """
    Calculate Rasi, Nakshatra and Lagnam.

    date_of_birth must be a datetime.date instance. birth_time is interpreted
    in the timezone of birth_place.
    """
    if not date_of_birth:
        raise ValueError("Date of birth is required.")
    if not birth_place or not birth_place.strip():
        raise ValueError("Birthplace is required.")

    latitude, longitude, timezone_name = _geocode_birthplace(
        birth_place.strip()
    )
    local_time = _parse_birth_time(birth_time)

    try:
        local_timezone = ZoneInfo(timezone_name)
    except ZoneInfoNotFoundError as exc:
        raise ValueError(
            "The timezone database is missing. Install the tzdata package "
            "and restart the application."
        ) from exc

    local_datetime = datetime.combine(
        date_of_birth,
        local_time,
    ).replace(tzinfo=local_timezone)

    utc_datetime = local_datetime.astimezone(ZoneInfo("UTC"))

    decimal_hour = (
        utc_datetime.hour
        + utc_datetime.minute / 60.0
        + utc_datetime.second / 3600.0
        + utc_datetime.microsecond / 3_600_000_000.0
    )

    julian_day = swe.julday(
        utc_datetime.year,
        utc_datetime.month,
        utc_datetime.day,
        decimal_hour,
        swe.GREG_CAL,
    )

    # Lahiri sidereal zodiac.
    swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)

    moon_position, _ = swe.calc_ut(
        julian_day,
        swe.MOON,
        swe.FLG_SWIEPH | swe.FLG_SIDEREAL,
    )
    moon_sidereal_longitude = moon_position[0] % 360.0

    # Calculate the ascendant using the birthplace's latitude/longitude.
    try:
        _, ascendant_data = swe.houses_ex(
            julian_day,
            latitude,
            longitude,
            b"P",
            swe.FLG_SIDEREAL,
        )
    except Exception as exc:
        raise ValueError(
            "The ascendant could not be calculated for this birth location "
            "and time. Please verify the details."
        ) from exc

    ascendant_sidereal_longitude = ascendant_data[0] % 360.0

    nakshatra_span = 360.0 / 27.0
    nakshatra_index = min(
        int(moon_sidereal_longitude // nakshatra_span),
        26,
    )

    return {
        "rasi": _sign_name(moon_sidereal_longitude),
        "nakshatra": NAKSHATRA_NAMES[nakshatra_index],
        "lagnam": _sign_name(ascendant_sidereal_longitude),
    }
