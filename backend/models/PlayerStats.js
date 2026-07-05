const mongoose = require('mongoose');

const playerStatsSchema = new mongoose.Schema({
    userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    wins:        { type: Number, default: 0 },
    losses:      { type: Number, default: 0 },
    draws:       { type: Number, default: 0 },
    totalGames:  { type: Number, default: 0 },
    winStreak:   { type: Number, default: 0 },
    bestStreak:  { type: Number, default: 0 },
    easyWins:    { type: Number, default: 0 },
    mediumWins:  { type: Number, default: 0 },
    hardWins:    { type: Number, default: 0 }
});

module.exports = mongoose.model('PlayerStats', playerStatsSchema);
