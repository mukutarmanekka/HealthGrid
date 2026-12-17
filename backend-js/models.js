const { DataTypes } = require('sequelize');
const sequelize = require('./db');
const { applyEncryptionHooks } = require('./services/encryptedModelHooks');

const Doctor = sequelize.define('Doctor', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  email: { type: DataTypes.TEXT, allowNull: false, unique: true },
  password_hash: { type: DataTypes.TEXT, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false, tableName: 'doctors' });

const Patient = sequelize.define('Patient', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  health_id: { type: DataTypes.TEXT, allowNull: false, unique: true },
  patient_code: { type: DataTypes.STRING(5), unique: true, allowNull: true },
  name: { type: DataTypes.TEXT, allowNull: false },
  password_hash: { type: DataTypes.TEXT, allowNull: true },
  dob: { type: DataTypes.TEXT, allowNull: false },
  gender: { type: DataTypes.TEXT, allowNull: false },
  blood_group: { type: DataTypes.TEXT, allowNull: false },
  doctor_id: { type: DataTypes.UUID, references: { model: Doctor, key: 'id' } },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false, tableName: 'patients' });

const AccessRequest = sequelize.define('AccessRequest', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  doctor_id: { type: DataTypes.UUID, allowNull: false, references: { model: Doctor, key: 'id' } },
  patient_id: { type: DataTypes.UUID, allowNull: false, references: { model: Patient, key: 'id' } },
  status: { type: DataTypes.STRING(20), allowNull: false },
  requested_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  responded_at: { type: DataTypes.DATE },
}, { timestamps: false, tableName: 'access_requests' });

const ClinicalEntry = sequelize.define('ClinicalEntry', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  patient_id: { type: DataTypes.UUID, references: { model: Patient, key: 'id' } },
  category: { type: DataTypes.TEXT, allowNull: false },
  parameter: { type: DataTypes.TEXT, allowNull: false },
  value: { type: DataTypes.TEXT, allowNull: false },
  reference_range: { type: DataTypes.TEXT },
  status: { type: DataTypes.TEXT, allowNull: false },
  recorded_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false, tableName: 'clinical_entries' });

const TimelineEntry = sequelize.define('TimelineEntry', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  patient_id: { type: DataTypes.UUID, references: { model: Patient, key: 'id' } },
  type: { type: DataTypes.TEXT, allowNull: false },
  title: { type: DataTypes.TEXT, allowNull: false },
  description: { type: DataTypes.TEXT },
  doctor_name: { type: DataTypes.TEXT },
  facility: { type: DataTypes.TEXT },
  status: { type: DataTypes.TEXT },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false, tableName: 'timeline_entries' });

const QRToken = sequelize.define('QRToken', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  patient_id: { type: DataTypes.UUID, references: { model: Patient, key: 'id' } },
  token_hash: { type: DataTypes.STRING, unique: true },
  scope: { type: DataTypes.STRING },
  doctor_hint: { type: DataTypes.STRING, allowNull: true },
  expires_at: { type: DataTypes.DATE },
  revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
  revoked_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false, tableName: 'qr_tokens' });

const ConsentLog = sequelize.define('ConsentLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  patient_id: { type: DataTypes.UUID, references: { model: Patient, key: 'id' } },
  qr_token_id: { type: DataTypes.UUID, references: { model: QRToken, key: 'id' }, allowNull: true },
  action: { type: DataTypes.STRING },
  accessor_ip: { type: DataTypes.STRING, allowNull: true },
  records_accessed: { type: DataTypes.JSON, allowNull: true },
}, { timestamps: false, tableName: 'consent_logs' });

const AccessAuditLog = sequelize.define('AccessAuditLog', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  event_type: { type: DataTypes.STRING(64), allowNull: false },
  actor_id: { type: DataTypes.UUID, allowNull: false },
  actor_type: { type: DataTypes.STRING(16), allowNull: false },
  patient_id: { type: DataTypes.UUID, allowNull: true },
  resource_type: { type: DataTypes.STRING(32), allowNull: true },
  resource_id: { type: DataTypes.UUID, allowNull: true },
  outcome: { type: DataTypes.STRING(16), allowNull: false },
  occurred_at: { type: DataTypes.STRING(40), allowNull: false },
  previous_hash: { type: DataTypes.STRING(64), allowNull: false },
  event_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, tableName: 'access_audit_logs', indexes: [{ fields: ['patient_id', 'created_at'] }] });

applyEncryptionHooks(Patient, ['dob', 'blood_group']);
applyEncryptionHooks(ClinicalEntry, ['value', 'reference_range']);
applyEncryptionHooks(TimelineEntry, ['title', 'description', 'doctor_name', 'facility']);

const RefreshSession = sequelize.define('RefreshSession', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  family_id: { type: DataTypes.UUID, allowNull: false },
  user_id: { type: DataTypes.UUID, allowNull: false },
  user_type: { type: DataTypes.STRING(16), allowNull: false },
  token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  expires_at: { type: DataTypes.DATE, allowNull: false },
  family_expires_at: { type: DataTypes.DATE, allowNull: false },
  consumed_at: { type: DataTypes.DATE, allowNull: true },
  revoked_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, tableName: 'refresh_sessions', indexes: [{ fields: ['family_id', 'revoked_at'] }] });

Doctor.hasMany(Patient, { foreignKey: 'doctor_id' });
Patient.belongsTo(Doctor, { foreignKey: 'doctor_id' });
Patient.hasMany(ClinicalEntry, { foreignKey: 'patient_id' });
ClinicalEntry.belongsTo(Patient, { foreignKey: 'patient_id' });
Patient.hasMany(TimelineEntry, { foreignKey: 'patient_id' });
TimelineEntry.belongsTo(Patient, { foreignKey: 'patient_id' });
Patient.hasMany(AccessRequest, { foreignKey: 'patient_id' });
AccessRequest.belongsTo(Patient, { foreignKey: 'patient_id' });
Doctor.hasMany(AccessRequest, { foreignKey: 'doctor_id' });
AccessRequest.belongsTo(Doctor, { foreignKey: 'doctor_id' });
Patient.hasMany(QRToken, { foreignKey: 'patient_id' });
QRToken.belongsTo(Patient, { foreignKey: 'patient_id' });

module.exports = {
  sequelize, Doctor, Patient, AccessRequest, ClinicalEntry, TimelineEntry, QRToken, ConsentLog, AccessAuditLog, RefreshSession
};
