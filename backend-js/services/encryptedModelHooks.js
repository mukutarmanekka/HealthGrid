const encryptionService = require('./encryptionService');

function applyEncryptionHooks(model, fields) {
  const encryptFields = instance => {
    for (const field of fields) {
      instance.setDataValue(field, encryptionService.encryptIfNeeded(instance.getDataValue(field)));
    }
  };

  const decryptFields = instance => {
    if (!instance || typeof instance.getDataValue !== 'function') return;
    for (const field of fields) {
      instance.setDataValue(field, encryptionService.decryptIfNeeded(instance.getDataValue(field)));
    }
  };

  model.addHook('beforeSave', instance => encryptFields(instance));
  model.addHook('afterSave', instance => decryptFields(instance));
  model.addHook('afterFind', result => {
    if (Array.isArray(result)) result.forEach(decryptFields);
    else decryptFields(result);
  });
}

module.exports = { applyEncryptionHooks };
