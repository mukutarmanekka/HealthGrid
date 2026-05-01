const jwt = require('jsonwebtoken');
const { Doctor, Patient } = require('../models');

const getLoggedInUserId = async (req) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            return { id: decoded.sub, type: decoded.type };
        } catch (e) {
            return null;
        }
    }
    return null;
};

const requireAuth = async (req, res, next) => {
    try {
        const authData = await getLoggedInUserId(req);
        if (!authData) {
            return res.status(401).json({ detail: "Not authenticated" });
        }
        
        let user = null;
        if (authData.type === 'doctor') {
            user = await Doctor.findByPk(authData.id);
        } else {
            user = await Patient.findByPk(authData.id);
        }

        if (!user) {
            return res.status(401).json({ detail: "User not found" });
        }

        req.userId = authData.id;
        req.userType = authData.type;
        next();
    } catch (e) {
        return res.status(401).json({ detail: "Server Error during Authentication" });
    }
};

module.exports = { getLoggedInUserId, requireAuth };
