import bcrypt from 'bcryptjs';

import { User } from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email
});

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const errors = [];

    if (name.length < 2 || name.length > 50) {
      errors.push({ field: 'name', message: 'Name must be between 2 and 50 characters' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      errors.push({ field: 'email', message: 'Please enter a valid email' });
    }
    if (password.length < 6) {
      errors.push({ field: 'password', message: 'Password must be at least 6 characters' });
    }
    if (errors.length) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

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
    res.status(201).json({ success: true, data: { user: publicUser(user), token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
        errors: []
      });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
    const token = generateToken(user.id);
    res.json({ success: true, data: { user: publicUser(user), token } });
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
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch (err) {
    console.error(err);
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};