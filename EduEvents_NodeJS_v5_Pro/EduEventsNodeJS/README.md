# 🎓 EduEvents India — College Event Management System v3

> **Full-Stack Node.js + MySQL** College Event Platform  
> Inspired by apps like *Event Planner: Birthday, Party* and *Event Planner – Guests, Todo*  
> **PRODUCTION-READY** with payment, email, PDF, real-time notifications & 9-country university database

---

## ✅ PAYMENT — YES, IT'S FULLY INCLUDED!

| Payment Feature | Status |
|---|---|
| 💳 UPI (Google Pay, PhonePe, BHIM, Paytm) | ✅ Dummy Flow |
| 💳 Credit/Debit Card (Visa, Mastercard, RuPay) | ✅ Dummy Flow |
| 🏦 Net Banking (SBI, HDFC, ICICI, Axis, Kotak) | ✅ Dummy Flow |
| 👝 Wallets (Paytm, Amazon Pay, Freecharge) | ✅ Dummy Flow |
| 💸 Category Discounts (SC-ST/OBC 50%, Student 10%) | ✅ Working |
| 📧 Payment Receipt Email | ✅ Sent automatically |
| 📊 Revenue Dashboard | ✅ Admin sees total revenue |
| 💰 Platform Fee (2%) | ✅ Auto-calculated |

> To upgrade to **real Razorpay**, just replace `/server/routes/payment.js` with the Razorpay SDK.

---

## 🌟 ALL FEATURES

### Student Features
- ✅ Register / Login with email
- ✅ Browse events with 7-filter search (level, category, country, state, fee, sort, keyword)
- ✅ Register for events with **discount categories**
- ✅ **Dummy Payment** — UPI / Card / Net Banking / Wallet
- ✅ **Favorites** — save events with ❤️
- ✅ **Preferences** — choose preferred levels, categories, fee type
- ✅ **Notifications** — real-time via Socket.IO + email
- ✅ View my registrations + cancel
- ✅ Download winner certificate (PDF)
- ✅ Profile management + change password

### Admin Features
- ✅ Admin login with role-based access
- ✅ **Dashboard** with 6 KPI cards + revenue chart + level breakdown
- ✅ **Create / Edit / Delete events** with image upload
- ✅ **5 Event Levels**: Intracollegiate → International (color-coded)
- ✅ **7 Event Categories**: Technical, Cultural, Sports, Academic, Science, Law, Management
- ✅ **Announce Winners** with automatic email notification
- ✅ **Download Participant PDF** for any event
- ✅ **Mark Attendance** for students
- ✅ View all students & registrations
- ✅ Post Announcements (with pin/event link)

### Technical Features
- ✅ Real-time notifications via **Socket.IO**
- ✅ **Email** via Nodemailer (registration confirmation, payment receipt, winner announcement, deadline reminder)
- ✅ **PDF generation** via PDFKit (participant list + certificates)
- ✅ **Image upload** + auto-resize via Sharp
- ✅ Cron job for deadline reminders (daily 9 AM)
- ✅ MySQL database with triggers, views, audit log
- ✅ 9 countries + 100+ universities pre-loaded
- ✅ 21 seed events covering all 5 levels

---

## 📁 PROJECT STRUCTURE

```
EduEventsNodeJS/
├── server/
│   ├── app.js                  ← Main Express server + Socket.IO
│   ├── config/
│   │   └── db.js               ← MySQL connection pool
│   ├── middleware/
│   │   └── auth.js             ← Session guards
│   ├── routes/
│   │   ├── home.js             ← Homepage
│   │   ├── auth.js             ← Login / Register
│   │   ├── events.js           ← Browse + Register + Favorite
│   │   ├── admin.js            ← Admin CRUD + Winners
│   │   ├── student.js          ← Student portal
│   │   ├── payment.js          ← Dummy payment flow ← PAYMENT HERE
│   │   ├── pdf.js              ← PDF downloads
│   │   └── api.js              ← JSON APIs
│   └── utils/
│       ├── mailer.js           ← Email (6 templates)
│       └── pdfGenerator.js     ← PDF (participant list + certificate)
├── views/
│   ├── home.ejs                ← Homepage with hero
│   ├── auth/
│   │   ├── login.ejs
│   │   ├── register.ejs
│   │   └── admin-login.ejs
│   ├── events/
│   │   ├── index.ejs           ← Event listing + filters
│   │   └── detail.ejs          ← Event detail + registration
│   ├── admin/
│   │   ├── dashboard.ejs       ← Charts + KPIs
│   │   ├── events.ejs          ← Event management table
│   │   ├── event-form.ejs      ← Create/Edit form
│   │   ├── registrations.ejs   ← All registrations
│   │   ├── winners.ejs         ← Announce winners
│   │   ├── students.ejs        ← Student list
│   │   └── announcements.ejs   ← Post announcements
│   ├── student/
│   │   ├── dashboard.ejs       ← Student home
│   │   ├── registrations.ejs   ← My bookings
│   │   ├── favorites.ejs       ← Saved events
│   │   ├── notifications.ejs   ← All notifications
│   │   ├── preferences.ejs     ← Event preferences
│   │   └── profile.ejs         ← Edit profile
│   ├── payment/
│   │   ├── checkout.ejs        ← ← PAYMENT PAGE (UPI/Card/NB/Wallet)
│   │   └── success.ejs         ← ← PAYMENT SUCCESS PAGE
│   └── partials/
│       ├── header.ejs          ← Navbar + flash messages
│       └── footer.ejs          ← Footer + Socket.IO
├── public/
│   ├── css/style.css           ← Master CSS (1000+ lines)
│   └── js/app.js               ← Client JS (search, charts, payment)
├── database.sql                ← FULL DATABASE SCHEMA ← RUN THIS FIRST
├── .env.example                ← Configuration template
└── package.json
```

