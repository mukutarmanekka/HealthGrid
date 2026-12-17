const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs/promises');
const { TimelineEntry, ClinicalEntry } = require('../models');
const { requireAuth } = require('./authMiddleware');
const ocrService = require('../services/ocrService');
const { matchesFileSignature } = require('../services/fileSignatureService');

const allowedMimeTypes = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error('Unsupported file type');
      error.code = 'UNSUPPORTED_MEDIA_TYPE';
      return callback(error);
    }
    callback(null, true);
  }
});

router.post('/upload', requireAuth, (req, res, next) => {
  if (req.userType !== 'patient') return res.status(403).json({ detail: 'Only patients can upload their own records' });
  upload.single('file')(req, res, error => {
    if (error) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413
        : error.code === 'UNSUPPORTED_MEDIA_TYPE' ? 415
          : 400;
      return res.status(status).json({ detail: 'Upload rejected' });
    }
    next();
  });
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ detail: 'No file provided' });

  try {
    const fileBuffer = await fs.readFile(req.file.path);
    if (!matchesFileSignature(fileBuffer, req.file.mimetype)) {
      return res.status(415).json({ detail: 'File content does not match an allowed document type' });
    }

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
