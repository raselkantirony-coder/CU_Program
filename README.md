# University of Chittagong — Diamond Jubilee 2026 Portal (CU60)

**Developed by [Rasel Kanti Rony](https://raselkantirony-coder.github.io/my-portfolio/)**

A responsive, Bootstrap 5 event registration, SMS OTP verification, online payment gateway (bKash / Nagad / Rocket / SSLCommerz), and exact **A4 Admit Card & Money Receipt** portal built for the University of Chittagong Diamond Jubilee 2026.

## Key Features
- **Bootstrap 5.3.3 Responsive Architecture** — Desktop, tablet, and mobile ready.
- **Official CU60 Branding** — Uses official CU crest (`logo.svg`), official 60th Diamond Jubilee banner (`cu60-banner.png`), and CU60 event schedule.
- **4-Step Registration Wizard**:
  1. Personal/Academic Details + Drag-and-Drop Passport Photo Upload (auto 3:4 portrait crop) + Built-in Demo Avatars + Up to 4 Guests with live fee calculation.
  2. Mobile SMS OTP Verification (interactive SMS toast + 1-click Auto-Fill in Demo Mode).
  3. Payment Gateway Checkout (bKash, Nagad, Rocket, SSLCommerz/Card).
  4. Instant Confirmation + Confetti Celebration.
- **Exact A4 Admit Card (210mm x 297mm) & Money Receipt** — Scannable QR code, participant photo, official seals, tear-off kit/meal/cultural tokens, **A4 PDF Download**, **HD PNG Download**, and **Direct A4 Print**.
- **Swappable API Gateways (`js/config.js` & `js/api-service.js`)** — Switch `DEMO_MODE: false` to connect live SMS (SSL Wireless / BulkSMSBD / GreenWeb / Twilio) and Payment (bKash / Nagad / Rocket / SSLCommerz) backend endpoints.

## Deploy on GitHub Pages
1. Create a new public repository on GitHub (e.g., `cu60-diamond-jubilee`).
2. Upload all files inside this folder (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to the repository root.
3. Go to **Settings -> Pages -> Deploy from a branch -> `main` / `/ (root)` -> Save**.
4. Your live demo URL will be ready within 1–2 minutes.

## Demo Login Credentials
- **Mobile:** `01712345678`
- **Password:** `123456`
- Or click **"১-ক্লিকে ডেমো লগইন"** inside the Login modal.
