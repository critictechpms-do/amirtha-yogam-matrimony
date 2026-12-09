
# Amirtha Yogam Matrimony — Full-Stack Package

## Contents

1. `preview/index.html` — Interactive browser application (Homepage, Registration, 8-Step Profile Wizard, Discovery & 10-Profile Quota, Customer Dashboard, and Admin Panel).
2. `backend/` — Django 5.1 + Django REST Framework + SimpleJWT + django-allauth (Google & Facebook OAuth) + Razorpay + Celery + PostgreSQL + Heroku Procfile.
3. `frontend/` — Next.js 15 + TypeScript + Tailwind CSS web application connected to the Django REST API.

---

## 1. Run the Django Backend (Local)

```bash
cd backend

python -m venv venv

# Windows PowerShell
.\venv\Scripts\Activate.ps1

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt

# Create environment file
# Windows
copy .env.example .env

# macOS/Linux
cp .env.example .env

# Apply database migrations
python manage.py migrate

# Create membership plans
python manage.py seed_plans

# Create administrator account
python manage.py createsuperuser

# Run backend tests
python manage.py test

# Start Django server
python manage.py runserver
```

Backend API:

http://localhost:8000/api/

Health check:

http://localhost:8000/api/health/

**Important data policy:**
- Do not generate demo member profiles.
- Do not create fake member accounts.
- Do not create sample enquiries.
- Member profiles must originate from actual user registrations.
- Profile information must be saved through the real registration and profile submission workflow.
- Only profiles approved by the administrator should appear in public discovery.
- Administrator accounts must be created separately using `createsuperuser`.

---

## 2. Run the Next.js Frontend (Local)

```bash
cd frontend

# Create environment file
# Windows
copy .env.example .env.local

# macOS/Linux
cp .env.example .env.local

# Install dependencies
npm install

# Start frontend
npm run dev
```

Frontend:

http://localhost:3000

---

## 3. Real User Registration and Profile Management

The application must use real user-submitted information.

Expected workflow:

1. A user registers using the website.
2. The registration information is saved in the backend database.
3. The user completes the 8-step matrimonial profile.
4. The user submits their actual profile photo and personal information.
5. The profile is saved and submitted for administrator review.
6. The administrator reviews and approves or rejects the profile.
7. Approved profiles become available in profile discovery.
8. The member dashboard displays the logged-in user's actual profile information.
9. Matching, interests and profile unlocking use actual registered member records.

Never automatically generate fictional member profiles.

---

## 4. Domain-Only Production Steps (After Acquiring Domain)

### DNS and SSL

Point your domain (`amirthayogam.com`) to your frontend host (e.g., Vercel).

Point your API subdomain (`api.amirthayogam.com`) to your Django backend host.

### Backend Environment Variables

Configure:

- `DEBUG=False`
- A strong production `SECRET_KEY`
- `ALLOWED_HOSTS=api.amirthayogam.com`
- `CORS_ALLOWED_ORIGINS=https://amirthayogam.com`
- Production `DATABASE_URL`
- Production `REDIS_URL`

Never commit secret credentials to GitHub.

### Razorpay and OAuth

Configure the production Razorpay webhook:

`https://api.amirthayogam.com/api/subscriptions/webhook/razorpay/`

Configure Google OAuth authorized origins and redirect URLs.

Configure Facebook App Domains and callback URLs.

### Before Production Launch

- Complete email verification.
- Complete mobile OTP verification.
- Test real user registration.
- Test profile submission and administrator approval.
- Test profile discovery and unlocking.
- Test subscription quotas.
- Test Razorpay payments and webhooks.
- Verify access controls and member data privacy.
- Test production database backups.
- Verify HTTPS and domain configuration.
