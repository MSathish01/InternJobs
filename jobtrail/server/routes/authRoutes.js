import expressRouter from 'express';
import { register } from '../controllers/authController.js';
import { login } from '../controllers/authController.js';
import { me } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = expressRouter();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, me);

export default router;