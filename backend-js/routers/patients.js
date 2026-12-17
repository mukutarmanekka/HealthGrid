const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { Patient, Doctor, ClinicalEntry, TimelineEntry, AccessRequest } = require('../models');
const { requireAuth } = require('./authMiddleware');
const { canAccessPatient } = require('./patientAccess');
const { Op } = require('sequelize');
const { appendAccessAuditEvent } = require('../services/accessAuditService');

router.get('/', requireAuth, async (req, res) => {
  if (req.userType !== 'doctor') return res.status(403).json({ detail: 'Only doctors can access this endpoint' });
  try {
    const approved = await AccessRequest.findAll({
      where: { doctor_id: req.userId, status: 'Approved' },
      attributes: ['patient_id']
    });
    const patientIds = approved.map(entry => entry.patient_id);
    const patients = await Patient.findAll({
      where: {
        [Op.or]: [
          { doctor_id: req.userId },
          { id: { [Op.in]: patientIds } }
        ]
      },
      attributes: { exclude: ['password_hash'] }
    });
    return res.json(patients);
  } catch (error) {
    console.error('GET /patients failed');
    return res.status(500).json({ detail: 'Unable to retrieve patients' });
  }
});

router.get('/:id', requireAuth, [
  param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
  validate
], async (req, res) => {
  if (req.userType !== 'doctor') return res.status(403).json({ detail: 'Only doctors can access patient profiles' });
  try {
    if (!await canAccessPatient(req, req.params.id)) return res.status(403).json({ detail: 'Access not granted' });
    const patient = await Patient.findByPk(req.params.id, { attributes: { exclude: ['password_hash'] } });
    if (!patient) return res.status(404).json({ detail: 'Patient not found' });

    const clinical = await ClinicalEntry.findAll({ where: { patient_id: req.params.id } });
    const timeline = await TimelineEntry.findAll({ where: { patient_id: req.params.id } });
    await appendAccessAuditEvent({ event_type: 'PATIENT_PROFILE_READ', actor_id: req.userId, actor_type: req.userType, patient_id: req.params.id, resource_type: 'patient_profile', outcome: 'success' });
    return res.json({ patient, labs: clinical, timeline });
  } catch (error) {
    console.error('GET /patients/:id failed');
    return res.status(500).json({ detail: 'Unable to retrieve patient profile' });
  }
});

router.post('/:id/prescription', requireAuth, [
  param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
  body('title').notEmpty().trim().isLength({ max: 500 }).withMessage('Title must be under 500 characters').escape(),
  body('date').notEmpty().isISO8601().withMessage('Date must be a valid date'),
  body('description').optional().trim().isLength({ max: 5000 }).withMessage('Description must be under 5000 characters'),
  body('facility').optional().trim().isLength({ max: 200 }).withMessage('Facility must be under 200 characters').escape(),
  validate
], async (req, res) => {
  try {
    if (!await canAccessPatient(req, req.params.id)) return res.status(403).json({ detail: 'Access not granted' });
    const { title, date, description, facility } = req.body;
    const entry = await TimelineEntry.create({
      patient_id: req.params.id,
      type: 'Medication',
      title,
      date,
      description,
      doctor_name: req.userType === 'doctor' ? 'Treating doctor' : '',
      facility: facility || '',
      status: 'Active'
    });
    return res.status(201).json(entry);
  } catch (error) {
    console.error('POST /patients/:id/prescription failed');
    return res.status(500).json({ detail: 'Unable to create prescription record' });
  }
});

router.post('/:id/report', requireAuth, [
  param('id').isUUID().withMessage('Patient ID must be a valid UUID'),
  body('category').notEmpty().trim().isLength({ max: 100 }).withMessage('Category must be under 100 characters'),
  body('parameter').notEmpty().trim().isLength({ max: 200 }).withMessage('Parameter must be under 200 characters'),
  body('value').notEmpty().trim().isLength({ max: 500 }).withMessage('Value must be under 500 characters'),
  body('status').notEmpty().trim().isLength({ max: 50 }).withMessage('Status must be under 50 characters'),
  body('reference_range').optional().trim().isLength({ max: 200 }).withMessage('Reference range must be under 200 characters'),
  validate
], async (req, res) => {
  try {
    if (req.userType !== 'doctor' || !await canAccessPatient(req, req.params.id)) {
      return res.status(403).json({ detail: 'Access not granted' });
    }
    const { category, parameter, value, status, reference_range } = req.body;
    const entry = await ClinicalEntry.create({
      patient_id: req.params.id, category, parameter, value, status, reference_range
    });
    return res.status(201).json(entry);
  } catch (error) {
    console.error('POST /patients/:id/report failed');
    return res.status(500).json({ detail: 'Unable to create clinical entry' });
  }
});

module.exports = router;
