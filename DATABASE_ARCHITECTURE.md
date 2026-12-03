# Amirtha Yogam — Database & Backend Data Flow Guide

## 1. Which Database Is Best?
- **PostgreSQL** is the best production database for Amirtha Yogam because it guarantees ACID transactions (critical for preventing double-spending or bypassing the ₹500 10-profile quota), enforces foreign-key integrity across 25+ normalized tables, and scales cleanly on Heroku Postgres.
- **SQLite (`db.sqlite3`)** works automatically for local testing in VS Code when `DATABASE_URL` is omitted—so you can test every table and API locally before connecting PostgreSQL.

## 2. How Data Is Collected, Processed, and Stored
1. **Registration & OAuth (`apps/accounts`)**: Validates 18+ age, hashes passwords with PBKDF2, verifies Mobile OTP / Google / Facebook tokens, and stores the user in `accounts_user`.
2. **8-Step Matrimonial Profile (`apps/profiles`)**: `POST /api/profiles/` saves normalized records into `CustomerProfile`, `EducationDetails`, `CareerDetails`, `FamilyDetails`, `HoroscopeDetails`, and `PartnerPreferences` inside a single `transaction.atomic()` block with status `Pending Approval`.
3. **Photos & Horoscopes**: Uploaded images go to **Cloudinary / Amazon S3** (`ProfilePhoto.image_url`), never stored as raw binaries inside PostgreSQL.
4. **Admin Moderation (`apps/administration`)**: Admin approves/verifies profiles (`POST /api/admin/profiles/{code}/approve/`) and writes an immutable `AuditLog`.
5. **Quota & Payments (`apps/subscriptions`)**: Razorpay webhooks verify HMAC-SHA256 signatures and `PaymentWebhookEvent` idempotency before creating `Subscription` + `SubscriptionUsage`. Unlocking a profile locks the row with `select_for_update()` and records a unique `(viewer, viewed_profile)` row in `ProfileView`.

## 3. Initialize & Run the Database Locally
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations accounts profiles matchmaking subscriptions administration
python manage.py migrate
python manage.py seed_plans
python manage.py createsuperuser
python manage.py test apps.subscriptions
python manage.py runserver
```
