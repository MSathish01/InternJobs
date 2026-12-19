import request from 'supertest';
import app from '../app.js';

describe('Health Check', () => {
  it('GET /api/health returns success', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true });
  });
});