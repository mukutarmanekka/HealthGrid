const express = require('express');
const router = express.Router();
const multer = require('multer');
const { TimelineEntry, ClinicalEntry } = require('../models');
const { requireAuth } = require('./authMiddleware');
const ocrService = require('../services/ocrService');

const upload = multer({ dest: 'uploads/' });

// POST /api/ocr/upload
router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ detail: "No file provided" });

  const ocrResult = await ocrService.processDocument(req.file.path);
  const data = ocrResult.extracted_data;

  // 1. Create Timeline Entry for the visit
  const mainEntry = await TimelineEntry.create({
    patient_id: req.userId,
    type: 'Consultation',
    title: data.diagnosis || 'Medical Visit',
    description: `Symptoms: ${data.symptoms}\nMedications: ${data.medicines.map(m => `${m.name} (${m.dosage}, ${m.duration})`).join(', ')}`,
    doctor_name: data.doctor_name,
    facility: data.hospital_name,
    status: 'Completed',
    date: data.visit_date || new Date().toISOString().split('T')[0]
  });

  // 2. Create Clinical Entries for specific data
  for (const lab of data.lab_results) {
    await ClinicalEntry.create({
      patient_id: req.userId,
      category: 'Lab Results',
      parameter: lab.test,
      value: lab.result,
      status: lab.status
    });
  }

  for (const allergy of data.allergies) {
    await ClinicalEntry.create({
      patient_id: req.userId,
      category: 'Allergies',
      parameter: 'Known Allergy',
      value: allergy,
      status: 'Documented'
    });
  }

  for (const chronic of data.chronic_diseases) {
    if (chronic !== 'None') {
      await ClinicalEntry.create({
        patient_id: req.userId,
        category: 'Chronic Conditions',
        parameter: 'Condition',
        value: chronic,
        status: 'Active'
      });
    }
  }

  res.json({
    message: "Document uploaded, processed and clinical entries created successfully",
    visit_id: mainEntry.id,
    extracted_data: data
  });
});

module.exports = router;
