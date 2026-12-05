# Water Solutions Product Catalogue & Lead Management Platform

A production-ready MERN (MongoDB, Express, React, Node.js — pure JavaScript) product discovery CMS and lead generation platform designed for a water purification, softening, and ionization business.

Customers scan a single general QR code to browse Main Categories, Subcategories, and Products, inspect technical specifications, and submit an **"I'm Interested"** enquiry — recording explicit consent and customer details in MongoDB and triggering an instant SMS alert to the entrepreneur. There is **no** shopping cart, checkout, or online payment.

---

## Key Features

- **100% Dynamic CMS & Catalogue**: Managed in MongoDB and editable through the Admin Dashboard.
- **Two-Level Structured Catalogue**: Separate `MainCategory`, `SubCategory` (`mainCategoryId` ref), and `Product` (`mainCategoryId` + `subCategoryId` refs) collections with cascading Admin dropdowns, active/deactive visibility cascading, and dependency-checked permanent deletion.
- **Dynamic Product Specifications**: Key-value specification builder per product, multi-image galleries (Cloudinary upload or URL), optional verified price visibility (`showPrice`), and admin preview mode.
- **Lead Capture, Consent & CRM**: Explicit customer consent (`consent.accepted`, `consent.acceptedAt`), Indian mobile normalization, cooldown-based duplicate protection, server-side search/filters/pagination, lead statuses (`New`, `Contacted`, `Follow-up`, `Converted`, `Lost`), notes, and **ExcelJS** `.xlsx` export.
- **SMS Notifications (MSG91 / Indian DLT)**: Sends instant SMS alerts on new enquiries (`smsStatus: "sent" | "failed" | "skipped"`), records attempt counts and errors, supports one-click retries, and can be safely disabled in staging (`SMS_PROVIDER=disabled`).
- **Single General QR Code**: Stable QR pointing to the public homepage with source tracking (`?source=printed-qr`), downloadable in PNG and SVG formats.

---

## Project Structure

```
water-solutions-platform/
├── client/                 # React 19 + Vite + JavaScript (.jsx/.js) + Tailwind CSS v4
│   ├── public/images/      # Seeded static illustrations
│   ├── src/
│   │   ├── ApiConfig.js    # Centralized API endpoint constants & Axios client
│   │   ├── App.jsx         # React Router configuration
│   │   ├── context/        # AuthContext & ToastContext
│   │   └── Components/     # Feature-based folders (each with .jsx + .css)
│   │       ├── Header/, Footer/, PublicLayout/, Home/, Catalogue/, Category/
│   │       ├── ProductDetail/, Enquiry/, Common/
│   │       └── AdminLogin/, AdminLayout/, AdminDashboard/, AdminMainCategories/,
│   │           AdminSubCategories/, AdminProducts/, AdminLeads/, AdminReports/, AdminSettings/
│   └── vercel.json         # Vercel SPA rewrite rules
├── server/                 # Node.js + Express + CommonJS MVC + Mongoose
│   ├── config/             # db.js (MongoDB + Cloudinary) & env.js (strict prod/staging checks)
│   ├── controller/
│   │   ├── admin/          # auth, mainCategory, subCategory, product, lead, dashboard, media, settings, websiteContent
│   │   └── user/           # public category, product, lead, websiteContent controllers
│   ├── middleware/         # token.js (JWT + admin active check), security.js, upload.js
│   ├── models/             # Admin, MainCategory, SubCategory, Product, Lead, Settings
│   ├── routes/             # adminRoutes.js & publicRoutes.js
│   ├── scripts/            # seed.js & setupAdmin.js
│   ├── utils/              # helpers.js & validation.js
│   ├── tests/              # Vitest + Supertest + mongodb-memory-server integration tests
│   └── server.js           # Express app setup & server startup
├── render.yaml             # Render Web Service blueprint
└── package.json            # NPM workspaces root
```

---

## Local Setup

### 1. Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- MongoDB Atlas URI (or `USE_IN_MEMORY_DB=true` for local testing without MongoDB)

