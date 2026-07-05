const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const JWT_SECRET = process.env.JWT_SECRET || 'checkers_mca_project_secret_2024';

module.exports = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer '))
        return res.status(401).json({ error: 'No token provided' });

    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        const user = await User.findById(decoded.userId);
        if (!user || user.role !== 'admin')
            return res.status(403).json({ error: 'Admin access required' });
        req.userId = decoded.userId;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
};
