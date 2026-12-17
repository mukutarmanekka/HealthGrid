const { QueryTypes } = require('sequelize');
const encryptionService = require('../services/encryptionService');

const ENCRYPTED_COLUMNS = [
  { table: 'patients', fields: ['dob', 'blood_group'] },
  { table: 'clinical_entries', fields: ['value', 'reference_range'] },
  { table: 'timeline_entries', fields: ['title', 'description', 'doctor_name', 'facility'] }
];

async function migrateSensitiveData(sequelize, { apply = false, backupConfirmed = false } = {}) {
  if (apply && !backupConfirmed) {
    throw new Error('Applying encryption requires an explicit backup confirmation');
  }
  if (apply) encryptionService.validateKey();

  const migrate = async transaction => {
    if (apply && sequelize.getDialect() === 'postgres') {
      // Earlier schemas may have used DATE for DOB. AES-GCM envelopes are
      // strings, so convert the column type within the same transaction first.
      await sequelize.query(
        'ALTER TABLE "patients" ALTER COLUMN "dob" TYPE TEXT USING "dob"::TEXT',
        { transaction }
      );
    }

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
  require('dotenv').config({ quiet: true });
  const { sequelize } = require('../models');
  const apply = process.argv.includes('--apply');
  const backupConfirmed = process.argv.includes('--backup-confirmed');
  migrateSensitiveData(sequelize, { apply, backupConfirmed })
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
