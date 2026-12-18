# Code-Zero Master Prompt

## Project: JobTrail (Internship Job Platform)

### Project Overview
JobTrail is a full-stack web application for managing internship job postings and applications. It consists of a Node.js/Express backend with MongoDB.

### Tech Stack
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (via Mongoose)
- **Authentication**: JWT-based auth
- **Testing**: Jest

### Repository Structure
```
jobtrail/
├── server/
│   ├── app.js                 # Express app setup
│   ├── server.js              # Entry point
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── controllers/
│   │   ├── authController.js  # Authentication logic
│   │   └── applicationController.js  # Job application logic
│   ├── middleware/
│   │   ├── authMiddleware.js  # JWT verification
│   │   ├── errorHandler.js    # Global error handling
│   │   └── validate.js        # Request validation
│   ├── models/
│   │   ├── User.js            # User schema
│   │   └── Application.js     # Job application schema
│   ├── routes/
│   │   ├── authRoutes.js      # /api/auth/*
│   │   ├── applicationRoutes.js # /api/applications/*
│   │   └── healthRoutes.js    # /health
│   ├── utils/
│   │   └── generateToken.js   # JWT token generation
│   └── tests/
│       ├── auth.test.js
│       └── health.test.js
```

### Key API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |
| GET | /api/auth/me | Get current user |
| POST | /api/applications | Create job application |
| GET | /api/applications | List user's applications |
| GET | /api/applications/:id | Get single application |
| PUT | /api/applications/:id | Update application |
| DELETE | /api/applications/:id | Delete application |
| GET | /health | Health check |

### Data Models
**User**
- name (String, required)
- email (String, required, unique)
- password (String, required, hashed)
- role (String: 'student' | 'employer', default: 'student')

**Application**
- user (ObjectId, ref: User, required)
- company (String, required)
- position (String, required)
- status (String: 'applied' | 'interview' | 'offer' | 'rejected', default: 'applied')
- appliedDate (Date, default: now)
- notes (String)

### Development Workflow
1. **Start server**: `cd jobtrail/server && npm run dev` (uses nodemon)
2. **Run tests**: `cd jobtrail/server && npm test`
3. **Environment**: Copy `.env.example` to `.env` and configure MongoDB URI and JWT secret

### Agent Guidelines
- **Read before write**: Always read files before editing
- **Small changes**: Make minimal, focused edits
- **Test after changes**: Run existing tests to verify nothing broke
- **Follow existing patterns**: Match code style, error handling, and architecture
- **Security**: Never commit secrets; validate all inputs; use auth middleware
- **Git**: Work on feature branches; commit with clear messages

### Common Tasks
- **Add new endpoint**: Create route → controller → validate → test
- **Modify model**: Update schema → run migrations if needed → update controllers
- **Fix bug**: Reproduce with test → fix → verify test passes
- **Refactor**: Keep changes small; run tests after each step

### Testing Strategy
- Unit tests for controllers and utils
- Integration tests for API endpoints
- Use supertest for HTTP testing
- Mock database in unit tests

### Known Issues / TODOs
- [ ] Add pagination to application listing
- [ ] Add search/filter for applications
- [ ] Implement employer dashboard
- [ ] Add email notifications
- [ ] Rate limiting on auth endpoints

---
*This file serves as the master context for Code-Zero when working on the JobTrail project.*