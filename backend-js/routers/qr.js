const express = require('express');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validate');
const { QRToken, Patient, TimelineEntry, ClinicalEntry, ConsentLog } = require('../models');
const { requireAuth } = require('./authMiddleware');
const { appendAccessAuditEvent } = require('../services/accessAuditService');

const router = express.Router();

router.post('/generate', requireAuth, [
  query('expiry_minutes').optional().isInt({ min: 1, max: 60 }).withMessage('Expiry must be 1-60 minutes'),
  query('scope').optional().isIn(['all', 'last_6_months']).withMessage('Unsupported sharing scope'),
  validate
], async (req, res) => {
  try {
    if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only patients can generate QR' });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiryMinutes = Number.parseInt(req.query.expiry_minutes, 10) || 5;
    const qrToken = await QRToken.create({
      patient_id: req.userId,
      token_hash: tokenHash,
      scope: req.query.scope || 'all',
      expires_at: new Date(Date.now() + expiryMinutes * 60000)
    });

    await appendAccessAuditEvent({
      event_type: 'QR_TOKEN_CREATED',
      actor_id: req.userId,
      actor_type: req.userType,
      patient_id: req.userId,
      resource_type: 'qr_token',
      resource_id: qrToken.id,
      outcome: 'success'
    });

    return res.json({
      raw_token: rawToken,
      qr_token_id: qrToken.id,
      expires_at: qrToken.expires_at
    });
  } catch (error) {
    console.error('QR Generate error');
    return res.status(500).json({ detail: 'Unable to generate QR token' });
  }
});

// A QR token is a one-time, short-lived bearer grant. Only authenticated doctors can redeem it.
router.post('/redeem', requireAuth, [
  body('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Token must be a 64-character hexadecimal value'),
  validate
], async (req, res) => {
  if (req.userType !== 'doctor') return res.status(403).json({ detail: 'Only doctors can redeem QR tokens' });

  try {
    const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const qrToken = await QRToken.findOne({ where: { token_hash: tokenHash } });
    const now = new Date();

    if (!qrToken || qrToken.revoked || !qrToken.expires_at || new Date(qrToken.expires_at) <= now) {
      await appendAccessAuditEvent({
        event_type: 'QR_TOKEN_REDEMPTION_DENIED',
        actor_id: req.userId,
        actor_type: req.userType,
        resource_type: 'qr_token',
        resource_id: qrToken ? qrToken.id : null,
        outcome: 'denied'
      });
      return res.status(404).json({ detail: 'QR token is invalid, expired, or already used' });
    }

    const [claimed] = await QRToken.update(
      { revoked: true, revoked_at: now },
      { where: { id: qrToken.id, revoked: false, expires_at: { [Op.gt]: now } } }
    );
    if (claimed !== 1) {
      await appendAccessAuditEvent({
        event_type: 'QR_TOKEN_REDEMPTION_DENIED',
        actor_id: req.userId,
        actor_type: req.userType,
        patient_id: qrToken.patient_id,
        resource_type: 'qr_token',
        resource_id: qrToken.id,
        outcome: 'denied'
      });
      return res.status(404).json({ detail: 'QR token is invalid, expired, or already used' });
    }

    const patient = await Patient.findByPk(qrToken.patient_id);
    if (!patient) return res.status(404).json({ detail: 'Patient record not found' });

    const scope = qrToken.scope || 'all';
    const timelineWhere = { patient_id: qrToken.patient_id };
    const clinicalWhere = { patient_id: qrToken.patient_id };
    if (scope === 'last_6_months') {
      const cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 6);
      timelineWhere.date = { [Op.gte]: cutoff.toISOString().slice(0, 10) };
      clinicalWhere.recorded_at = { [Op.gte]: cutoff };
    }

    const [timelineRecords, clinicalEntries] = await Promise.all([
      TimelineEntry.findAll({ where: timelineWhere, order: [['date', 'DESC']] }),
      ClinicalEntry.findAll({ where: clinicalWhere, order: [['recorded_at', 'DESC']] })
    ]);

    await ConsentLog.create({
      patient_id: qrToken.patient_id,
      qr_token_id: qrToken.id,
      action: 'QR_REDEEMED',
      records_accessed: {
        scope,
        timeline_count: timelineRecords.length,
        clinical_entry_count: clinicalEntries.length
      }
    });

    await appendAccessAuditEvent({
      event_type: 'QR_TOKEN_REDEEMED',
      actor_id: req.userId,
      actor_type: req.userType,
      patient_id: qrToken.patient_id,
      resource_type: 'qr_token',
      resource_id: qrToken.id,
      outcome: 'success'
    });

    return res.json({
      patient: {
        name: patient.name,
        dob: patient.dob,
        gender: patient.gender,
        blood_group: patient.blood_group
      },
      scope,
      timeline_records: timelineRecords,
      clinical_entries: clinicalEntries
    });
  } catch (error) {
    console.error('QR redemption failed');
    return res.status(500).json({ detail: 'Unable to redeem QR token' });
  }
});

router.post('/revoke/:id', requireAuth, [
  param('id').isUUID().withMessage('Token ID must be a valid UUID'),
  validate
], async (req, res) => {
  try {
    if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only patients can revoke their QR tokens' });
    const qrToken = await QRToken.findByPk(req.params.id);
    if (!qrToken || qrToken.patient_id !== req.userId) {
      return res.status(404).json({ detail: 'Token not found or unauthorized' });
    }
    if (qrToken.revoked) return res.json({ status: 'revoked' });

    qrToken.revoked = true;
    qrToken.revoked_at = new Date();
    await qrToken.save();
    await appendAccessAuditEvent({
      event_type: 'QR_TOKEN_REVOKED',
      actor_id: req.userId,
      actor_type: req.userType,
      patient_id: req.userId,
      resource_type: 'qr_token',
      resource_id: qrToken.id,
      outcome: 'success'
    });
    return res.json({ status: 'revoked' });
  } catch (error) {
    return res.status(500).json({ detail: 'Unable to revoke QR token' });
  }
});

module.exports = router;
