# Amirtha Yogam Matrimony — Full-Stack Package

## Contents
1. `preview/index.html` — Complete self-contained interactive browser application (Homepage, Registration, 8-Step Profile Wizard, Discovery & 10-Profile Quota, Customer Dashboard, and Admin Panel).
2. `backend/` — Production Django 5.1 + Django REST Framework + SimpleJWT + `django-allauth` (Google & Facebook OAuth) + Razorpay + Celery + PostgreSQL + Heroku `Procfile`.
3. `frontend/` — Next.js 15 + TypeScript + Tailwind CSS web application wired to the Django REST API.

---

## 1. Run the Django Backend (Local)

```bash
cd backend
python -m venv venv
# Windows (PowerShell): .\venv\Scripts\Activate.ps1
# macOS/Linux: source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # On Windows: copy .env.example .env
python manage.py migrate
python manage.py seed_plans
python manage.py seed_demo_profiles
python manage.py createsuperuser
python manage.py test
python manage.py runserver
```

Backend API will run at `http://localhost:8000/api/` (health check: `http://localhost:8000/api/health/`).

---

## 2. Run the Next.js Frontend (Local)

```bash
cd frontend
cp .env.example .env.local   # On Windows: copy .env.example .env.local
npm install
npm run dev
```

Frontend will run at `http://localhost:3000`.

---

## 3. Domain-Only Production Steps (After Acquiring Domain)
1. **DNS & SSL**: Point your domain (`amirthayogam.com`) to your frontend host (e.g., Vercel) and subdomain (`api.amirthayogam.com`) to your Django host (e.g., Heroku).
2. **Backend `.env`**: Set `DEBUG=False`, a strong `SECRET_KEY`, `ALLOWED_HOSTS=api.amirthayogam.com`, `CORS_ALLOWED_ORIGINS=https://amirthayogam.com`, and production `DATABASE_URL` / `REDIS_URL`.
3. **Razorpay & OAuth Callbacks**: Add your live domain to Razorpay webhook URL (`https://api.amirthayogam.com/api/subscriptions/webhook/razorpay/`), Google Cloud OAuth authorized origins, and Facebook App Domains.
