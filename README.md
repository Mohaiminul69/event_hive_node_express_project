# EventHive API

A backend for community events and ticket booking. Organizers create and manage events with a fixed number of seats; attendees browse events, book tickets and cancel bookings. Seat counts and prices are calculated on the server, and bookings run inside database transactions so the same seats can never be sold twice.

## Links

| | |
| :--- | :--- |
| **Live API** | https://eventhivenodeexpressproject.vercel.app |
| **GitHub repository** | https://github.com/Mohaiminul69/event_hive_node_express_project |
| **Interview video: Q1, JWT Authentication Flow** | https://drive.google.com/file/d/10ptQkQQme53TeDZij2-f6ztMwC9j-pd6/view?usp=sharing |
| **Interview video: Q3, SQL Injection & Parameterized Queries** | https://drive.google.com/file/d/10QP2IRCCw5k3N7o3Fv-7Vi-fo0HdcLZv/view?usp=sharing |

## Tech Stack

- **Node.js** (22.x) + **TypeScript** (strict mode)
- **Express 5**, feature-based modules with a `route → controller → service` layered structure
- **PostgreSQL** (hosted on Neon) through the native **`pg`** driver (`Pool`). There's no ORM, and every query is parameterized.
- **bcrypt** for password hashing, **jsonwebtoken** for authentication
- A custom **`AppError`** class with centralized error-handling middleware
- Deployed on **Vercel**

## Roles

| Role | Can do |
| :--- | :--- |
| `attendee` | Sign up, log in, browse and search events, book tickets, view and cancel their own bookings |
| `organizer` | Everything an attendee can do, plus create, update and delete their **own** events. Organizers cannot book tickets for their own events. |

## Getting Started

### Prerequisites

