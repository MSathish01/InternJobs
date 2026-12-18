import expressRouter from 'express';
import { createApplication, getApplications, getApplication, updateApplication, deleteApplication, getStatsSummary } from '../controllers/applicationController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = expressRouter();

// Protect all routes with authentication
router.use(authenticate);

// Create application
router.post('/', createApplication);

// Get all applications (with filters)
router.get('/', getApplications);

// Get single application
router.get('/:id', getApplication);

// Update application
router.put('/:id', updateApplication);

// Delete application
router.delete('/:id', deleteApplication);

// Get stats summary
router.get('/stats/summary', getStatsSummary);

export default router;