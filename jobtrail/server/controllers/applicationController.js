import { Application } from '../models/Application.js';
import { User } from '../models/User.js';
import { validate } from '../middleware/validate.js';

// POST /api/applications
export const createApplication = async (req, res) => {
  try {
    // Validate input
    await validate(req.body);
    const { company, role, status, jobLink, notes } = req.body;
    
    // Check if user is authenticated
    if (!req.userId) {
      return res.status(401).json({ success: false, message: 'No or bad token' });
    }
    
    const application = new Application({
      user: req.userId,
      company,
      role,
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
    res.status(500).json({ success: false, message: err.message, errors: [] });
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
    }).sort([
      [sort === 'oldest' ? '-appliedDate' : 'appliedDate']
    ]);
    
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
    
    // Validate input
    await validate(req.body);
    
    const { company, role, status, jobLink, notes } = req.body;
    
    // Update fields
    application.company = company || application.company;
    application.role = role || application.role;
    application.status = status || application.status;
    application.jobLink = jobLink || application.jobLink;
    application.notes = notes || application.notes;
    application.updatedAt = new Date();
    
    await application.save();
    res.json({ success: true, data: application });
  } catch (err) {
    console.error('Update application error:', err);
    res.status(500).json({ success: false, message: err.message, errors: [] });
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
        $match: { user: mongoose.Types.ObjectId(userId) }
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
      total: await Application.countDocuments({ user: mongoose.Types.ObjectId(userId) }),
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