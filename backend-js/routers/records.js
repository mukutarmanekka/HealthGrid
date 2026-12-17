const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { TimelineEntry, Patient, AccessRequest } = require('../models');
const { canAccessPatient } = require('./patientAccess');
const { requireAuth } = require('./authMiddleware');
const { appendAccessAuditEvent } = require('../services/accessAuditService');

// GET /api/records — a doctor can see only assigned or consented patients.
router.get('/', requireAuth, async (req, res) => {
  try {
    const options = { order: [['date', 'DESC'], ['created_at', 'DESC']] };

    if (req.userType === 'patient') {
      options.where = { patient_id: req.userId };
    } else if (req.userType === 'doctor' && req.query.patient_id) {
      if (!await canAccessPatient(req, req.query.patient_id)) {
        return res.status(403).json({ detail: 'Access not granted' });
      }
      options.where = { patient_id: req.query.patient_id };
    } else if (req.userType === 'doctor') {
      const grants = await AccessRequest.findAll({
        where: { doctor_id: req.userId, status: 'Approved' },
        attributes: ['patient_id']
      });
      const primary = await Patient.findAll({
        where: { doctor_id: req.userId },
        attributes: ['id']
      });
      options.where = {
        patient_id: [...new Set([...grants.map(grant => grant.patient_id), ...primary.map(patient => patient.id)])]
      };
    } else {
      return res.status(403).json({ detail: 'Not authorized' });
    }

    if (req.query.limit) {
      const limit = parseInt(req.query.limit, 10);
      options.limit = Number.isInteger(limit) && limit > 0 && limit <= 200 ? limit : 50;
    }

    const records = await TimelineEntry.findAll(options);
    const auditedPatients = req.userType === 'patient' ? [req.userId] : (options.where.patient_id ? [options.where.patient_id] : options.where.patient_id);
    for (const patientId of auditedPatients) await appendAccessAuditEvent({ event_type: 'RECORD_LIST_READ', actor_id: req.userId, actor_type: req.userType, patient_id: patientId, resource_type: 'timeline', outcome: 'success' });
    return res.json(records.map(record => ({
      id: record.id,
      patient_id: record.patient_id,
      record_type: record.type,
      title: record.title,
      description: record.description,
      doctor_name: record.doctor_name,
      facility_name: record.facility,
      status: record.status,
      record_date: record.date,
      created_at: record.created_at
    })));
  } catch (error) {
    console.error('GET /records failed');
    return res.status(500).json({ detail: 'Unable to retrieve records' });
  }
});

// POST /api/records — patient self-service or doctor with explicit access.
router.post('/', requireAuth, [
  body('title').optional().trim().isLength({ max: 500 }).withMessage('Title must be under 500 characters').escape(),
  body('type').optional().trim().isLength({ max: 50 }).withMessage('Type must be under 50 characters'),
  body('record_type').optional().trim().isLength({ max: 50 }).withMessage('Record type must be under 50 characters'),
  body('description').optional().trim().isLength({ max: 5000 }).withMessage('Description must be under 5000 characters'),
  body('notes').optional().trim().isLength({ max: 5000 }).withMessage('Notes must be under 5000 characters'),
  body('doctor_name').optional().trim().isLength({ max: 200 }).withMessage('Doctor name must be under 200 characters').escape(),
  body('facility').optional().trim().isLength({ max: 200 }).withMessage('Facility must be under 200 characters').escape(),
  body('date').optional().isISO8601().withMessage('Date must be a valid date'),
  body('record_date').optional().isISO8601().withMessage('Record date must be a valid date'),
  validate
], async (req, res) => {
  try {
    const patientId = req.userType === 'patient' ? req.userId : req.body.patient_id;
    if (!patientId || !await canAccessPatient(req, patientId)) {
      return res.status(403).json({ detail: 'Access not granted' });
    }

    const record = await TimelineEntry.create({
      patient_id: patientId,
      type: req.body.type || req.body.record_type || 'General',
      title: req.body.title || 'New Record',
      description: req.body.description || req.body.notes || '',
      doctor_name: req.body.doctor_name || '',
      facility: req.body.facility || '',
      status: req.body.status || 'Active',
      date: req.body.date || req.body.record_date || new Date().toISOString().split('T')[0]
    });
    return res.status(201).json(record);
  } catch (error) {
    console.error('POST /records failed');
    return res.status(500).json({ detail: 'Unable to create record' });
  }
});

// GET /api/records/:id — use a non-disclosing 404 for records outside the caller's scope.
router.get('/:id', requireAuth, [
  param('id').isUUID().withMessage('Record ID must be a valid UUID'),
  validate
], async (req, res) => {
  try {
    const record = await TimelineEntry.findByPk(req.params.id);
    if (!record) return res.status(404).json({ detail: 'Record not found' });
    if (!await canAccessPatient(req, record.patient_id)) {
      await appendAccessAuditEvent({ event_type: 'RECORD_READ', actor_id: req.userId, actor_type: req.userType, patient_id: record.patient_id, resource_type: 'timeline', resource_id: record.id, outcome: 'denied' });
      return res.status(404).json({ detail: 'Record not found' });
    }
    await appendAccessAuditEvent({ event_type: 'RECORD_READ', actor_id: req.userId, actor_type: req.userType, patient_id: record.patient_id, resource_type: 'timeline', resource_id: record.id, outcome: 'success' });
    return res.json({
      id: record.id,
      patient_id: record.patient_id,
      record_type: record.type,
      title: record.title,
      description: record.description,
      doctor_name: record.doctor_name,
      facility_name: record.facility,
      status: record.status,
      record_date: record.date,
      created_at: record.created_at
    });
  } catch (error) {
    console.error('GET /records/:id failed');
    return res.status(500).json({ detail: 'Unable to retrieve record' });
  }
});

module.exports = router;