---

## 🚀 STEP-BY-STEP SETUP

### Step 1 — Install Prerequisites
```bash
# Install Node.js v18+
# Download from: https://nodejs.org

# Install MySQL 8+
# Download from: https://dev.mysql.com/downloads/
```

### Step 2 — Create the Database
```bash
# Open MySQL terminal
mysql -u root -p

# Then run the SQL file:
source /path/to/EduEventsNodeJS/database.sql

# OR use MySQL Workbench:
# File → Open SQL Script → database.sql → Execute (⚡)
```

### Step 3 — Configure Environment
```bash
# Copy the example env file
cp .env.example .env

# Edit .env with your values:
nano .env  # or use VS Code / Notepad
```

**.env settings to change:**
```env
DB_HOST=localhost
DB_USER=root
DB_PASS=YOUR_MYSQL_PASSWORD     ← Change this
DB_NAME=eduevents

# For emails (optional - app works without it)
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password    ← Gmail App Password (not your login password)
```

> **Gmail App Password**: Google Account → Security → 2-Step Verification → App Passwords → Generate

### Step 4 — Install Dependencies
```bash
cd EduEventsNodeJS
npm install
```

### Step 5 — Start the Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### Step 6 — Open in Browser
```
🌐 Homepage:     http://localhost:3000
👤 Student:      http://localhost:3000/auth/login
🔐 Admin:        http://localhost:3000/auth/admin/login
```

---

## 🔐 LOGIN CREDENTIALS

### Admin
| Field | Value |
|---|---|
| Email | `admin@eduevents.com` |
| Password | `Admin@123` |

### Student — Register yourself at `/auth/register`
> Pick any university from 100+ options across 9 countries

---

## 💳 HOW PAYMENT WORKS

```
Student clicks "Register for Event"
         ↓
Selects category (General / Student / SC-ST / Faculty)
         ↓
If event has fee > ₹0:
  → Redirected to /payment/checkout
  → Choose UPI / Card / Net Banking / Wallet
  → Click "Pay Now" (simulates 2-second processing)
  → Payment marked as SUCCESS
  → Email receipt sent
  → Booking ID created
  → Redirected to /payment/success
         ↓
If event is FREE:
  → Registered instantly (no payment page)
  → Confirmation email sent
```

### Payment Files:
- **Checkout UI:** `views/payment/checkout.ejs`
- **Backend logic:** `server/routes/payment.js`
- **Email receipt:** `server/utils/mailer.js` → `sendPaymentReceipt()`

---

## 📊 DATABASE — 13 TABLES

| Table | Purpose |
|---|---|
| `countries` | 9 countries (India, UK, France, Germany, Singapore, Canada, China, Japan, Korea) |
| `states` | All states/regions for each country |
| `universities` | 100+ universities across all 9 countries |
| `admins` | Admin accounts with roles |
| `students` | Student accounts with preferences |
| `events` | Events with 5 levels + 7 categories |
| `registrations` | Student event registrations |
| `payments` | Payment transaction log |
| `favorites` | Student saved events |
| `notifications` | In-app notifications |
| `winners` | Winner announcements |
| `announcements` | Admin announcements |
| `audit_logs` | System audit trail |

---

## 🌍 UNIVERSITIES COVERED

| Country | Count | Examples |
|---|---|---|
| 🇮🇳 India | 50+ | IIT Bombay, IIM Ahmedabad, BITS Pilani, Anna University, VIT |
| 🇬🇧 UK | 15 | Oxford, Cambridge, Imperial, UCL, Edinburgh |
| 🇫🇷 France | 10 | Sorbonne, École Polytechnique, HEC Paris, Sciences Po |
| 🇩🇪 Germany | 10 | LMU Munich, TU Munich, Heidelberg, RWTH Aachen |
| 🇸🇬 Singapore | 5 | NUS, NTU, SMU, SUTD, SIT |
| 🇨🇦 Canada | 10 | Toronto, McGill, UBC, Waterloo, Alberta |
| 🇨🇳 China | 10 | Peking, Tsinghua, Fudan, Zhejiang, SJTU |
| 🇯🇵 Japan | 10 | Tokyo, Kyoto, Osaka, Keio, Waseda |
| 🇰🇷 South Korea | 10 | SNU, KAIST, Yonsei, Korea University, POSTECH |

---

## 🎯 VIVA Q&A

**Q: What tech stack is used?**
> Node.js (Express), MySQL (mysql2), EJS templates, Bootstrap 5, Socket.IO

**Q: How does real-time notification work?**
> Socket.IO maintains a WebSocket connection. When a new event is created or winner announced, the server emits an event to all connected students.

**Q: How is payment secured?**
> In production, this connects to Razorpay's server-side SDK. The card numbers never reach our server — they go directly to the payment gateway. We store only the transaction ID.

**Q: What is the 5-level classification?**
> Intracollegiate (within college) → Intercollegiate → State → National → International

**Q: How do email notifications work?**
> Nodemailer sends HTML emails via SMTP. Triggered on: registration, payment, deadline (cron job daily 9 AM), winner announcement.

**Q: How are PDFs generated?**
> PDFKit creates professional PDFs server-side. No browser printing needed. Streaming directly to HTTP response.

---

## 📦 Dependencies

```json
express, mysql2, bcrypt, express-session, ejs,
express-fileupload, nodemailer, pdfkit, socket.io,
dotenv, uuid, sharp, node-cron, connect-flash,
helmet, compression, morgan, express-rate-limit
```

---

*Built for College Mini Project Submission · EduEvents India v3*