### 2. Install Dependencies
```bash
cd water-solutions-platform
npm install
```

### 3. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Edit `server/.env` and `client/.env` for local development.

### 4. Create Admin Account, Seed Catalogue & Run Dev Servers
```bash
npm run setup:admin
npm run seed
npm run dev
```
- Public Website: `http://localhost:5173`
- Admin Portal: `http://localhost:5173/admin/login`
- Backend API: `http://localhost:5000/api/v1`

---

## Running Tests & Production Build

```bash
# Run server and client tests
npm test

# Production build (Server syntax check + Client Vite bundle)
npm run build
```

---

## Staging Deployment Guide

> **Safety Rule**: Always use a dedicated staging database (e.g. `water-solutions-staging` on MongoDB Atlas) and set `SMS_PROVIDER=disabled` during initial staging verification so no production data or real SMS messages are triggered.

### 1. Database Setup (MongoDB Atlas — Staging)
1. Create or reuse a MongoDB Atlas cluster and add a dedicated database user for staging.
2. In **Network Access**, allow connections from your Render outbound IP addresses (or `0.0.0.0/0` if dynamic IPs are used on Render Free/Starter tier).
3. Copy the SRV connection string targeting a dedicated staging database name:
   `mongodb+srv://<staging_user>:<url_encoded_password>@<cluster>.mongodb.net/water-solutions-staging?retryWrites=true&w=majority`

### 2. Backend Deployment (Render)
You can deploy using the included [render.yaml](file:///home/bharath/Projects/check/water-solutions-platform/render.yaml) blueprint or manually configure a **Web Service** pointing to `water-solutions-platform`:
- **Runtime**: Node
- **Build Command**: `npm install && npm run build --workspace=server`
- **Start Command**: `npm run start --workspace=server`
- **Health Check Path**: `/health`

Set these **Environment Variables** on Render (the server will refuse to boot in `NODE_ENV=production` if required security variables or remote DB settings are missing):
- `NODE_ENV=production`
- `USE_IN_MEMORY_DB=false`
- `MONGODB_URI=<your-atlas-staging-srv-uri>`
- `JWT_SECRET=<random-secret-at-least-32-characters>`
- `JWT_EXPIRES_IN=7d`
- `CLIENT_URL=https://<your-vercel-staging-domain>.vercel.app` *(comma-separated if testing preview URLs too)*
- `PUBLIC_SITE_URL=https://<your-vercel-staging-domain>.vercel.app`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER=water-solutions-staging`
- `SMS_PROVIDER=disabled` *(keep `disabled` in staging until ready for DLT SMS verification)*
- `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID`, `MSG91_COUNTRY_CODE=91` *(when testing MSG91)*
- `NOTIFICATION_MOBILES=<10-digit-test-mobile>` *(only when `SMS_PROVIDER=msg91`)*
- `DUPLICATE_ENQUIRY_COOLDOWN_MINUTES=5`

#### One-Time Staging Initialization (Render Shell)
Set `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and a strong `INITIAL_ADMIN_PASSWORD` (min 10 chars, not `.env.example` defaults) in Render env temporarily (or pass inline in shell), then run:
```bash
npm run setup:admin --workspace=server
npm run seed --workspace=server
```
- `setupAdmin.js` is idempotent and exits safely without overwriting if the admin email already exists.
- `seed.js` is idempotent and skips seeding if `MainCategory` documents already exist.

### 3. Frontend Deployment (Vercel)
1. Import the repository in Vercel with **Root Directory** set to `water-solutions-platform/client`.
2. **Framework Preset**: Vite (`npm run build`, output directory `dist`).
3. Set Vercel Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-staging-service>.onrender.com/api/v1`
4. `client/vercel.json` handles SPA client-side route rewrites (`/(.*) -> /index.html`).
5. Ensure `CLIENT_URL` on Render matches the exact Vercel origin (`https://...vercel.app`) for CORS and cross-site auth cookies.
