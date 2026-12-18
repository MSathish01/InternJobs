import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'No or bad token' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '');
    req.user = decoded; // { userId: ... }
    req.userId = decoded.userId;
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};