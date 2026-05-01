const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { validate } = require('../middleware/validate');
const { TimelineEntry } = require('../models');
const { requireAuth } = require('./authMiddleware');

// GET /api/records
router.get('/', requireAuth, async (req, res) => {
    try {
        let options = { order: [['date', 'DESC'], ['created_at', 'DESC']] };
        
        if (req.userType === 'patient') {
            options.where = { patient_id: req.userId };
        } else if (req.userType === 'doctor' && req.query.patient_id) {
             options.where = { patient_id: req.query.patient_id };
        } else {
             options.where = { patient_id: req.userId }; 
        }

        if (req.query.limit) {
            const limit = parseInt(req.query.limit);
            options.limit = (limit > 0 && limit <= 200) ? limit : 50;
        }

        const records = await TimelineEntry.findAll(options);
        const mappedRecords = records.map(r => ({
            id: r.id,
            patient_id: r.patient_id,
            record_type: r.type,
            title: r.title,
            description: r.description,
            doctor_name: r.doctor_name,
            facility_name: r.facility,
            status: r.status,
            record_date: r.date,
            created_at: r.created_at
        }));
        res.json(mappedRecords);
    } catch (e) {
        console.error("GET /records error:", e);
        res.status(500).json({ error: e.message });
    }
});

// POST /api/records
router.post('/', requireAuth, [
    body('title')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Title must be under 500 characters')
        .escape(),
    body('type')
        .optional()
        .trim()
        .isLength({ max: 50 }).withMessage('Type must be under 50 characters'),
    body('record_type')
        .optional()
        .trim()
        .isLength({ max: 50 }).withMessage('Record type must be under 50 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 5000 }).withMessage('Description must be under 5000 characters'),
    body('notes')
        .optional()
        .trim()
        .isLength({ max: 5000 }).withMessage('Notes must be under 5000 characters'),
    body('doctor_name')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Doctor name must be under 200 characters')
        .escape(),
    body('facility')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Facility name must be under 200 characters')
        .escape(),
    body('date')
        .optional()
        .isISO8601().withMessage('Date must be a valid date (YYYY-MM-DD)'),
    body('record_date')
        .optional()
        .isISO8601().withMessage('Record date must be a valid date (YYYY-MM-DD)'),
    validate
], async (req, res) => {
    try {
        const payload = {
            patient_id: req.userType === 'patient' ? req.userId : req.body.patient_id,
            type: req.body.type || req.body.record_type || 'General',
            title: req.body.title || 'New Record',
            description: req.body.description || req.body.notes || '',
            doctor_name: req.body.doctor_name || '',
            facility: req.body.facility || '',
            status: req.body.status || 'Active',
            date: (req.body.date || req.body.record_date) ?? new Date().toISOString().split('T')[0]
        };
        const newRecord = await TimelineEntry.create(payload);
        res.json(newRecord);
    } catch (e) {
        console.error("POST /records error:", e);
        res.status(500).json({ error: e.message });
    }
});

// GET /api/records/:id
router.get('/:id', requireAuth, [
    param('id').isUUID().withMessage('Record ID must be a valid UUID'),
    validate
], async (req, res) => {
    try {
        const record = await TimelineEntry.findByPk(req.params.id);
        if (!record) return res.status(404).json({ error: 'Not found' });
        res.json({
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
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
