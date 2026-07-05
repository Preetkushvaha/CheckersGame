const express     = require('express');
const router      = express.Router();
const User        = require('../models/User');
const PlayerStats = require('../models/PlayerStats');
const Game        = require('../models/Game');
const adminAuth   = require('../middleware/adminAuth');

// Dashboard stats
router.get('/dashboard', adminAuth, async (req, res) => {
    try {
        const today = new Date(); today.setHours(0, 0, 0, 0);

        const [totalPlayers, totalGames, gamesToday, newPlayersToday, pvpGames, pvaiGames] =
            await Promise.all([
                User.countDocuments({ role: 'player' }),
                Game.countDocuments(),
                Game.countDocuments({ createdAt: { $gte: today } }),
                User.countDocuments({ createdAt: { $gte: today }, role: 'player' }),
                Game.countDocuments({ mode: 'pvp' }),
                Game.countDocuments({ mode: 'pvai' })
            ]);

        const diffStats = await Game.aggregate([
            { $group: { _id: '$difficulty', count: { $sum: 1 } } }
        ]);

        res.json({ totalPlayers, totalGames, gamesToday, newPlayersToday, pvpGames, pvaiGames, diffStats });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// All players with stats
router.get('/players', adminAuth, async (req, res) => {
    try {
        const users = await User.find({ role: 'player' }).select('-password').sort({ createdAt: -1 });
        const allStats = await PlayerStats.find({ userId: { $in: users.map(u => u._id) } });

        const statsMap = {};
        allStats.forEach(s => { statsMap[s.userId.toString()] = s; });

        const result = users.map(u => ({
            id:        u._id,
            username:  u.username,
            email:     u.email,
            createdAt: u.createdAt,
            stats:     statsMap[u._id.toString()] || { wins: 0, losses: 0, draws: 0, totalGames: 0 }
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete player
router.delete('/players/:id', adminAuth, async (req, res) => {
    try {
        await Promise.all([
            User.findByIdAndDelete(req.params.id),
            PlayerStats.findOneAndDelete({ userId: req.params.id }),
            Game.deleteMany({ $or: [{ player1: req.params.id }, { player2: req.params.id }] })
        ]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Recent 50 games
router.get('/games', adminAuth, async (req, res) => {
    try {
        const games = await Game.find()
            .sort({ createdAt: -1 })
            .limit(50)
            .populate('player1', 'username')
            .populate('player2', 'username');
        res.json(games);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin login (for admin panel page)
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username, role: 'admin' });
        if (!user || !(await user.comparePassword(password)))
            return res.status(400).json({ error: 'Invalid admin credentials' });

        const jwt = require('jsonwebtoken');
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'checkers_mca_project_secret_2024', { expiresIn: '1d' });
        res.json({ token, username: user.username });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
