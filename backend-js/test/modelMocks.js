const Module = require('node:module');
const auditRows = [];
const refreshRows = [];
const matches = (row, where) => Object.entries(where || {}).every(([key, value]) => {
  if (value === null) return row[key] == null;
  return row[key] === value;
});
const models = {
  Doctor: { findByPk: async () => null, findOne: async () => null, create: async data => data },
  Patient: { findByPk: async () => null, findOne: async () => null, findAll: async () => [], create: async data => data },
  AccessRequest: { findByPk: async () => null, findOne: async () => null, findAll: async () => [], create: async data => data },
  ClinicalEntry: { findAll: async () => [], create: async data => data },
  TimelineEntry: { findAll: async () => [], findByPk: async () => null, create: async data => data },
  QRToken: { create: async data => data, findByPk: async () => null },
  ConsentLog: {},
  AccessAuditLog: {
    findOne: async () => auditRows[auditRows.length - 1] || null,
    findAll: async () => auditRows,
    create: async data => { const row = { ...data, id: auditRows.length + 1 }; auditRows.push(row); return row; },
    _rows: auditRows
  },
  RefreshSession: {
    findOne: async ({ where }) => refreshRows.find(row => matches(row, where)) || null,
    create: async data => {
      const row = { id: require('node:crypto').randomUUID(), ...data, consumed_at: data.consumed_at || null, revoked_at: data.revoked_at || null,
        update: async (values) => Object.assign(row, values) };
      refreshRows.push(row);
      return row;
    },
    update: async (values, { where }) => {
      const rows = refreshRows.filter(row => matches(row, where));
      rows.forEach(row => Object.assign(row, values));
      return [rows.length];
    },
    _rows: refreshRows
  },
  sequelize: { close: async () => {}, sync: async () => {}, transaction: async callback => callback({}) }
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('/models') || request === '../models') return models;
  return originalLoad.call(this, request, parent, isMain);
};
module.exports = models;
