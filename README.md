# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Roll Number / Batch:** `24DIT031` · Batch `A`  
**Stack:** React (Vite) + Express.js + MongoDB (Mongoose) · `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`

---

## Project Structure

```text
itue301-exam-24DIT031-A/
├── backend/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFoundHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/cache.js
│   ├── seed.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .env.example
└── README.md
```

---

## MongoDB Setup Steps

1. Ensure MongoDB (`mongod` 7.x or MongoDB Atlas) is running and accessible.
2. Create `backend/.env` using `.env.example` as a reference:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=replace_with_strong_random_secret_key
   PORT=5001
   ```
3. Seed the `Hub` and `Customer` collections (4 hubs including 1 non-operational hub, plus 1 customer and 1 agent account with `role: 'agent'` set directly in MongoDB):
   ```bash
   cd backend
   npm run seed
   ```
   Seeded demo credentials:
   - **Customer:** `aarav@swiftparcel.in` / `Customer@123`
   - **Agent:** `agent@swiftparcel.in` / `Agent@123`

---

## Run Instructions

### Backend
```bash
cd backend
npm install
npm start
# Or directly:
node server.js
```
The API server listens on `http://localhost:5001` (base path `/api/v1`).

### Frontend
1. Create `frontend/.env` with:
   ```env
   VITE_API_URL=http://localhost:5001/api/v1
   ```
2. Install dependencies and start the Vite dev server (or production preview):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Production build:
   ```bash
   npm run build
   ```

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, `role` forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Validate body, compute charge on server, save parcel, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest first with populated hub |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel a `booked` parcel (`403` if not owner, `400` if not `booked`) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Forward-only status transition (`booked -> in-transit -> out-for-delivery -> delivered`) |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for the Agent Panel workflow |

---

## Task 2: Lazy Loading Bundle-Size Measurement

Measured using `npm run build` (`vite build`) before and after switching `AgentPanel` to `React.lazy` + `Suspense`:

| Build Variant | Main JS Bundle File | Main JS Bundle Size | Gzip Size | Lazy Chunk (`AgentPanel`) |
| :--- | :--- | :--- | :--- | :--- |
| **Before lazy loading** | `dist/assets/index-aMCA2QwC.js` | `183.70 kB` | `58.94 kB` | None (bundled into main) |
| **After lazy loading (`React.lazy`)** | `dist/assets/index-BkUFFsMr.js` | `181.62 kB` | `58.75 kB` | `AgentPanel-tm49EnJz.js` (`3.51 kB`, gzip `1.45 kB`) |

---

## Task 3: Richardson Maturity Model Assessment

This API reaches **Level 2** of the Richardson Maturity Model because it organizes endpoints around distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).  
It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia control links (`_links`) to drive client state transitions dynamically.

---

## Task 5(b): `GET /api/v1/hubs` Cache Response-Time Evidence

Measured across 3 uncached (`X-Cache: MISS`, after `PATCH /api/v1/hubs/:id` invalidation) and 3 cached (`X-Cache: HIT`) requests to `GET /api/v1/hubs`:

| Request # | `X-Cache: MISS` Client Time (ms) | `X-Cache: MISS` Server Time (ms) | `X-Cache: HIT` Client Time (ms) | `X-Cache: HIT` Server Time (ms) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `2.22 ms` | `0.54 ms` | `1.66 ms` | `0.10 ms` |
| 2 | `2.25 ms` | `0.58 ms` | `1.61 ms` | `0.10 ms` |
| 3 | `2.66 ms` | `0.97 ms` | `1.41 ms` | `0.10 ms` |
| **Average** | **`2.38 ms`** | **`0.70 ms`** | **`1.56 ms`** | **`0.10 ms`** |

Serving `GET /api/v1/hubs` from `node-cache` avoids the MongoDB query and document serialization overhead on every read, reducing server processing time by ~7× (`0.70 ms` down to `0.10 ms`) and lowering total request latency under load.

---

## Task 5(d): Scaling Analysis (3 Load-Balanced Instances)

With 3 Express instances behind a load balancer, in-memory `node-cache` breaks cache coherence: when an agent toggles a hub on Instance 1, `cache.del('hubs:all')` only clears Instance 1's RAM while Instances 2 and 3 keep serving stale hub availability until their 60-second TTL expires. Likewise, an in-process `EventEmitter` only delivers `parcel-booked` inside the local Node process, so notifications are lost if that instance crashes mid-delay and cannot be consumed or scaled independently by separate worker nodes. To preserve **stateless service design** where any instance can handle any request identically, replace `node-cache` with a centralized distributed cache such as **Redis** (shared keyspace and invalidation across all instances) and replace `EventEmitter` with a durable external message broker/queue such as **BullMQ (Redis) or RabbitMQ / Kafka** so background jobs persist outside API instance memory.
