# Forever Home

> **Every pet deserves a forever home.**

Forever Home is a full-stack Pet Adoption and Foster Care Platform built with the MERN stack (MongoDB, Express.js, React.js, Node.js), localized for India and styled with an **"Adoption Tag"** paper-craft design system.

---

## Design Notes ("Adoption Tag" Concept)

- **Palette:** Warm cream paper (`#FFF8EC`) with subtle paper grain, deep ink (`#2A2118`), terracotta (`#D9582B`), deep forest green (`#1F4D3F`), marigold (`#F5B83D`), and blush (`#FBE3D6`).
- **Typography:** `Fraunces` for expressive display headings (with marigold brush-stroke highlights), `Plus Jakarta Sans` for body copy, and `Caveat` for handwritten pet names on Polaroid cards.
- **Signature Elements:** Tilted Polaroid pet cards with hover shine, notched collar-tag badges, organic blob masks, hand-drawn paw-trail SVG dividers, subtle rangoli line patterns, and scroll-reveal animations (respecting `prefers-reduced-motion`).
- **Real Photos:** Royalty-free pet and story photos stored in `frontend/public/images/` and `backend/seed-images/`. See [ATTRIBUTIONS.md](./ATTRIBUTIONS.md) for full credits.

---

## Features

- **Public Pet Discovery:** Browse available pets, use the "Find Your Match" quick picker on Home, filter by species pills, gender, Indian city, or search by name/breed with removable active chips and skeleton loading states.
- **Pet Matching Quiz (`/quiz`):** 5-step rule-based compatibility quiz (`GET /api/animals/match`) ranking pets out of 100 with a "Why it matches" breakdown (neutral half-points for unknown traits).
- **Health Records:** Structured vaccination status, sterilization, deworming, medical notes, and IST vaccination dates on animal forms and detail pages, with clear `"Not provided"` labels and shelter-confirmation notices when incomplete.
- **Favourites / Wishlist (`/favorites`):** Applicants can heart/save pets from any card (with optimistic UI and rollback) and manage saved pets on `/favorites`.
- **Shelter Visit Booking:** Applicants can book future 30-minute IST visiting slots (`09:00 AM – 06:00 PM IST`) on available pets; shelters can approve (with 30-min overlap protection), reject, or mark past visits completed; approving an adoption/foster auto-cancels active visits for that pet.
- **Notifications (`/notifications` + Navbar Bell):** Real database-backed notifications for applications and shelter visits, with unread badge polling (45s), dropdown menu, mark-as-read, and delete.
- **Role-Based Authentication & Hardening:** JWT + `bcryptjs` auth, Helmet security headers, `express-rate-limit` on login/register (`20` req / `15` min), strict email & Indian 10-digit phone validation.
  - *Honest note on email validation:* Registration checks strict email syntax, rejects known disposable domains, and performs a 3-second DNS MX (with A-record fallback) lookup. This verifies that the **email domain exists**, **not** that a specific mailbox/inbox exists.
- **Admin Control Center (`/admin-dashboard`):** Platform statistics, user management (with full cascade cleanup across animals, applications, favorites, visits, and notifications), animal management, and application monitoring.

---

## Database Models (Mongoose)

- **`User`:** `name`, `email` (unique, lowercase), `password` (hashed), `role` (`applicant | shelter | admin`), `phone`, `address`, `bio`
- **`Animal`:** `name`, `species`, `breed`, `age`, `gender`, `description`, `location`, `image`, `shelter`, `status`, `health` (`vaccinationStatus`, `sterilized`, `dewormed`, `medicalConditions`, `lastVaccinationDate`, `nextVaccinationDate`), `matching` (`energyLevel`, `suitableHome`, `beginnerFriendly`)
- **`Application`:** `applicant`, `animal`, `applicationType` (`Adoption | Foster`), `reason`, `contactNumber`, `address`, `status` (`Pending | Approved | Rejected`)
- **`Favorite`:** `user`, `animal` (unique compound index on `{ user, animal }`)
- **`Notification`:** `user`, `type`, `message`, `link`, `isRead`
- **`Visit`:** `applicant`, `animal`, `shelter`, `visitDate`, `message`, `status` (`Pending | Approved | Rejected | Completed | Cancelled`)

---

## API Endpoints

### Auth & Profile
- `POST /api/auth/register` — Register `applicant` or `shelter` (rate-limited, email + DNS domain validated)
- `POST /api/auth/login` — Authenticate and receive a 1-day JWT (rate-limited)
- `GET /api/profile`, `PUT /api/profile` — View/update own profile (Indian phone validated when provided)

### Animals
- `GET /api/animals` — List `Available` animals (public)
- `GET /api/animals/match` — Rule-based pet matching quiz results (public)
- `GET /api/animals/my-animals` — List shelter's own animals (`shelter`)
- `GET /api/animals/:id` — Single animal details (public)
- `POST /api/animals`, `PUT /api/animals/:id`, `DELETE /api/animals/:id` — Shelter animal CRUD with Multer image upload and full cascade cleanup

### Applications
- `POST /api/applications` — Submit Adoption/Foster application (`applicant`, Indian phone validated)
- `GET /api/applications/my-applications` — Applicant's applications
- `GET /api/applications/shelter-applications` — Shelter's incoming applications
- `PUT /api/applications/:id/status` — Approve/Reject pending application (auto-rejects competing apps & auto-cancels active visits on approval)

### Favourites (`applicant`)
- `GET /api/favorites`, `GET /api/favorites/ids`, `POST /api/favorites/:animalId`, `DELETE /api/favorites/:animalId`

### Visits
- `POST /api/visits` — Book 30-min IST visit slot (`applicant`)
- `GET /api/visits/my-visits`, `GET /api/visits/shelter-visits`
- `PUT /api/visits/:id/cancel` (`applicant`), `PUT /api/visits/:id/status` (`shelter`: `Approved`, `Rejected`, `Completed`)

### Notifications (logged-in users)
- `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/read-all`, `PUT /api/notifications/:id/read`, `DELETE /api/notifications/:id`

### Admin (`admin`)
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `DELETE /api/admin/users/:id`, `GET /api/admin/animals`, `DELETE /api/admin/animals/:id`, `GET /api/admin/applications`

---

## Setup & Running Locally

### 1. Backend
```bash
cd ForeverHome/backend
npm install
# Copy .env.example to .env and configure MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run seed:reset
npm run dev
```

### 2. Frontend
```bash
cd ForeverHome/frontend
npm install
# Copy .env.example to .env (VITE_API_URL=http://localhost:5000)
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Credentials (after `npm run seed` or `npm run seed:reset`)

| Role      | Name                    | Email                      | Password    |
|-----------|-------------------------|----------------------------|-------------|
| Admin     | Platform Admin          | `admin@foreverhome.com`    | `Admin@123` |
| Shelter   | Paws & Claws Sanctuary  | `paws@foreverhome.com`     | `Demo@123`  |
| Shelter   | Sunny Tail Rescue       | `sunnytail@foreverhome.com`| `Demo@123`  |
| Applicant | Ananya Sharma           | `ananya@foreverhome.com`   | `Demo@123`  |
