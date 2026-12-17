const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Doctor, Patient } = require('../models');
const { hasValidJwtSecret } = require('./authMiddleware');
const { createSession, rotateRefreshToken, revokeRefreshToken } = require('../services/authSessionService');
const crypto = require('crypto');

function generateShortId() {
  return crypto.randomBytes(4).toString('hex').slice(0, 5).toUpperCase();
}

router.post('/login', [
  body('identifier').if(body('email').not().exists()).notEmpty().withMessage('Identifier (Aadhaar/Email) is required').trim().isLength({ min: 3, max: 100 }),
  body('email').if(body('identifier').not().exists()).notEmpty().withMessage('Email is required').trim(),
  body('password').notEmpty().withMessage('Password is required').isLength({ min: 8, max: 128 }),
  validate
], async (req, res) => {
  try {
    if (!hasValidJwtSecret()) return res.status(503).json({ detail: 'Authentication is not configured' });
    const identifier = req.body.identifier || req.body.email;
    const password = req.body.password;
    let user = await Patient.findOne({ where: { health_id: identifier } });
    let type = 'patient';
    if (!user) {
      user = await Doctor.findOne({ where: { email: identifier } });
      type = 'doctor';
    }
    if (!user || !user.password_hash || !await bcrypt.compare(password, user.password_hash)) {
      return res.status(401).json({ detail: 'Invalid credentials' });
    }
    const tokens = await createSession({ id: user.id, type });
    return res.json({ ...tokens, user_type: type, user: { id: user.id, name: user.name, identifier } });
  } catch (error) {
    console.error('Login failed');
    return res.status(500).json({ detail: 'Internal Server Error' });
  }
});

router.post('/signup', [
  body('identifier').notEmpty().withMessage('Identifier is required').trim().isLength({ min: 3, max: 100 }),
  body('password').notEmpty().withMessage('Password is required').isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters'),
  body('name').optional().trim().isLength({ max: 200 }).withMessage('Name must be under 200 characters').escape(),
  body('type').optional().isIn(['patient', 'doctor', 'aadhaar', 'email']).withMessage('Invalid account type'),
  body('dob').optional().isISO8601().withMessage('DOB must be a valid date'),
  body('gender').optional().trim().isLength({ max: 20 }),
  body('blood_group').optional().trim().isLength({ max: 10 }),
  validate
], async (req, res) => {
  try {
    if (!hasValidJwtSecret()) return res.status(503).json({ detail: 'Authentication is not configured' });
    if (req.body.type === 'doctor') {
      return res.status(403).json({ detail: 'Doctor accounts must be provisioned by an administrator' });
    }
    const identifier = req.body.identifier;
    const password_hash = await bcrypt.hash(req.body.password, 12);
    const newUser = await Patient.create({
      health_id: identifier,
      patient_code: generateShortId(),
      name: req.body.name || 'Unknown',
      password_hash,
      dob: req.body.dob || new Date().toISOString().split('T')[0],
      gender: req.body.gender || 'Unknown',
      blood_group: req.body.blood_group || 'Unknown',
      doctor_id: null
    });
    const tokens = await createSession({ id: newUser.id, type: 'patient' });
    return res.status(201).json({ ...tokens, user_type: 'patient', user: { id: newUser.id, name: newUser.name, identifier } });
  } catch (error) {
    console.error('Signup failed');
    return res.status(400).json({ detail: 'Signup failed. Identifier might already exist.' });
  }
});

router.post('/refresh', [
  body('refresh_token').isString().isLength({ min: 32, max: 200 }),
  validate
], async (req, res) => {
  try {
    if (!hasValidJwtSecret()) return res.status(503).json({ detail: 'Authentication is not configured' });
    const tokens = await rotateRefreshToken(req.body.refresh_token);
    if (!tokens) return res.status(401).json({ detail: 'Invalid or expired refresh token' });
    return res.json(tokens);
  } catch (error) {
    console.error('Token refresh failed');
    return res.status(500).json({ detail: 'Internal Server Error' });
  }
});

router.post('/logout', [
  body('refresh_token').isString().isLength({ min: 32, max: 200 }),
  validate
], async (req, res) => {
  try {
    await revokeRefreshToken(req.body.refresh_token);
    return res.json({ status: 'logged_out' });
  } catch (error) {
    console.error('Logout failed');
    return res.status(500).json({ detail: 'Internal Server Error' });
  }
});

module.exports = router;
