import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { catchAsync } from '../utils/catchAsync.js';

const signToken = (userId, role) =>
  jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

export const signup = catchAsync(async (req, res) => {
  const { email, password, name, role } = req.body;
  if (!email || !password || !name) {
    const err = new Error('Email, password and name are required');
    err.statusCode = 400;
    throw err;
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    const err = new Error('User with this email already exists');
    err.statusCode = 400;
    throw err;
  }
  const allowedRoles = ['student', 'instructor', 'admin'];
  const userRole = role && allowedRoles.includes(role) ? role : 'student';
  const user = await User.create({
    email: email.toLowerCase(),
    password,
    name: name.trim(),
    role: userRole,
  });
  const token = signToken(user._id, user.role);
  const safeUser = await User.findById(user._id).select('-password');
  res.status(201).json({
    success: true,
    token,
    user: safeUser,
  });
});

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    const err = new Error('Email and password are required');
    err.statusCode = 400;
    throw err;
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }
  const token = signToken(user._id, user.role);
  const safeUser = await User.findById(user._id).select('-password');
  res.json({
    success: true,
    token,
    user: safeUser,
  });
});

export const getMe = catchAsync(async (req, res) => {
  res.json({ success: true, user: req.user });
});
