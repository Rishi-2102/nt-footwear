# NT Footwear — Real-Time E-Commerce Store & Admin Management Portal

**Step into Style | Walk with Confidence**

A full-stack, real-time footwear e-commerce platform built with **React.js + Tailwind CSS**, **Python (Django + Django REST Framework)**, and **PostgreSQL** (with automatic SQLite fallback for local development).

## Key Features

- **Storefront (10 Responsive Pages):**
  - **Home:** 8-second auto-rotating hero showcase, Shop By Category, live New Arrivals & Best Sellers, Why Choose Us, 50% OFF promo banner, and Customer Testimonials.
  - **Catalog Pages (`/shop`, `/men`, `/women-kids`, `/new-arrivals`, `/best-sellers`):** Multi-facet filtering (Category, Style, UK/Kids Size, Price Range, Color, Rating, Discount, Arrival Date), sorting, grid/list toggle, and pagination.
  - **Real-Time Live Search & Product Quick View:** Debounced navbar search autocomplete, UK size stock indicator, and live customer reviews.
  - **Cart & 3-Step Checkout (`/cart`):** DB-synced cart (`/api/cart/sync/`), live UK-size stock validation (`/api/cart/validate/`), coupon code support (`NTFIRST500`, `WELCOME10`, `STEP20`), UPI / Card / Net Banking / COD checkout, atomic stock deduction, and live Order Tracking.
  - **My Account (`/account`), About Us (`/about`), Contact Us (`/contact`).**
- **Real-Time Sync (Server-Sent Events — `/api/events/stream/`):**
  - Admin inventory/stock edits and order status updates push live to the storefront and `Track Order` modal without page reload.
  - Incoming customer orders trigger live toast alerts, Notification Bell updates, and instant KPI/table refreshes in the Admin Portal.
- **Admin Management Portal (`/admin`):**
  - Dark-sidebar dashboard with live KPIs, drag-and-drop shoe upload, UK size stock matrix, Quick Restock, CSV export, Orders status management, Customers, Coupons CRUD, Analytics, and System Health.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Lucide Icons
- **Backend:** Python 3.11+, Django, Django REST Framework, Pillow
- **Database:** PostgreSQL (`backend/.env` configurable) with automatic SQLite fallback

## Local Setup

### 1. Backend (Django)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py seed_data
.\.venv\Scripts\python manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` for the storefront and `http://localhost:5173/admin` for the Admin Portal.

## Demo Credentials (Seeded)
- **Admin Owner:** `naveen@ntfootwear.in` / `Admin@123`
- **Customer:** `customer@ntfootwear.in` / `User@123`
- **Coupon Code:** `NTFIRST500` (₹500 off)
