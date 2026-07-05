const express     = require('express');
const router      = express.Router();
const PlayerStats = require('../models/PlayerStats');
const auth        = require('../middleware/auth');

// Top 10 leaderboard (players only, no admins)
router.get('/leaderboard', async (req, res) => {
    try {
        const stats = await PlayerStats.find()
            .sort({ wins: -1 })
            .limit(10)
            .populate('userId', 'username createdAt role');

        const leaderboard = stats
            .filter(s => s.userId && s.userId.role === 'player')
            .map((s, i) => ({
                rank:       i + 1,
                username:   s.userId.username,
                wins:       s.wins,
                losses:     s.losses,
                draws:      s.draws,
                totalGames: s.totalGames,
                winRate:    s.totalGames > 0 ? Math.round((s.wins / s.totalGames) * 100) : 0,
                bestStreak: s.bestStreak
            }));

        res.json(leaderboard);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// My stats
router.get('/me/stats', auth, async (req, res) => {
    try {
        const stats = await PlayerStats.findOne({ userId: req.userId });
        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
