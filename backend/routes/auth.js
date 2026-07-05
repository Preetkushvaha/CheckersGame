const express     = require('express');
const jwt         = require('jsonwebtoken');
const router      = express.Router();
const User        = require('../models/User');
const PlayerStats = require('../models/PlayerStats');
const auth        = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'checkers_mca_project_secret_2024';
const sign = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

// Register
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password)
            return res.status(400).json({ error: 'All fields are required' });

        const exists = await User.findOne({ $or: [{ email }, { username }] });
        if (exists)
            return res.status(400).json({ error: 'Username or email already taken' });

        const user = await new User({ username, email, password }).save();
        if (user.role === 'player') {
            await new PlayerStats({ userId: user._id }).save();
        }

        const token = sign(user._id);
        res.json({ token, user: { id: user._id, username: user.username, email: user.email, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password)
            return res.status(400).json({ error: 'Username and password required' });

        const user = await User.findOne({ username });
        if (!user || !(await user.comparePassword(password)))
            return res.status(400).json({ error: 'Invalid username or password' });

        const token = sign(user._id);
        res.json({ token, user: { id: user._id, username: user.username, email: user.email, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get current user + stats
router.get('/me', auth, async (req, res) => {
    try {
        const user  = await User.findById(req.userId).select('-password');
        const stats = await PlayerStats.findOne({ userId: req.userId });
        res.json({ user, stats });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
