import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const applications = new Map();

class MockApplication {
  constructor(values) {
    Object.assign(this, values);
    this._id = 'test-application-id';
  }

  async save() {
    applications.set(this._id, this);
    return this;
  }

  async deleteOne() {
    applications.delete(this._id);
  }

  static find(query) {
    const matches = [...applications.values()].filter((application) =>
      Object.entries(query).every(([field, value]) => application[field] === value)
    );
    return {
      sort: async (sort) => {
        const [field, direction] = Object.entries(sort)[0];
        return matches.sort((a, b) => direction * (new Date(a[field]) - new Date(b[field])));
      }
    };
  }

  static async findById(id) {
    return applications.get(id) || null;
  }

  static async aggregate() {
    return [];
  }

  static async countDocuments() {
    return applications.size;
  }
}

jest.unstable_mockModule('../models/Application.js', () => ({
  Application: MockApplication
}));

const { default: app } = await import('../app.js');
const token = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);

describe('Application Routes', () => {
  beforeEach(() => {
    applications.clear();
  });

  it('requires authentication before accepting applications', async () => {
    const response = await request(app)
      .post('/api/applications')
      .send({ company: 'Acme', role: 'Intern' });

    expect(response.statusCode).toBe(401);
  });

  it('rejects invalid application data', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ company: '', role: 'Intern', jobLink: 'javascript:alert(1)' });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(response.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['company', 'jobLink'])
    );
  });

  it('creates a validated application for the authenticated user', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: '  Acme Studio  ',
        role: '  Product intern  ',
        status: 'Applied',
        jobLink: 'https://example.com/jobs/123',
        notes: 'Follow up next week'
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.data).toMatchObject({
      user: '507f1f77bcf86cd799439011',
      company: 'Acme Studio',
      role: 'Product intern',
      status: 'Applied'
    });
  });

  it('lists, updates, and deletes the authenticated user’s application', async () => {
    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'Acme', role: 'Engineer intern' });
    const applicationId = created.body.data._id;

    const list = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${token}`);
    const updated = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Interview', notes: 'Prepare portfolio' });
    const deleted = await request(app)
      .delete(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(list.statusCode).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data).toMatchObject({ status: 'Interview', notes: 'Prepare portfolio' });
    expect(deleted.statusCode).toBe(200);
    expect(applications.size).toBe(0);
  });

  it('returns the authenticated user’s application summary', async () => {
    const response = await request(app)
      .get('/api/applications/stats/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data).toMatchObject({
      total: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0
    });
  });
});
