const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const { AccessRequest, Patient } = require('../models');
const { requireAuth } = require('./authMiddleware');
const { appendAccessAuditEvent } = require('../services/accessAuditService');

// Doctors may request access; only the patient can approve or revoke it.
router.post('/request', requireAuth, [
  body('patient_id').notEmpty().withMessage('patient_id is required').isUUID().withMessage('patient_id must be a valid UUID'),
  validate
], async (req, res) => {
  if (req.userType !== 'doctor') return res.status(403).json({ detail: 'Only doctors can request access' });
  const { patient_id } = req.body;
  const patient = await Patient.findByPk(patient_id);
  if (!patient) return res.status(404).json({ detail: 'Patient not found' });

  const existing = await AccessRequest.findOne({
    where: { doctor_id: req.userId, patient_id, status: 'Requested' }
  });
  if (existing) return res.status(400).json({ detail: 'Access request already pending' });

  const accessRequest = await AccessRequest.create({
    doctor_id: req.userId,
    patient_id,
    status: 'Requested'
  });
  await appendAccessAuditEvent({ event_type: 'CONSENT_REQUESTED', actor_id: req.userId, actor_type: req.userType, patient_id, resource_type: 'access_request', resource_id: accessRequest.id, outcome: 'success' });
  return res.json(accessRequest);
});

router.get('/requests', requireAuth, async (req, res) => {
  if (req.userType !== 'doctor') return res.status(403).json({ detail: 'Only doctors can view their requests' });
  const requests = await AccessRequest.findAll({
    where: { doctor_id: req.userId, status: 'Requested' },
    include: [{ model: Patient, attributes: ['id', 'name', 'health_id'] }]
  });
  return res.json(requests);
});

router.post('/approve/:id', requireAuth, [
  param('id').isUUID().withMessage('Access request ID must be a valid UUID'),
  validate
], async (req, res) => {
  if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only the patient can approve access' });
  const accessRequest = await AccessRequest.findOne({
    where: { id: req.params.id, patient_id: req.userId, status: 'Requested' }
  });
  if (!accessRequest) return res.status(404).json({ detail: 'Access request not found' });

  accessRequest.status = 'Approved';
  accessRequest.responded_at = new Date();
  await accessRequest.save();
  await appendAccessAuditEvent({ event_type: 'CONSENT_APPROVED', actor_id: req.userId, actor_type: req.userType, patient_id: req.userId, resource_type: 'access_request', resource_id: accessRequest.id, outcome: 'success' });
  return res.json(accessRequest);
});

router.post('/revoke/:id', requireAuth, [
  param('id').isUUID().withMessage('Access request ID must be a valid UUID'),
  validate
], async (req, res) => {
  if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only the patient can revoke access' });
  const grant = await AccessRequest.findOne({
    where: { id: req.params.id, patient_id: req.userId, status: 'Approved' }
  });
  if (!grant) return res.status(404).json({ detail: 'Access grant not found' });

  grant.status = 'Revoked';
  grant.responded_at = new Date();
  await grant.save();
  await appendAccessAuditEvent({ event_type: 'CONSENT_REVOKED', actor_id: req.userId, actor_type: req.userType, patient_id: req.userId, resource_type: 'access_request', resource_id: grant.id, outcome: 'success' });
  return res.json({ status: 'revoked', access_request_id: grant.id });
});

module.exports = router;
