import { Boot }        from './scenes/Boot.js';
import { Menu }        from './scenes/Menu.js';
import { Game }        from './scenes/Game.js';
import { GameOver }    from './scenes/GameOver.js';
import { Leaderboard } from './scenes/Leaderboard.js';

const config = {
    type: Phaser.AUTO,
    title: 'Checkers',
    description: 'Classic Checkers with Minimax AI',
    parent: 'game-container',
    width: 1280,
    height: 720,
    backgroundColor: '#040218',
    pixelArt: false,
    scene: [Boot, Menu, Game, GameOver, Leaderboard],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
};

new Phaser.Game(config);
