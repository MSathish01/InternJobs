# JobTrail

JobTrail is a MERN application for keeping an internship search organized. Candidates can track applications and see each opportunity's status in one dashboard.

## Features

- Register and sign in with JWT authentication
- Create, view, edit, and delete application records
- Track company, role, status, job link, and notes
- Search applications by company or role and filter by status
- Dashboard summary for applications, interviews, and offers
- Responsive layout for desktop and mobile

## Screenshots

Dashboard preview with illustrative sample data:

![JobTrail dashboard preview](./jobtrail/client/public/jobtrail-dashboard.png)

## Live demo

[Open JobTrail](https://jobstrail.vercel.app/)

## Tech stack

- **Frontend:** React, Vite, JavaScript
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT and bcryptjs
- **Testing:** Jest and Supertest for the API; Vite production build and a browser smoke test with a mocked API for the client

## Architecture

```mermaid
flowchart LR
  Browser[React client] -->|JSON + Bearer token| API[Express API]
  API --> Routes[Routes and auth middleware]
  Routes --> Controllers
  Controllers --> Models[Mongoose models]
  Models --> MongoDB[(MongoDB)]
```

The React app is in `jobtrail/client`; the REST API is in `jobtrail/server`. The client calls the API with JSON requests and a Bearer token. Express routes authenticate protected requests, controllers validate input, and Mongoose persists users and applications.

## Setup and install

Prerequisites: Node.js 22.12 or newer, npm, and an available MongoDB instance (local or MongoDB Atlas).

```powershell
git clone https://github.com/MSathish01/InternJobs.git
Set-Location InternJobs\jobtrail

# Install the API dependencies and configure its environment
Set-Location server
npm ci
Copy-Item .env.example .env
```

Edit `.env` and set `MONGO_URI` to your MongoDB connection string and `JWT_SECRET` to a private, sufficiently long random value. `CLIENT_URL` defaults to `http://localhost:5173`; change it to the deployed client origin for production. Do not commit `.env`.

In a second PowerShell terminal:

```powershell
Set-Location InternJobs\jobtrail\client
npm ci
Copy-Item .env.example .env
```

The client `.env` defaults to `VITE_API_URL=http://localhost:5000/api`. Change it to the deployed API base URL when hosting the frontend.

## Run and test

From the repository root, run the API test suite and build the client:

```powershell
npm test
npm run build
```

Start the API from `InternJobs\jobtrail\server`:

```powershell
npm run dev
```

Start the frontend from `InternJobs\jobtrail\client` in another terminal:

```powershell
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The API listens on port `5000` by default, and `GET http://localhost:5000/api/health` returns `{"success":true}`. The API tests use isolated model mocks and do not require a live MongoDB instance; running the application itself does require MongoDB.

## Deployment

The [Render Blueprint](./render.yaml) configures the API service, health check, and required environment variables. Create a MongoDB Atlas database, then deploy the Blueprint from the repository root and provide its `MONGO_URI` and `CLIENT_URL` values when prompted. Render generates `JWT_SECRET`.

Deploy the Vite client to Vercel with `jobtrail/client` as its root directory. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api`. After Vercel assigns the production domain, set Render's `CLIENT_URL` to that exact origin and redeploy the API. Preview deployments may need their own allowed origin if you want browser testing on previews.

## AI development experience

Code0 was used only as a development assistant. I reviewed and verified the resulting work:

- **Frontend authentication and dashboard:** Code0 helped build the sign-in/sign-up flow, application dashboard, search, and status filters. I checked the desktop and mobile layouts and exercised the UI with a mocked API; the main dashboard flows rendered and responded as expected.
- **Backend authentication and application API:** Code0 helped implement authentication, application CRUD, and request validation. I checked the API behavior with Jest and Supertest; the authentication and application tests passed.
- **Testability and automated tests:** Code0 helped separate API app setup from server startup and configure the ES module test workflow. I ran `npm test`; all 10 tests passed.
- **Deployment configuration:** Code0 helped configure the Render service and frontend/API settings. I checked the live health endpoint and confirmed the API allows the production Vercel origin; both checks succeeded.
- **Setup and project documentation:** Code0 helped document installation, local run steps, deployment, and limitations. I checked the documented environment examples and ignore rules, and ran `npm test` and `npm run build`; both commands passed.

## Known limitations

- Application listing does not yet support pagination.
- Authentication rate limiting, email verification, and password reset are not implemented.
- API tests use isolated model mocks; database integration and browser end-to-end tests against a live MongoDB deployment are not included.
