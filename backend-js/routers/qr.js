const express = require('express');

const router = express.Router();

const { query, param } = require('express-validator');

const { validate } = require('../middleware/validate');

const { QRToken } = require('../models');

const { requireAuth } = require('./authMiddleware');
const { appendAccessAuditEvent } = require('../services/accessAuditService');

const crypto = require('crypto');



// POST /api/qr/generate

router.post('/generate', requireAuth, [

    query('expiry_minutes')

        .optional()

        .isInt({ min: 1, max: 60 }).withMessage('Expiry must be 1-60 minutes'),

    query('scope')

        .optional()

        .trim()

        .isLength({ max: 50 }).withMessage('Scope must be under 50 characters'),

    validate

], async (req, res) => {

    try {

        if (req.userType !== 'patient') return res.status(403).json({ detail: "Only patients can generate QR" });



        const rawToken = crypto.randomBytes(32).toString('hex');

        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');



        const expiryMinutes = parseInt(req.query.expiry_minutes, 10) || 5;



        const qrToken = await QRToken.create({

            patient_id: req.userId,

            token_hash: tokenHash,

            scope: req.query.scope || 'all',

            expires_at: new Date(Date.now() + expiryMinutes * 60000)

        });



        await appendAccessAuditEvent({ event_type: 'QR_TOKEN_CREATED', actor_id: req.userId, actor_type: req.userType, patient_id: req.userId, resource_type: 'qr_token', resource_id: qrToken.id, outcome: 'success' });

        res.json({

            raw_token: rawToken,

            qr_token_id: qrToken.id,

            expires_at: qrToken.expires_at

        });

    } catch (e) {

        console.error("QR Generate error:", e);

        res.status(500).json({ error: e.message });

    }

});



// POST /api/qr/revoke/:id

router.post('/revoke/:id', requireAuth, [

    param('id').isUUID().withMessage('Token ID must be a valid UUID'),

    validate

], async (req, res) => {

    try {

        const qrToken = await QRToken.findByPk(req.params.id);

        if (!qrToken || qrToken.patient_id !== req.userId) {

             return res.status(404).json({ detail: 'Token not found or unauthorized' });

        }

        if (qrToken.revoked) return res.json({ status: 'revoked' });
        qrToken.revoked = true;

        qrToken.revoked_at = new Date();

        await qrToken.save();
        await appendAccessAuditEvent({ event_type: 'QR_TOKEN_REVOKED', actor_id: req.userId, actor_type: req.userType, patient_id: req.userId, resource_type: 'qr_token', resource_id: qrToken.id, outcome: 'success' });

        res.json({ status: 'revoked' });

    } catch(e) {

        res.status(500).json({ error: e.message });

    }

});



module.exports = router;
