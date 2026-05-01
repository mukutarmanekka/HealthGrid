const express = require('express');
const router = express.Router();
const { Patient, Doctor } = require('../models');
const { requireAuth } = require('./authMiddleware');

router.get('/me', requireAuth, async (req, res) => {
   try {
       if (req.userType === 'patient') {
           const patient = await Patient.findByPk(req.userId);
           if (!patient) return res.status(404).json({ error: 'Not found' });
           return res.json({
               id: patient.id,
               name: patient.name,
               email: patient.health_id,
               aadhaar_number: patient.health_id,
               patient_code: patient.patient_code, // Exposed unique string
               dob: patient.dob
           });
       } else {
           const doctor = await Doctor.findByPk(req.userId);
           if (!doctor) return res.status(404).json({ error: 'Not found' });
           return res.json({
               id: doctor.id,
               name: doctor.name,
               email: doctor.email
           });
       }
   } catch (e) {
       console.error("Citizens ME error:", e);
       res.status(500).json({ error: e.message });
   }
});

module.exports = router;
