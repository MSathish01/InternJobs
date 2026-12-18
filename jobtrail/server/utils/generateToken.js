import jwt from 'jsonwebtoken';

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || '', { expiresIn: JWT_EXPIRES_IN });
};
