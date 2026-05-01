const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Doctor, Patient } = require('../models');

function generateShortId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 5; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

// POST /api/auth/login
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
    .isLength({ min: 4, max: 128 }).withMessage('Password must be 4-128 characters'),
  validate
], async (req, res) => {
  try {
    const identifier = req.body.identifier || req.body.email;
    const password = req.body.password;
    
    if (!identifier || !password) {
      return res.status(400).json({ detail: "Identifier and password required" });
    }

    let user = null;
    let type = 'patient';
    
    // Check Patient table
    user = await Patient.findOne({ where: { health_id: identifier } });
    if (!user) {
      // Check Doctor table 
      user = await Doctor.findOne({ where: { email: identifier } });
      if (user) type = 'doctor';
    }
    
    if (!user || !user.password_hash) {
        return res.status(401).json({ detail: "Invalid credentials" });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ detail: "Invalid credentials" });
    }

    const token = jwt.sign(
      { sub: user.id, type: type },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({ 
      access_token: token, 
      token_type: "bearer", 
      user_type: type,
      user: {
        id: user.id,
        name: user.name,
        identifier: identifier
      }
    });
  } catch (e) {
    console.error("Login Error:", e);
    return res.status(500).json({ detail: "Internal Server Error" });
  }
});

// POST /api/auth/signup
router.post('/signup', [
  body('identifier')
    .notEmpty().withMessage('Identifier (Aadhaar/Email) is required')
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage('Identifier must be 3-100 characters'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6, max: 128 }).withMessage('Password must be 6-128 characters'),
  body('name')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Name must be under 200 characters')
    .escape(),
  body('type')
    .optional()
    .isIn(['patient', 'doctor']).withMessage('Type must be "patient" or "doctor"'),
  body('dob')
    .optional()
    .isISO8601().withMessage('DOB must be a valid date (YYYY-MM-DD)'),
  body('gender')
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage('Gender must be under 20 characters'),
  body('blood_group')
    .optional()
    .trim()
    .isLength({ max: 10 }).withMessage('Blood group must be under 10 characters'),
  validate
], async (req, res) => {
  try {
    const type = req.body.type || 'patient';
    const identifier = req.body.identifier;
    const password = req.body.password;
    const name = req.body.name || "Unknown";

    if (!identifier || !password) {
      return res.status(400).json({ detail: "Identifier and password required" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    let newUser;
    
    if (type === 'doctor') {
      newUser = await Doctor.create({
        email: identifier,
        name: name,
        password_hash: password_hash
      });
    } else {
      newUser = await Patient.create({
        health_id: identifier,
        patient_code: generateShortId(),
        name: name,
        password_hash: password_hash,
        dob: req.body.dob || new Date().toISOString().split('T')[0],
        gender: req.body.gender || "Unknown",
        blood_group: req.body.blood_group || "Unknown",
        doctor_id: req.body.doctor_id || null
      });
    }

    const token = jwt.sign(
      { sub: newUser.id, type: type }, 
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({ 
      access_token: token, 
      user_type: type,
      user: {
        id: newUser.id,
        name: newUser.name,
        identifier: identifier
      }
    });
  } catch (e) {
      console.error("Signup Error:", e);
      return res.status(500).json({ detail: "Signup failed. Identifier might already exist." });
  }
});

module.exports = router;
