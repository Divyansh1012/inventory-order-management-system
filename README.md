# Inventory & Order Management System

A simplified full-stack application for managing **products, customers, orders, and inventory tracking**.

- **Backend:** Python (FastAPI) + SQLAlchemy
- **Frontend:** React (Vite)
- **Database:** PostgreSQL
- **Orchestration:** Docker + Docker Compose

## Live Demo

| Resource | Link |
|---|---|
| Live App (Frontend) | https://inventory-order-management-system-sable.vercel.app |
| Backend API | https://inventory-order-management-system-1-glev.onrender.com |
| GitHub Repository | https://github.com/Divyansh1012/inventory-order-management-system |
| Docker Image (Backend) | https://hub.docker.com/r/divyansh1012/inventory-backend |
| Docker Image (Frontend) | https://hub.docker.com/r/divyansh1012/inventory-frontend |

> **Note:** The backend is hosted on Render's free tier, which spins down after inactivity. The first request after a period of inactivity may take up to ~50 seconds to wake the server.

---

## Features & Business Rules

- Unique **product SKUs** (enforced at DB + API level)
- Unique **customer emails**
- **Inventory validation:** orders cannot be created when product stock is insufficient
- **Automatic stock reduction** when an order is placed
- All configuration via **environment variables** — no hardcoded credentials
- Responsive React UI for products, customers, and orders

---

## Quick Start (Local, via Docker Compose)

```bash
# 1. Clone
git clone <YOUR_REPO_URL>
cd inventory-system

# 2. Create your env file
cp .env.example .env
# edit .env and set a strong POSTGRES_PASSWORD

# 3. Build & run
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API + Swagger docs: http://localhost:8000/docs

---

## Seed Sample Data (optional)

With the stack running, load sample products, customers, and orders:

```bash
pip install requests          # one-time, if not already installed
python backend/seed.py        # seeds the local backend
```

The script talks to the API over HTTP, so it respects all business rules
(unique SKU/email, stock validation + reduction). It is safe to run more than
once — existing records are skipped. To seed a deployed backend instead:

```bash
API_URL=https://your-backend.onrender.com python backend/seed.py
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `POSTGRES_USER` | Database user |
| `POSTGRES_PASSWORD` | Database password (set a strong one) |
| `POSTGRES_DB` | Database name |
| `DATABASE_URL` | Full connection string (auto-built in compose) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `VITE_API_URL` | Backend URL the frontend calls (build-time) |

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/products` | List products |
| POST | `/products` | Create product (unique SKU) |
| PUT | `/products/{id}` | Update product |
| DELETE | `/products/{id}` | Delete product |
| GET | `/customers` | List customers |
| POST | `/customers` | Create customer (unique email) |
| DELETE | `/customers/{id}` | Delete customer |
| GET | `/orders` | List orders |
| POST | `/orders` | Create order (validates + reduces stock) |

---

## Deployment

The app is split so each part deploys to a free tier.

### Database — Neon / Supabase (free Postgres)
1. Create a free project, copy the connection string.

### Backend — Render (free web service)
1. New Web Service → connect repo → root `backend/`.
2. Build: `pip install -r requirements.txt`
3. Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Env vars: `DATABASE_URL` (from Neon), `CORS_ORIGINS` (your frontend URL).

### Frontend — Vercel / Netlify (free static hosting)
1. Import repo → root `frontend/`.
2. Build: `npm run build`, output dir: `dist`.
3. Env var: `VITE_API_URL` = your Render backend URL.

> After both are live, update the backend `CORS_ORIGINS` to the deployed frontend URL and redeploy.

---

## Project Structure

```
inventory-system/
├── backend/
│   ├── app/
│   │   ├── main.py        # routes + business rules
│   │   ├── models.py      # SQLAlchemy models
│   │   ├── schemas.py     # Pydantic schemas
│   │   └── database.py    # DB config (env-based)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/               # React app
│   ├── Dockerfile         # multi-stage → nginx
│   └── nginx.conf
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Submission Checklist

- [ ] GitHub repository link
- [ ] Docker image link(s)
- [ ] Live frontend + backend public URLs
