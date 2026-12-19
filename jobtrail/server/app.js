import express from 'express';
import cors from 'cors';
import errorHandler from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ success: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Not Found', errors: [] });
});

export default app;
