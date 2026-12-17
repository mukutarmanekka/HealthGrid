const { Patient, AccessRequest } = require('../models');

async function canAccessPatient(user, patientId) {
  if (!user || !patientId) return false;

  // Accept both the normalized { id, type } shape and Express auth middleware's req.
  const userId = user.id || user.userId;
  const userType = user.type || user.userType;

  if (!userId) return false;
  if (userType === 'patient') return userId === patientId;
  if (userType !== 'doctor') return false;

  const patient = await Patient.findByPk(patientId, { attributes: ['id', 'doctor_id'] });
  if (!patient) return false;
  if (patient.doctor_id === userId) return true;

  const grant = await AccessRequest.findOne({
    where: { doctor_id: userId, patient_id: patientId, status: 'Approved' }
  });
  return Boolean(grant);
}

module.exports = { canAccessPatient };
