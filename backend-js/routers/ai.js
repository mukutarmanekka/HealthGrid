const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('./authMiddleware');

// POST /api/ai/agent
router.post('/agent', requireAuth, [
    body('message')
        .notEmpty().withMessage('Message is required')
        .trim()
        .isLength({ max: 5000 }).withMessage('Message must be under 5000 characters'),
    body('patient_id')
        .notEmpty().withMessage('patient_id is required')
        .isUUID().withMessage('patient_id must be a valid UUID'),
    validate
], async (req, res) => {
  const { message, patient_id, history } = req.body;

  // Mock AI response
  const reply = `Clinical Agent: I've reviewed the records for patient ${patient_id}. Based on their recent lab results, their HbA1c is 5.7%, which is within the pre-diabetic range. Their blood pressure was last recorded as 120/80 mmHg.`;
  
  res.json({
    reply: reply,
    history: [...(history || []), { role: 'user', content: message }, { role: 'assistant', content: reply }]
  });
});

// POST /api/ai/chat
router.post('/chat', requireAuth, [
    body('message')
        .notEmpty().withMessage('Message is required')
        .trim()
        .isLength({ max: 5000 }).withMessage('Message must be under 5000 characters'),
    validate
], async (req, res) => {
  const { message, history } = req.body;

  // Mock AI response for general clinical knowledge
  const reply = "Clinical Assistant: For community-acquired pneumonia, first-line treatments typically include a macrolide (like azithromycin) or a tetracycline (like doxycycline) for outpatients without comorbidities. For those with comorbidities, a respiratory fluoroquinolone or a beta-lactam plus a macrolide is often recommended.";

  res.json({
    reply: reply,
    history: [...(history || []), { role: 'user', content: message }, { role: 'assistant', content: reply }]
  });
});

module.exports = router;
