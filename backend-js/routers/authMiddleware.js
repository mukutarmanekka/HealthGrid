const jwt = require('jsonwebtoken');
const { Doctor, Patient } = require('../models');
const { isSessionActive } = require('../services/authSessionService');

function hasValidJwtSecret() {
  return typeof process.env.JWT_SECRET === 'string' && Buffer.byteLength(process.env.JWT_SECRET) >= 32;
}

const getLoggedInUserId = async (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || !hasValidJwtSecret()) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded.sub || !['doctor', 'patient'].includes(decoded.type) || !decoded.sid) return null;
    if (!await isSessionActive(decoded.sid, decoded.sub, decoded.type)) return null;
    return { id: decoded.sub, type: decoded.type, sessionId: decoded.sid };
  } catch (e) {
    return null;
  }
};

const requireAuth = async (req, res, next) => {
  try {
    const authData = await getLoggedInUserId(req);
    if (!authData) return res.status(401).json({ detail: 'Not authenticated' });
    const user = authData.type === 'doctor'
      ? await Doctor.findByPk(authData.id)
      : await Patient.findByPk(authData.id);
    if (!user) return res.status(401).json({ detail: 'User not found' });
    req.userId = authData.id;
    req.userType = authData.type;
    req.sessionId = authData.sessionId;
    next();
  } catch (e) {
    return res.status(401).json({ detail: 'Not authenticated' });
  }
};

module.exports = { getLoggedInUserId, requireAuth, hasValidJwtSecret };
