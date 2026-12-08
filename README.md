# MediSlot — Multi-Speciality Clinic Appointment Platform

**Student Roll Number:** 24CS082  
**Batch:** A2  
**Subject:** ITUE301 — Advanced Web Development Frameworks (Set B)  
**Repository:** [ITUE301-exam-24CS082-A2_awdf](https://github.com/YASH-PATEL-24cs082/ITUE301-exam-24CS082-A2_awdf)

---

## Project Description

MediSlot is a full-stack MERN clinic appointment booking platform that replaces manual phone-call and physical-register scheduling with a digital workflow for patients and doctors.

## Problem Statement

The clinic currently manages appointments through phone calls and physical registers, causing four operational issues:
- Two patients sometimes receive the same doctor's time slot.
- Patients cannot digitally track or cancel their appointments.
- Doctors cannot efficiently update patient visit status in real time.
- Doctor listings become slow during peak clinic hours.

---

## Technology Stack

- **Frontend:** React.js, Vite, JavaScript, React Router DOM, React Context API, `React.lazy`, `Suspense`, Fetch API, CSS
- **Backend:** Node.js, Express.js, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, Express middleware
- **Database:** MongoDB Atlas (Cloud), Mongoose ODM (`medslot` database)
- **Performance & Async:** `node-cache`, Node.js `EventEmitter`

---

## Folder Structure

```text
ITUE301-exam-24CS082-A2_awdf/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── scripts/
│   │   └── seedDoctors.js
│   ├── utils/
│   │   └── cache.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## MongoDB Atlas Configuration

1. Create a free **M0 Cluster** in MongoDB Atlas.
2. Under **Security → Database Access**, create a database user with **Read and write to any database**.
3. Under **Security → Network Access**, allow your IP (`0.0.0.0/0` for development).
4. Copy the Node.js driver connection string and target the `medslot` database (`server/config/db.js` connects via `mongoose.connect(MONGO_URI, { dbName: 'medslot' })`).
5. Mongoose automatically manages the three required collections: `users`, `doctors`, and `appointments`.

---

## Environment Variables

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_key
PORT=5000
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000
```

> Never commit real `.env` files. Both `server/.env` and `client/.env` are listed in `.gitignore`.

---

## Database Seeding Instructions

From the `server/` directory:
```bash
npm run seed
```
This seeds 4 doctors (including `Dr. Sneha Deshmukh` with `isAvailable: false`) and a demo doctor account (`doctor@medslot.com` / `Doctor@123`).

---

## Installation & Run Instructions

### Backend
```bash
cd server
npm install
npm start
# or: node server.js
```

### Frontend
```bash
cd client
npm install
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (forces `role: 'patient'`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1-hour JWT |
| `GET` | `/api/v1/doctors` | Public | List all doctors (cached with `node-cache`, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor only | Toggle doctor `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient only | Validate, check slot clash, compute fee, save & emit reminder |
| `GET` | `/api/v1/appointments/my` | Patient only | Get appointments for the logged-in patient |
| `GET` | `/api/v1/appointments` | Doctor only | Get all clinic appointments for `DoctorPanel` |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (403 if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor only | Advance status (`booked → checked-in → in-consultation → completed`) |

---

## Authentication & Role-Based Access

- Passwords are hashed using `bcryptjs` (`select: false` on the `User` schema so hashes are never returned).
- `POST /api/v1/auth/register` ignores any client-supplied `role` and always assigns `patient`.
- `POST /api/v1/auth/login` signs a JWT containing `{ id, role }` with `expiresIn: '1h'`.
- `authGuard` verifies the `Authorization: Bearer <token>` header and attaches `req.user`.
- `authorize(...roles)` enforces role permissions (`patient` vs `doctor`) and returns HTTP `403` on unauthorized roles.

---

## Richardson Maturity Model

MediSlot achieves **Level 2** on the Richardson Maturity Model because it models distinct domain resources (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/auth`) and uses semantic HTTP verbs (`GET`, `POST`, `PATCH`) with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It stops short of Level 3 because responses do not include HATEOAS hypermedia links.

---

## Lazy Loading Bundle Measurements (Vite Build)

`DoctorPanel` is code-split using `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<Suspense fallback={<div className="loading-state">Loading doctor tools…</div>}>`.

- **Before Lazy Loading (`vite build`):**
  - `dist/assets/index-Wxy29JnL.js`: **182.94 kB** (gzip: `58.40 kB`)
- **After Lazy Loading (`vite build`):**
  - `dist/assets/index-8_iwRTYo.js`: **180.10 kB** (gzip: `58.20 kB`)
  - `dist/assets/DoctorPanel-D244zVik.js`: **4.26 kB** (gzip: `1.58 kB`) — separate chunk loaded only when `/doctor` is visited.

---

## Cache Performance Measurements (`GET /api/v1/doctors`)

Measured against MongoDB Atlas with `node-cache` (`key: doctors:all`, `TTL: 60s`):

| Request | Response time (Server) | Response time (Client) |
| :--- | :--- | :--- |
| MISS 1 | 133.83 ms | 138.10 ms |
| MISS 2 | 69.35 ms | 73.03 ms |
| MISS 3 | 54.45 ms | 56.90 ms |
| **Average MISS** | **85.88 ms** | **89.34 ms** |
| HIT 1 | 0.70 ms | 4.68 ms |
| HIT 2 | 0.35 ms | 2.29 ms |
| HIT 3 | 0.51 ms | 2.92 ms |
| **Average HIT** | **0.52 ms** | **3.30 ms** |

Cache HIT responses are over 160x faster on the server because `node-cache` serves the doctor list directly from in-memory RAM instead of executing a remote network round-trip to MongoDB Atlas.

---

## EventEmitter Asynchronous Reminder Evidence

Server console output captured during `POST /api/v1/appointments` (notice HTTP `201` completes in `94.49 ms` before `[REMINDER] done` logs 2 seconds later):

```text
[REMINDER] start | 2026-12-08T08:35:53.316Z | Appointment: MS1796718953285339 | Doctor: Dr. Aarav Mehta | Date: 2026-12-09 | Slot: 10:00
[POST] /api/v1/appointments 201 94.49 ms
...
[REMINDER] done  | 2026-12-08T08:35:55.328Z | SMS reminder sent for MS1796718953285339 (Dr. Aarav Mehta at 10:00)
```

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

If MediSlot runs three Node.js instances behind a load balancer, each process maintains its own isolated V8 heap and cannot share local memory:
- **`node-cache`:** Each instance holds a separate cache, so invalidating `doctors:all` on Instance A leaves stale data on Instances B and C until their TTL expires.
- **In-process `EventEmitter`:** Events emitted on Instance A are only heard by listeners inside Instance A, and pending `setTimeout` reminders are lost if that instance restarts.
- **Slot-clash checking:** A standard `findOne` pre-check is non-atomic across concurrent requests on different instances, risking race-condition double bookings unless backed by a database-level partial unique index (`{ doctorId: 1, date: 1, timeSlot: 1 }` on active statuses) or MongoDB transactions.
- **Recommended architecture:** Use **Redis** for shared distributed caching, **RabbitMQ or Redis Streams** for durable cross-instance event messaging, **MongoDB transactions + partial unique index** for atomic slot booking, and keep all Express instances **stateless**.

---

## Evidence & Verification

- **Database Seeding:** Verified 4 doctors and demo doctor user seeded into `medslot` on MongoDB Atlas.
- **API & Concurrency Verification:** Tested all endpoints (`201`, `200`, `400`, `409`), server-side fee calculation (`₹400` video / `₹500` in-person), cancellation + rebooking, and strict status transitions.
- **Frontend Production Build:** Verified `vite build` output before and after `React.lazy` + `Suspense`.
