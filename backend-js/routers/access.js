const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { AccessRequest, Patient, Doctor } = require('../models');
const { requireAuth } = require('./authMiddleware');

// POST /api/access/request
router.post('/request', requireAuth, [
    body('patient_id')
        .notEmpty().withMessage('patient_id is required')
        .isUUID().withMessage('patient_id must be a valid UUID'),
    validate
], async (req, res) => {
  if (req.userType !== 'doctor') {
    return res.status(403).json({ detail: "Only doctors can request access" });
  }

  const { patient_id } = req.body;

  const patient = await Patient.findByPk(patient_id);
  if (!patient) {
    return res.status(404).json({ detail: "Patient not found" });
  }

  // Check if request already exists
  const existing = await AccessRequest.findOne({ 
    where: { doctor_id: req.userId, patient_id, status: 'Requested' } 
  });
  if (existing) {
    return res.status(400).json({ detail: "Access request already pending" });
  }

  const accessRequest = await AccessRequest.create({
    doctor_id: req.userId,
    patient_id,
    status: 'Requested'
  });

  res.json(accessRequest);
});

// GET /api/access/requests
router.get('/requests', requireAuth, async (req, res) => {
  if (req.userType !== 'doctor') {
    return res.status(403).json({ detail: "Only doctors can view their requests" });
  }

  const requests = await AccessRequest.findAll({
    where: { doctor_id: req.userId, status: 'Requested' },
    include: [{ model: Patient, attributes: ['id', 'name', 'health_id'] }]
  });

  res.json(requests);
});

// POST /api/access/approve/:id
router.post('/approve/:id', requireAuth, [
    param('id').isUUID().withMessage('Access request ID must be a valid UUID'),
    validate
], async (req, res) => {
  const accessRequest = await AccessRequest.findByPk(req.params.id);
  if (!accessRequest) {
    return res.status(404).json({ detail: "Access request not found" });
  }

  accessRequest.status = 'Approved';
  accessRequest.responded_at = new Date();
  await accessRequest.save();

  res.json(accessRequest);
});

module.exports = router;
