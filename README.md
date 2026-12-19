# JobTrail

JobTrail is a Node.js API for tracking internship applications. Users can register, sign in, and manage their applications and application statuses.

## Features

- Account registration and JWT-based login
- Protected current-user endpoint
- Create, list, filter, inspect, update, and delete application records
- Application fields for company, role, status, job link, notes, and applied date
- JSON health endpoint at `/api/health`

## Tech stack

- Node.js (ES modules)
- Express
- MongoDB with Mongoose
- JWT authentication and bcryptjs password hashing
- Jest and Supertest

## Architecture

```mermaid
flowchart LR
  Client --> Routes[Express routes]
  Routes --> Middleware[Authentication and error middleware]
  Routes --> Controllers
  Controllers --> Models[Mongoose models]
  Models --> MongoDB[(MongoDB)]
```

The backend lives in `jobtrail/server`. `app.js` configures the Express API without starting external services; `server.js` starts the database connection and HTTP listener when run as a program. Route handlers call controllers, which use Mongoose models for persistence.

## Setup and install

Prerequisites: Node.js 18 or newer, npm, and a MongoDB instance (local or MongoDB Atlas).

In PowerShell, clone the public repository, install dependencies, and create your local environment file:

```powershell
git clone https://github.com/MSathish01/InternJobs.git
Set-Location InternJobs\jobtrail\server
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `MONGO_URI` to your MongoDB connection string and `JWT_SECRET` to a private, sufficiently long random value. `.env` is local-only; do not commit it.

## Run

From `InternJobs\jobtrail\server`:

```powershell
npm test
npm run dev
```

The API listens on port `5000` by default. Set `PORT` in `.env` to override it. The health endpoint can be used as a quick demo:

```text
GET http://localhost:5000/api/health
→ {"success":true}
```

Example authentication endpoints are `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me` (Bearer token required). Application endpoints are under `/api/applications` and require a Bearer token.

## AI development experience

This repository includes [`code0_master_prompt.md`](./code0_master_prompt.md), a project context prompt intended for Code0. It records the project outline and suggested workflows, but it does not contain a Code0 session history or verifiable task outcomes. No specific Code0 task claims are made here rather than presenting unverified work as fact.

## Known limitations

- This checkout contains the API backend only; no frontend or UI screenshots are included.
- Application listing supports status, company search, and sort query parameters, but does not yet support pagination.
- MongoDB is required for registration, login, and application persistence; the automated tests use an isolated in-memory model mock and do not test MongoDB connectivity.
- Authentication rate limiting and email verification are not implemented.
