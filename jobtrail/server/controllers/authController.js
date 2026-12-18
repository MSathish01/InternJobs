import bcrypt from 'bcryptjs';

import { User } from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    // Validate input
    await validate(req.body);
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
        errors: [{ field: 'email', message: 'Email already in use' }]
      });
    }
    const user = new User({ name, email, password });
    await user.save();
    const token = generateToken(user.id);
    res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
    const token = generateToken(user.id);
    res.json({ success: true, data: { user, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// GET /api/auth/me
export const me = async (req, res) => {
  try {
    // req.userId is set by the auth middleware
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: { user } });
  } catch (err) {
    console.error(err);
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};