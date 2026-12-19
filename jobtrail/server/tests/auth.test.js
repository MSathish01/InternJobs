import { jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import request from 'supertest';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const users = new Map();

class MockUser {
  constructor({ name, email, password }) {
    this.id = 'test-user-id';
    this.name = name;
    this.email = email.toLowerCase();
    this.password = password;
  }

  async save() {
    this.password = await bcrypt.hash(this.password, 4);
    users.set(this.email, this);
    return this;
  }

  toJSON() {
    const { password, ...user } = this;
    return user;
  }
}

MockUser.findOne = ({ email }) => {
  const user = users.get(email.toLowerCase()) || null;
  const result = Promise.resolve(user);
  return {
    select: () => result,
    then: (resolve, reject) => result.then(resolve, reject),
  };
};

MockUser.findById = async (id) =>
  [...users.values()].find((user) => user.id === id) || null;

jest.unstable_mockModule('../models/User.js', () => ({ User: MockUser }));

const { default: app } = await import('../app.js');

describe('Auth Routes', () => {
  beforeEach(() => {
    users.clear();
  });

  it('registers a user and returns a token without exposing the password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sathish Test', email: 'sathish@example.com', password: 'password123' });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('token');
    expect(response.body.data.user).toMatchObject({
      name: 'Sathish Test',
      email: 'sathish@example.com',
    });
    expect(response.body.data.user).not.toHaveProperty('password');
  });

  it('validates registration fields before creating an account', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: '123' });

    expect(response.statusCode).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password'])
    );
  });

  it('logs in with valid credentials and rejects an invalid password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sathish Test', email: 'sathish@example.com', password: 'password123' });

    const validLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sathish@example.com', password: 'password123' });
    const invalidLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sathish@example.com', password: 'wrong-password' });

    expect(validLogin.statusCode).toBe(200);
    expect(validLogin.body.data).toHaveProperty('token');
    expect(invalidLogin.statusCode).toBe(401);
    expect(invalidLogin.body.message).toBe('Invalid credentials');
  });

  it('requires a valid token to read the current user', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('No or bad token');
  });
});
