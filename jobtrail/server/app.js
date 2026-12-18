import express from 'express';
import cors from 'cors';
import { authenticate } from './middleware/authMiddleware.js';
import validate from './middleware/validate.js';

const app = express();

// Global middleware
app.use(cors());
app.use(express.json());

// Auth middleware: verify JWT and attach req.user
app.use(require('./middleware/authMiddleware.js'));

// Validation middleware: returns 400 with all errors collected
app.use(require('./middleware/validate.js'));

// Routes
// authRoutes will be mounted at /api/auth
// applicationRoutes will be mounted at /api/applications

export default app;