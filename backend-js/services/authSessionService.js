const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { RefreshSession, sequelize } = require('../models');

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hasValidJwtSecret() {
  return typeof process.env.JWT_SECRET === 'string' && Buffer.byteLength(process.env.JWT_SECRET) >= 32;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueAccessToken(userId, userType, sessionId) {
  if (!hasValidJwtSecret()) throw new Error('JWT_SECRET must contain at least 32 bytes');
  return jwt.sign({ sub: userId, type: userType, sid: sessionId }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ACCESS_TOKEN_TTL
  });
}

async function createSession(user) {
  const sessionId = crypto.randomUUID();
  const refreshToken = crypto.randomBytes(32).toString('base64url');
  const familyExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  await RefreshSession.create({
    family_id: sessionId,
    user_id: user.id,
    user_type: user.type,
    token_hash: hashToken(refreshToken),
    expires_at: familyExpiresAt,
    family_expires_at: familyExpiresAt
  });
  return { access_token: issueAccessToken(user.id, user.type, sessionId), refresh_token: refreshToken, token_type: 'bearer', expires_in: 900 };
}

async function rotateRefreshToken(rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length < 32 || rawToken.length > 200) return null;
  return sequelize.transaction(async transaction => {
    const current = await RefreshSession.findOne({ where: { token_hash: hashToken(rawToken) }, transaction });
    if (!current) return null;
    if (current.consumed_at || current.revoked_at) {
      await RefreshSession.update({ revoked_at: new Date() }, { where: { family_id: current.family_id, revoked_at: null }, transaction });
      return null;
    }
    const familyExpiry = current.family_expires_at || current.expires_at;
    if (!familyExpiry || new Date(familyExpiry).getTime() <= Date.now()) {
      await RefreshSession.update({ revoked_at: new Date() }, { where: { family_id: current.family_id, revoked_at: null }, transaction });
      return null;
    }
    const [updated] = await RefreshSession.update(
      { consumed_at: new Date() },
      { where: { id: current.id, consumed_at: null, revoked_at: null }, transaction }
    );
    if (updated !== 1) {
      await RefreshSession.update({ revoked_at: new Date() }, { where: { family_id: current.family_id, revoked_at: null }, transaction });
      return null;
    }
    const nextRefreshToken = crypto.randomBytes(32).toString('base64url');
    await RefreshSession.create({
      family_id: current.family_id,
      user_id: current.user_id,
      user_type: current.user_type,
      token_hash: hashToken(nextRefreshToken),
      expires_at: familyExpiry,
      family_expires_at: familyExpiry
    }, { transaction });
    return {
      access_token: issueAccessToken(current.user_id, current.user_type, current.family_id),
      refresh_token: nextRefreshToken,
      token_type: 'bearer',
      expires_in: 900
    };
  });
}

async function revokeRefreshToken(rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length < 32 || rawToken.length > 200) return false;
  const current = await RefreshSession.findOne({ where: { token_hash: hashToken(rawToken) } });
  if (!current) return false;
  await RefreshSession.update({ revoked_at: new Date() }, { where: { family_id: current.family_id, revoked_at: null } });
  return true;
}

async function isSessionActive(sessionId, userId, userType) {
  if (!sessionId) return false;
  const session = await RefreshSession.findOne({
    where: { family_id: sessionId, user_id: userId, user_type: userType, revoked_at: null, consumed_at: null }
  });
  if (!session) return false;
  const familyExpiry = session.family_expires_at || session.expires_at;
  return Boolean(familyExpiry && new Date(familyExpiry).getTime() > Date.now());
}

module.exports = { createSession, rotateRefreshToken, revokeRefreshToken, isSessionActive, hashToken };
