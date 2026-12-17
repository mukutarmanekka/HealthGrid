const { QueryTypes } = require('sequelize');
const encryptionService = require('../services/encryptionService');

const ENCRYPTED_COLUMNS = [
  { table: 'patients', fields: ['dob', 'blood_group'] },
  { table: 'clinical_entries', fields: ['value', 'reference_range'] },
  { table: 'timeline_entries', fields: ['title', 'description', 'doctor_name', 'facility'] }
];

async function migrateSensitiveData(sequelize, { apply = false } = {}) {
  const migrate = async transaction => {
    const summary = {};
    for (const { table, fields } of ENCRYPTED_COLUMNS) {
      const columns = ['id', ...fields].map(field => `"${field}"`).join(', ');
      const rows = await sequelize.query(`SELECT ${columns} FROM "${table}"`, {
        type: QueryTypes.SELECT,
        transaction
      });
      let encrypted = 0;
      for (const row of rows) {
        const updates = {};
        for (const field of fields) {
          const value = row[field];
          if (value === null || value === undefined || encryptionService.isEncrypted(value)) continue;
          updates[field] = encryptionService.encrypt(value);
        }
        if (Object.keys(updates).length === 0) continue;
        encrypted += Object.keys(updates).length;
        if (apply) {
          const assignments = Object.keys(updates).map(field => `"${field}" = :${field}`).join(', ');
          await sequelize.query(`UPDATE "${table}" SET ${assignments} WHERE "id" = :id`, {
            replacements: { ...updates, id: row.id },
            type: QueryTypes.UPDATE,
            transaction
          });
        }
      }
      summary[table] = { rows: rows.length, fields_encrypted: encrypted };
    }
    return summary;
  };

  if (!apply) return migrate(null);
  return sequelize.transaction(transaction => migrate(transaction));
}

if (require.main === module) {
  require('dotenv').config();
  const { sequelize } = require('../models');
  const apply = process.argv.includes('--apply');
  migrateSensitiveData(sequelize, { apply })
    .then(summary => {
      console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', summary }, null, 2));
    })
    .catch(error => {
      console.error('Sensitive-data migration failed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrateSensitiveData, ENCRYPTED_COLUMNS };
