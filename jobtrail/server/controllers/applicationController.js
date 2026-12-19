import mongoose from 'mongoose';
import { Application } from '../models/Application.js';

const applicationStatuses = ['Applied', 'Interview', 'Offer', 'Rejected'];
const applicationFields = ['company', 'role', 'status', 'jobLink', 'notes'];

const validateApplication = (body, partial = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return [{ field: 'body', message: 'Request body must be an object' }];
  }

  const errors = [];
  const unexpectedFields = Object.keys(body).filter((field) => !applicationFields.includes(field));
  unexpectedFields.forEach((field) => {
    errors.push({ field, message: 'This field cannot be changed' });
  });

  if (partial && Object.keys(body).length === 0) {
    errors.push({ field: 'body', message: 'Provide at least one field to update' });
  }

  for (const field of ['company', 'role']) {
    const value = body[field];
    if (partial && value === undefined) continue;
    if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > 100) {
      errors.push({ field, message: `${field} is required and must be at most 100 characters` });
    }
  }

  if (body.status !== undefined && !applicationStatuses.includes(body.status)) {
    errors.push({ field: 'status', message: 'Status must be Applied, Interview, Offer, or Rejected' });
  }
  if (body.jobLink !== undefined && body.jobLink !== '') {
    try {
      const link = new URL(body.jobLink);
      if (!['http:', 'https:'].includes(link.protocol)) throw new Error('Unsupported protocol');
    } catch {
      errors.push({ field: 'jobLink', message: 'Job link must be a valid HTTP or HTTPS URL' });
    }
  }
  if (body.notes !== undefined && typeof body.notes !== 'string') {
    errors.push({ field: 'notes', message: 'Notes must be text' });
  }
  return errors;
};

// POST /api/applications
export const createApplication = async (req, res) => {
  try {
    const errors = validateApplication(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    const { company, role, status, jobLink, notes } = req.body;
    
    // Check if user is authenticated
    if (!req.userId) {
      return res.status(401).json({ success: false, message: 'No or bad token' });
    }
    
    const application = new Application({
      user: req.userId,
      company: company.trim(),
      role: role.trim(),
      status: status || 'Applied',
      jobLink,
      notes,
      appliedDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    await application.save();
    res.status(201).json({ success: true, data: application });
  } catch (err) {
    console.error('Create application error:', err);
    const statusCode = err.name === 'ValidationError' ? 400 : 500;
    res.status(statusCode).json({ success: false, message: err.message, errors: [] });
  }
};

// GET /api/applications
export const getApplications = async (req, res) => {
  try {
    const { status, search, sort = 'newest' } = req.query;
    
    // Build query object
    const query = {};
    if (status) query.status = status;
    if (search) query.company = { $regex: search, $options: 'i' };
    
    // Get user ID from authenticated user
    const userId = req.userId;
    
    // If filtering by status or search, get applications for current user
    const applications = await Application.find({
      ...query,
      user: userId
    }).sort({ appliedDate: sort === 'oldest' ? 1 : -1 });
    
    res.json({ success: true, data: applications });
  } catch (err) {
    console.error('Get applications error:', err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// GET /api/applications/:id
export const getApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    // Check ownership
    if (application.user.toString() !== req.userId) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    res.json({ success: true, data: application });
  } catch (err) {
    // Handle invalid ObjectId
    if (err.name === 'CastError') {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    console.error('Get application error:', err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// PUT /api/applications/:id
export const updateApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    // Check ownership
    if (application.user.toString() !== req.userId) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    const errors = validateApplication(req.body, true);
    if (errors.length) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    
    const { company, role, status, jobLink, notes } = req.body;
    
    // Update fields
    if (company !== undefined) application.company = company.trim();
    if (role !== undefined) application.role = role.trim();
    if (status !== undefined) application.status = status;
    if (jobLink !== undefined) application.jobLink = jobLink;
    if (notes !== undefined) application.notes = notes;
    application.updatedAt = new Date();
    
    await application.save();
    res.json({ success: true, data: application });
  } catch (err) {
    console.error('Update application error:', err);
    const statusCode = err.name === 'ValidationError' ? 400 : 500;
    res.status(statusCode).json({ success: false, message: err.message, errors: [] });
  }
};

// DELETE /api/applications/:id
export const deleteApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    // Check ownership
    if (application.user.toString() !== req.userId) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    
    await application.deleteOne();
    res.json({ success: true, message: 'Application deleted' });
  } catch (err) {
    console.error('Delete application error:', err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};

// GET /api/applications/stats/summary
export const getStatsSummary = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'No or bad token' });
    }
    
    const stats = await Application.aggregate([
      {
        $match: { user: new mongoose.Types.ObjectId(userId) }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          status: '$_id',
          count: 1
        }
      }
    ]);
    
    // Create summary object with all statuses
    const summary = {
      total: await Application.countDocuments({ user: new mongoose.Types.ObjectId(userId) }),
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0
    };
    
    stats.forEach(stat => {
      summary[stat.status] = stat.count;
    });
    
    res.json({ success: true, data: summary });
  } catch (err) {
    console.error('Get stats summary error:', err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
  }
};