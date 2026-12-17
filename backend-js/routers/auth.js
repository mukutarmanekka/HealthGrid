const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Doctor, Patient } = require('../models');
const { hasValidJwtSecret } = require('./authMiddleware');
const crypto = require('crypto');

function generateShortId() {
  return crypto.randomBytes(4).toString('hex').slice(0, 5).toUpperCase();
}

function issueToken(user, type) {
  return jwt.sign({ sub: user.id, type }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '24h'
  });
}

router.post('/login', [
  body('identifier')
    .if(body('email').not().exists())
    .notEmpty().withMessage('Identifier (Aadhaar/Email) is required')
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage('Identifier must be 3-100 characters'),
  body('email')
    .if(body('identifier').not().exists())
    .notEmpty().withMessage('Email is required')
    .trim(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters'),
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

    return res.json({
      access_token: issueToken(user, type),
      token_type: 'bearer',
      user_type: type,
      user: { id: user.id, name: user.name, identifier }
    });
  } catch (error) {
    console.error('Login failed');
    return res.status(500).json({ detail: 'Internal Server Error' });
  }
});

router.post('/signup', [
  body('identifier').notEmpty().withMessage('Identifier is required').trim().isLength({ min: 3, max: 100 }),
  body('password').notEmpty().withMessage('Password is required').isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters'),
  body('name').optional().trim().isLength({ max: 200 }).withMessage('Name must be under 200 characters').escape(),
  body('type').optional().isIn(['patient', 'doctor']).withMessage('Type must be patient or doctor'),
  body('dob').optional().isISO8601().withMessage('DOB must be a valid date'),
  body('gender').optional().trim().isLength({ max: 20 }),
  body('blood_group').optional().trim().isLength({ max: 10 }),
  validate
], async (req, res) => {
  try {
    if (!hasValidJwtSecret()) return res.status(503).json({ detail: 'Authentication is not configured' });
    const type = req.body.type || 'patient';
    if (type === 'doctor') {
      return res.status(403).json({ detail: 'Doctor accounts must be provisioned by an administrator' });
    }

    const identifier = req.body.identifier;
    const password = req.body.password;
    const name = req.body.name || 'Unknown';
    const password_hash = await bcrypt.hash(password, 12);

    const newUser = await Patient.create({
      health_id: identifier,
      patient_code: generateShortId(),
      name,
      password_hash,
      dob: req.body.dob || new Date().toISOString().split('T')[0],
      gender: req.body.gender || 'Unknown',
      blood_group: req.body.blood_group || 'Unknown',
      // Patient signup cannot assign an arbitrary doctor.
      doctor_id: null
    });

    return res.status(201).json({
      access_token: issueToken(newUser, type),
      user_type: type,
      user: { id: newUser.id, name: newUser.name, identifier }
    });
  } catch (error) {
    console.error('Signup failed');
    return res.status(400).json({ detail: 'Signup failed. Identifier might already exist.' });
  }
});

module.exports = router;
