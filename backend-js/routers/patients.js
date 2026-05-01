const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Patient, Doctor, ClinicalEntry, TimelineEntry, AccessRequest } = require('../models');
const { requireAuth } = require('./authMiddleware');
const { Op } = require('sequelize');

// GET /api/patients
router.get('/', requireAuth, async (req, res) => {
  if (req.userType !== 'doctor') {
    return res.status(403).json({ detail: "Only doctors can access this endpoint" });
  }

  // Find patients where doctor is primary OR has approved access request
  const accessApproved = await AccessRequest.findAll({
    where: { doctor_id: req.userId, status: 'Approved' },
    attributes: ['patient_id']
  });

  const patientIds = accessApproved.map(a => a.patient_id);

  const patients = await Patient.findAll({
    where: {
      [Op.or]: [
        { doctor_id: req.userId },
        { id: { [Op.in]: patientIds } }
      ]
    }
  });

  res.json(patients);
});

// GET /api/patients/:id
router.get('/:id', requireAuth, [
    param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
    validate
], async (req, res) => {
  if (req.userType !== 'doctor') {
    return res.status(401).json({ detail: "Not authorized" });
  }

  const patientId = req.params.id;

  // Check access
  const hasAccess = await AccessRequest.findOne({ 
    where: { doctor_id: req.userId, patient_id: patientId, status: 'Approved' } 
  });
  
  const patient = await Patient.findByPk(patientId);

  if (!patient) return res.status(404).json({ detail: "Patient not found" });

  if (patient.doctor_id !== req.userId && !hasAccess) {
    return res.status(403).json({ detail: "Access not granted" });
  }

  const clinical = await ClinicalEntry.findAll({ where: { patient_id: patientId } });
  const timeline = await TimelineEntry.findAll({ where: { patient_id: patientId } });

  res.json({
    patient: patient,
    labs: clinical,
    timeline: timeline
  });
});

// POST /api/patients/:id/prescription
router.post('/:id/prescription', requireAuth, [
    param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
    body('title')
        .notEmpty().withMessage('Title is required')
        .trim()
        .isLength({ max: 500 }).withMessage('Title must be under 500 characters')
        .escape(),
    body('date')
        .notEmpty().withMessage('Date is required')
        .isISO8601().withMessage('Date must be a valid date (YYYY-MM-DD)'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 5000 }).withMessage('Description must be under 5000 characters'),
    body('facility')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Facility must be under 200 characters')
        .escape(),
    validate
], async (req, res) => {
  const { title, date, description, facility } = req.body;
  
  const entry = await TimelineEntry.create({
    patient_id: req.params.id,
    type: 'Medication',
    title,
    date,
    description,
    doctor_name: 'Dr. Priya Sharma', // Default as per doc example
    facility: facility || 'HealthGrid Clinic',
    status: 'Active'
  });

  res.json(entry);
});

// POST /api/patients/:id/report
router.post('/:id/report', requireAuth, [
    param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
    body('category')
        .notEmpty().withMessage('Category is required')
        .trim()
        .isLength({ max: 100 }).withMessage('Category must be under 100 characters'),
    body('parameter')
        .notEmpty().withMessage('Parameter is required')
        .trim()
        .isLength({ max: 200 }).withMessage('Parameter must be under 200 characters'),
    body('value')
        .notEmpty().withMessage('Value is required')
        .trim()
        .isLength({ max: 500 }).withMessage('Value must be under 500 characters'),
    body('status')
        .notEmpty().withMessage('Status is required')
        .trim()
        .isLength({ max: 50 }).withMessage('Status must be under 50 characters'),
    body('reference_range')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Reference range must be under 200 characters'),
    validate
], async (req, res) => {
  const { category, parameter, value, status, reference_range } = req.body;
  
  const entry = await ClinicalEntry.create({
    patient_id: req.params.id,
    category,
    parameter,
    value,
    status,
    reference_range
  });

  res.json(entry);
});

module.exports = router;
