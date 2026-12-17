const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs/promises');
const { TimelineEntry, ClinicalEntry } = require('../models');
const { requireAuth } = require('./authMiddleware');
const ocrService = require('../services/ocrService');

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png']);
    if (!allowed.has(file.mimetype)) return callback(new Error('Unsupported file type'));
    callback(null, true);
  }
});

router.post('/upload', requireAuth, (req, res, next) => {
  if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only patients can upload their own records' });
  upload.single('file')(req, res, error => {
    if (error) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ detail: 'Upload rejected' });
    }
    next();
  });
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ detail: 'No file provided' });

  try {
    const ocrResult = await ocrService.processDocument(req.file.path);
    const data = ocrResult.extracted_data;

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

    return res.json({
      message: 'Document uploaded and processed',
      visit_id: mainEntry.id,
      extracted_data: data
    });
  } catch (error) {
    console.error('OCR processing failed');
    return res.status(500).json({ detail: 'Document processing failed' });
  } finally {
    await fs.unlink(req.file.path).catch(() => {});
  }
});

module.exports = router;
