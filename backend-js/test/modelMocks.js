const Module = require('node:module');
const models = {
  Doctor: { findByPk: async () => null, findOne: async () => null, create: async data => data },
  Patient: { findByPk: async () => null, findOne: async () => null, findAll: async () => [], create: async data => data },
  AccessRequest: { findByPk: async () => null, findOne: async () => null, findAll: async () => [], create: async data => data },
  ClinicalEntry: { findAll: async () => [], create: async data => data },
  TimelineEntry: { findAll: async () => [], findByPk: async () => null, create: async data => data },
  QRToken: { create: async data => data, findByPk: async () => null },
  ConsentLog: {}, sequelize: { close: async () => {}, sync: async () => {} }
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('/models') || request === '../models') return models;
  return originalLoad.call(this, request, parent, isMain);
};
module.exports = models;