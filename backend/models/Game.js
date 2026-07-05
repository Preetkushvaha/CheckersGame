const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
    player1:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    player2:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    mode:       { type: String, enum: ['pvp', 'pvai'], required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'none'], default: 'none' },
    winner:     { type: String, enum: ['player1', 'player2', 'computer', 'draw'], required: true },
    duration:   { type: Number, default: 0 },   // seconds
    createdAt:  { type: Date, default: Date.now }
});

module.exports = mongoose.model('Game', gameSchema);
