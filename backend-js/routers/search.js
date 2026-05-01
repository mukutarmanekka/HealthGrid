const express = require('express');
const router = express.Router();
const { query } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Patient, AccessRequest } = require('../models');
const { requireAuth } = require('./authMiddleware');
const { Op } = require('sequelize');

// GET /api/search?q=...
router.get('/', requireAuth, [
    query('q')
        .notEmpty().withMessage('Search query is required')
        .trim()
        .isLength({ min: 2, max: 200 }).withMessage('Search query must be 2-200 characters'),
    validate
], async (req, res) => {
  const searchQuery = req.query.q;

  const patients = await Patient.findAll({
    where: {
      [Op.or]: [
        { name: { [Op.iLike]: `%${searchQuery}%` } },
        { health_id: { [Op.iLike]: `%${searchQuery}%` } }
      ]
    },
    attributes: ['id', 'name', 'health_id', 'gender', 'dob'],
    limit: 50 // Cap results
  });

  const accessRequests = await AccessRequest.findAll({
    where: { 
      doctor_id: req.userId,
      patient_id: { [Op.in]: patients.map(p => p.id) }
    }
  });

  const accessMap = {};
  accessRequests.forEach(req => {
    accessMap[req.patient_id] = req.status;
  });

  // Also mark patients where the doctor is the primary doctor as 'Approved'
  patients.forEach(p => {
    if (!accessMap[p.id] && p.doctor_id === req.userId) {
      accessMap[p.id] = 'Approved';
    }
  });

  res.json({
    patients: patients,
    accessMap: accessMap
  });
});

module.exports = router;
