# Arashan Technologies — Production-Ready Backend

> **Built by Anand Patel** — A security-first, enterprise-grade Node.js + Express backend boilerplate. Clone it, extend it, ship it.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.1-blue.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-green.svg)](https://mongoosejs.com/)
[![License](https://img.shields.io/badge/License-ISC-yellow.svg)](LICENSE)

---

## Why This Exists

Stop rewriting boilerplate for every new project. This backend gives you **authentication, security, logging, validation, and error handling** — all wired up and production-tested. Just add your business logic.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (ESM modules) |
| Framework | Express 5 |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT Access/Refresh + bcrypt (12 rounds) |
| Validation | Zod 4 |
| Logging | Winston + Morgan |
| Linting | ESLint 9 + Prettier |
| Git Hooks | Husky + lint-staged |
| Testing | Jest + Supertest |

---

## Project Structure

```
src/
├── app.js                      # Express app (middleware pipeline)
├── server.js                   # Entry point + graceful shutdown
│
├── config/
│   ├── db.js                   # MongoDB connection + event handlers
│   └── env.js                  # Zod environment validation (fail-fast)
│
├── constants/
│   ├── auth.js                 # JWT expiry, cookie config, salt rounds
│   └── statusCodes.js          # HTTP status code map
│
├── controllers/
│   └── user.controller.js      # Thin handlers — delegates to service
│
├── services/
│   └── user.service.js         # Business logic — auth, token rotation
│
├── repositories/
│   └── user.repository.js      # Data access — Mongoose queries only
│
├── models/
│   └── user.model.js           # Schema, pre-save hash, comparePassword
│
├── routes/
│   └── user.route.js           # Versioned routes (/api/v1/users)
│
├── middlewares/
│   ├── error.middleware.js     # Centralized error handler (all error types)
│   ├── user.middleware.js      # JWT auth (Bearer header + cookie fallback)
│   ├── role.middleware.js      # RBAC — authorise("admin", "manager")
│   └── validate.js            # Zod validation (body/query/params)
│
├── dtos/                       # Zod schemas for request validation
├── loaders/                    # App bootstrapping loaders
│
└── utils/
    ├── AppError.js             # Custom operational error class
    ├── asyncHandler.js         # Wraps async controllers (no try/catch)
    ├── logger.js               # Winston logger (dev + production)
    └── sendResponse.js         # Consistent API response format
```

---

## Request Flow

```
Client Request
    │
    ▼
  Route ──── validate(zodSchema)
    │
    ▼
  authMiddleware ──── authorise("admin")
    │
    ▼
  Controller ──── asyncHandler (auto error forwarding)
    │
    ▼
  Service ──── Business logic + AppError throws
    │
    ▼
  Repository ──── Mongoose queries
    │
    ▼
  Model ──── Schema + hooks
    │
    ▼
  sendResponse() ──── Consistent JSON format
    │
    ▼
  errorHandler ──── Catches everything (last middleware)
```

---

## Security Stack

Applied automatically in `app.js`, in the correct order:

| # | Middleware | Purpose |
|---|---|---|
| 1 | **helmet** | Secure HTTP headers (CSP, HSTS, etc.) |
| 2 | **cors** | Strict origin allowlist (env-configurable) |
| 3 | **express-rate-limit** | 100 req / 15 min per IP on `/api/v1` |
| 4 | **express.json** | Body parser with 10kb size limit |
| 5 | **cookie-parser** | Parse HttpOnly refresh token cookie |
| 6 | **express-mongo-sanitize** | Strip `$` and `.` — prevent NoSQL injection |
| 7 | **express-xss-sanitizer** | Sanitize XSS in body/query/params |
| 8 | **hpp** | Prevent HTTP parameter pollution |
| 9 | **compression** | Gzip response compression |
| 10 | **morgan → winston** | HTTP request logging (structured) |

---

## Authentication System

| Feature | Detail |
|---|---|
| **Access Token** | JWT, 15-minute expiry, returned in response body |
| **Refresh Token** | JWT, 7-day expiry, HttpOnly + Secure + SameSite cookie |
| **Token Rotation** | New refresh token on every `/refresh-token` call |
| **Theft Detection** | Reused refresh token → all tokens revoked for that user |
| **Password Hashing** | bcrypt, 12 salt rounds (pre-save hook in model) |
| **RBAC** | `authorise("admin")` — stackable, any number of roles |

### API Endpoints

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/users/register` | Public | Register + receive tokens |
| POST | `/api/v1/users/login` | Public | Login + receive tokens |
| POST | `/api/v1/users/refresh-token` | Cookie | Rotate access + refresh tokens |
| POST | `/api/v1/users/logout` | Bearer | Clear refresh token + cookie |
| POST | `/api/v1/users/create` | Bearer + Admin | Admin creates user with role |

---

## Environment Variables

Create a `.env` file in the project root:

```env
NODE_ENV=development
PORT=3000
MONGO_URI=mongodb://localhost:27017/your-database
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your-access-token-secret-min-16-chars
JWT_REFRESH_SECRET=your-refresh-token-secret-min-16-chars
```

Optional (comma-separated for multiple origins):
```env
ALLOWED_ORIGINS=http://localhost:3000,https://app.example.com
```

> All variables are **validated at startup** using Zod. The server exits immediately with clear error messages if anything is missing or invalid.

---

## Getting Started

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd arashan-backend

# 2. Install dependencies
npm install

# 3. Create .env file (see above)
cp .env.example .env

# 4. Start development server (with hot-reload)
npm run dev

# 5. Production
npm start
```

---

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with nodemon (auto-reload) |
| `npm start` | Production start |
| `npm test` | Run Jest test suite |
| `npm run lint` | Lint with ESLint |
| `npm run lint:fix` | Auto-fix lint errors |
| `npm run format` | Format with Prettier |

---

## Error Handling

The centralized error handler catches **every error type** and returns a consistent response:

| Error Source | Handled |
|---|---|
| Mongoose `CastError` | "Invalid {field}: {value}" |
| Mongoose `ValidationError` | Joined field messages |
| Mongoose duplicate key (`11000`) | "Duplicate value for field: {field}" |
| JWT `JsonWebTokenError` | "Invalid token" |
| JWT `TokenExpiredError` | "Token expired" |
| Zod `ZodError` | Joined path + message |
| Custom `AppError` | Your message + status code |
| Unknown errors | "Something went wrong" (prod) / full message (dev) |

**Stack traces are never exposed in production.**

Response format:
```json
{
  "success": false,
  "status": 400,
  "message": "Validation failed: email: Invalid email"
}
```

---

## Logging

| Environment | Output | Format |
|---|---|---|
| Development | Console only | Colorized, human-readable (`HH:mm:ss level: message`) |
| Production | Console + files | Structured JSON |

File transports (production):
- `logs/error.log` — errors only (5MB rotation, 5 files max)
- `logs/combined.log` — all logs (10MB rotation, 5 files max)

HTTP requests are logged via Morgan, piped through Winston at `http` level.

---

## Standardized Response Format

All successful responses follow this shape:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJ...",
    "user": { "id": "...", "email": "...", "role": "user" }
  },
  "status": 200
}
```

---

## Adding a New Module

1. **Model** — `models/thing.model.js` (Mongoose schema)
2. **Repository** — `repositories/thing.repository.js` (data access)
3. **Service** — `services/thing.service.js` (business logic)
4. **Controller** — `controllers/thing.controller.js` (use `asyncHandler`)
5. **Validation** — `dtos/thing.dto.js` (Zod schemas)
6. **Routes** — `routes/thing.route.js`
7. **Register** in `app.js`:

```js
import thingRoutes from "./routes/thing.route.js";
app.use("/api/v1/things", thingRoutes);
```

Example controller with `asyncHandler`:
```js
import { asyncHandler } from "../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
  const items = await thingService.getAll();
  sendResponse(res, STATUS.OK, "Things retrieved", { items });
});
```

---

## Architecture Principles

1. **Controller → Service → Repository → Model** — strict layer separation
2. **Thin controllers** — extract data, call service, send response
3. **Fat services** — all business logic lives here
4. **Repository abstraction** — swap databases without touching services
5. **Fail-fast env** — server won't start with bad config
6. **Security by default** — 10 middleware layers before your code runs
7. **Consistent errors** — one handler, one format, everywhere

---

## License

ISC

---

<div align="center">

**Built with precision by Anand Patel**

*Clone it. Extend it. Ship it.*

</div>
