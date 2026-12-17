require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { Patient, RefreshSession } = require('../models');
const ocrService = require('../services/ocrService');
const ocrRouter = require('../routers/ocr');

const secret = 'upload-validation-test-secret-with-at-least-32-bytes';
const patientId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function patientToken() {
  const sid = crypto.randomUUID();
  RefreshSession._rows.push({
    id: sid,
    family_id: sid,
    user_id: patientId,
    user_type: 'patient',
    expires_at: new Date(Date.now() + 3600000),
    family_expires_at: new Date(Date.now() + 3600000),
    consumed_at: null,
    revoked_at: null
  });
  return jwt.sign({ sub: patientId, type: 'patient', sid }, secret, { expiresIn: '5m' });
}

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/ocr', ocrRouter);
  return app;
}

test('OCR upload rejects a MIME type that is not allowed', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findByPk;
  Patient.findByPk = async id => ({ id });
  t.after(() => { Patient.findByPk = originalPatientFind; RefreshSession._rows.length = 0; });

  const response = await request(createApp()).post('/ocr/upload')
    .set('Authorization', 'Bearer ' + patientToken())
    .attach('file', Buffer.from('plain text, not a medical document'), {
      filename: 'document.txt',
      contentType: 'text/plain'
    });

  assert.equal(response.status, 415);
  assert.equal(response.body.detail, 'Upload rejected');
});

test('OCR upload rejects a spoofed MIME type when file signature does not match and removes the temporary file', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findByPk;
  const originalProcessDocument = ocrService.processDocument;
  let ocrCalled = false;
  Patient.findByPk = async id => ({ id });
  ocrService.processDocument = async () => { ocrCalled = true; throw new Error('Must not process invalid content'); };
  t.after(() => {
    Patient.findByPk = originalPatientFind;
    ocrService.processDocument = originalProcessDocument;
    RefreshSession._rows.length = 0;
  });

  const response = await request(createApp()).post('/ocr/upload')
    .set('Authorization', 'Bearer ' + patientToken())
    .attach('file', Buffer.from('not really a PNG image'), {
      filename: 'medical-record.png',
      contentType: 'image/png'
    });

  assert.equal(response.status, 415);
  assert.equal(ocrCalled, false);
  const remainingFiles = await fs.readdir('uploads');
  assert.deepEqual(remainingFiles, []);
});

test('OCR upload accepts matching PNG signatures and deletes the temporary file after processing', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findByPk;
  const originalProcessDocument = ocrService.processDocument;
  let processedPath;
  Patient.findByPk = async id => ({ id });
  ocrService.processDocument = async filepath => {
    processedPath = filepath;
    return {
      extracted_data: {
        diagnosis: 'Synthetic diagnosis',
        symptoms: 'Synthetic symptom',
        medicines: [],
        doctor_name: 'Synthetic doctor',
        hospital_name: 'Synthetic clinic',
        visit_date: '2026-01-01',
        lab_results: [],
        allergies: [],
        chronic_diseases: []
      }
    };
  };
  t.after(() => {
    Patient.findByPk = originalPatientFind;
    ocrService.processDocument = originalProcessDocument;
    RefreshSession._rows.length = 0;
  });

  const response = await request(createApp()).post('/ocr/upload')
    .set('Authorization', 'Bearer ' + patientToken())
    .attach('file', pngSignature, {
      filename: 'medical-record.png',
      contentType: 'image/png'
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.message, 'Document uploaded and processed');
  assert.ok(processedPath);
  await assert.rejects(fs.access(processedPath));
});

test('OCR upload enforces the existing 5 MiB request file-size limit', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findByPk;
  Patient.findByPk = async id => ({ id });
  t.after(() => { Patient.findByPk = originalPatientFind; RefreshSession._rows.length = 0; });

  const oversizedPng = Buffer.concat([pngSignature, Buffer.alloc(5 * 1024 * 1024)]);
  const response = await request(createApp()).post('/ocr/upload')
    .set('Authorization', 'Bearer ' + patientToken())
    .attach('file', oversizedPng, {
      filename: 'large-record.png',
      contentType: 'image/png'
    });

  assert.equal(response.status, 413);
  assert.equal(response.body.detail, 'Upload rejected');
});