- Node.js 22.x or later
- A PostgreSQL database, for example a free [Neon](https://neon.tech) project

### Setup

```bash
git clone https://github.com/Mohaiminul69/event_hive_node_express_project.git
cd event_hive_node_express_project
npm install
```

Create a `.env` file in the project root (see [Environment Variables](#environment-variables)), then start the development server:

```bash
npm run dev
```

The `users`, `events` and `bookings` tables are created automatically on startup if they don't exist yet.

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Runs the server with auto-reload (`tsx watch`) |
| `npm run build` | Type-checks and compiles TypeScript into `dist/` |
| `npm start` | Runs the compiled server from `dist/` |
| `npm run deploy` | Builds and deploys to Vercel production |

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@your-neon-host.neon.tech/neondb?sslmode=require
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

| Variable | Description |
| :--- | :--- |
| `PORT` | Port for the local server (not needed on Vercel) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | How long a token stays valid, e.g. `7d` |

## Project Structure

```text
src/
├── app.ts                  # Express app: middleware and routes
├── server.ts               # Entry point: creates tables, starts the server
├── config/
│   ├── db.ts               # Shared pg Pool
│   └── initDB.ts           # CREATE TABLE statements
├── middleware/
│   ├── auth.middleware.ts  # JWT verification (auth) and role checks (authorize)
│   └── error.middleware.ts # 404 handler and centralized error handler
├── modules/
│   ├── auth/               # signup, login
│   ├── event/              # event CRUD and search
│   └── booking/            # booking, listing and cancelling tickets
├── types/
│   └── express.d.ts        # Adds req.user to Express's Request type
└── utils/
    ├── AppError.ts         # Error class with an HTTP status code
    └── parseId.ts          # Validates :id route parameters
```

## Database Schema

**users**: `id`, `name`, `email` (unique), `password` (bcrypt hash, never returned), `role` (`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (between 0 and `total_seats`), `price` (`NUMERIC(10,2)`, ≥ 0), `organizer_id` → `users.id`, `created_at`, `updated_at`

**bookings**: `id`, `event_id` → `events.id` (`ON DELETE CASCADE`), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price` (`NUMERIC(10,2)`), `status` (`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

These rules are enforced in the database with `NOT NULL`, `UNIQUE`, `CHECK` and foreign key constraints, as well as in the application code.

## Authentication

Log in to get a JWT, then send it in the `Authorization` header on protected endpoints. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- A missing, malformed, expired or invalid token returns **401**.
- A valid token with the wrong role, or acting on another user's resource, returns **403**.
- For endpoints with an `:id`, the API first checks that the resource exists (**404**), then checks ownership (**403**).

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is only included for validation failures. Stack traces and database errors are never sent to the client.

## API Endpoints

Base URL: `https://eventhivenodeexpressproject.vercel.app/api/v1`

| # | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | Organizer |
| 4 | `GET` | `/events` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer who owns the event |
| 7 | `DELETE` | `/events/:id` | Organizer who owns the event |
| 8 | `POST` | `/bookings` | Any logged-in user |
| 9 | `GET` | `/bookings` | Any logged-in user |
| 10 | `PATCH` | `/bookings/:id/cancel` | The user who made the booking |

---

### 1. Sign Up

`POST /api/v1/auth/signup` · Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. Log In

`POST /api/v1/auth/login` · Public

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (the same message for both cases)

---

### 3. Create Event

`POST /api/v1/events` · Organizer only

`organizer_id` is taken from the token, and `available_seats` starts equal to `total_seats`.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `401` missing or invalid token · `403` caller is not an organizer

---

### 4. Get All Events

`GET /api/v1/events` · Public

| Query parameter | Description |
| :--- | :--- |
| `search` (optional) | Case-insensitive partial match on `title` or `description`, e.g. `/events?search=TypeScript` |

Events are returned newest first (`created_at` descending). No matches returns `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Event by ID

`GET /api/v1/events/:id` · Public

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

`PATCH /api/v1/events/:id` · Organizer who created the event

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required, and only the fields sent are changed.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat rule:** when `total_seats` changes, `available_seats` becomes `new total_seats − confirmed tickets sold`. If that would be negative, the request is rejected with `400`. Changing `price` only affects future bookings.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure, empty body, or `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

`DELETE /api/v1/events/:id` · Organizer who created the event

An event with **confirmed** bookings can't be deleted, which preserves booking history. Any cancelled bookings are removed together with the event.

**200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 8. Book Tickets

`POST /api/v1/bookings` · Any logged-in user

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The checks run in this order: event exists (`404`), not the caller's own event (`403`), event hasn't started (`400`), enough seats (`400`). Then `total_price = price × tickets_booked` is calculated, the seats are taken, and the booking is saved as `confirmed`, all in a single transaction.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure, insufficient seats, or event already passed · `401` · `403` organizer booking their own event · `404` event not found

---

### 9. Get My Bookings

`GET /api/v1/bookings` · Any logged-in user

Returns only the caller's bookings, newest first. No bookings returns `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing or invalid token

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · The user who made the booking

The checks run in this order: booking exists (`404`), belongs to the caller (`403`), not already cancelled (`409`), event hasn't started (`400`). The booking is then marked `cancelled` and its tickets go back to the event's `available_seats`, in a single transaction.

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id or event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## HTTP Status Codes

| Code | Meaning |
| :--- | :--- |
| `200` | Successful `GET`, `PATCH` or `DELETE` |
| `201` | Resource created |
| `400` | Invalid input, insufficient seats, event already passed, `total_seats` below tickets sold, or deletion blocked by confirmed bookings |
| `401` | Missing, expired or invalid token |
| `403` | Wrong role, booking your own event, or acting on another user's resource |
| `404` | Event, booking or route not found |
| `409` | Email already registered, or booking already cancelled |
| `500` | Unexpected server or database error |

## Deployment

- **API:** Vercel, using `vercel.json` to run the compiled `dist/server.js`. Deploy with `npm run deploy`.
- **Database:** PostgreSQL on Neon.
- Set `DATABASE_URL`, `JWT_SECRET` and `JWT_EXPIRES_IN` in the Vercel project's environment variables.
