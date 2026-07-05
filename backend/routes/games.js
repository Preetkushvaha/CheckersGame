const express     = require('express');
const router      = express.Router();
const Game        = require('../models/Game');
const PlayerStats = require('../models/PlayerStats');
const auth        = require('../middleware/auth');

// Save game result
router.post('/result', auth, async (req, res) => {
    try {
        const { mode, difficulty, winner, duration, player2Id } = req.body;

        const game = await new Game({
            player1:    req.userId,
            player2:    player2Id || null,
            mode,
            difficulty: difficulty || 'none',
            winner,
            duration:   duration || 0
        }).save();

        // Update Player 1 stats
        const s1 = await PlayerStats.findOne({ userId: req.userId });
        if (s1) {
            s1.totalGames++;
            if (winner === 'player1') {
                s1.wins++;
                s1.winStreak++;
                if (s1.winStreak > s1.bestStreak) s1.bestStreak = s1.winStreak;
                if (difficulty === 'easy')   s1.easyWins++;
                if (difficulty === 'medium') s1.mediumWins++;
                if (difficulty === 'hard')   s1.hardWins++;
            } else if (winner === 'draw') {
                s1.draws++;
                s1.winStreak = 0;
            } else {
                s1.losses++;
                s1.winStreak = 0;
            }
            await s1.save();
        }

        // Update Player 2 stats (PvP only)
        if (player2Id) {
            const s2 = await PlayerStats.findOne({ userId: player2Id });
            if (s2) {
                s2.totalGames++;
                if (winner === 'player2') {
                    s2.wins++;
                    s2.winStreak++;
                    if (s2.winStreak > s2.bestStreak) s2.bestStreak = s2.winStreak;
                } else if (winner === 'draw') {
                    s2.draws++;
                    s2.winStreak = 0;
                } else {
                    s2.losses++;
                    s2.winStreak = 0;
                }
                await s2.save();
            }
        }

        res.json({ success: true, gameId: game._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// My last 20 games
router.get('/history', auth, async (req, res) => {
    try {
        const games = await Game.find({
            $or: [{ player1: req.userId }, { player2: req.userId }]
        })
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('player1', 'username')
            .populate('player2', 'username');

        res.json(games);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
