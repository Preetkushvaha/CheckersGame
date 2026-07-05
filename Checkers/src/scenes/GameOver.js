export class GameOver extends Phaser.Scene {
    constructor() {
        super('GameOver');
    }

    init(data) {
        this.winner     = data.winner;
        this.winnerName = data.winnerName;
        this.mode       = data.mode;
        this.difficulty = data.difficulty || 'none';
        this.duration   = data.duration   || 0;
    }

    create() {
        const W = 1280, H = 720;

        this.add.rectangle(W / 2, H / 2, W, H, 0x040218);

        // Subtle background grid
        const bg = this.add.graphics();
        const cs = 50;
        for (let r = 0; r < Math.ceil(H / cs); r++)
            for (let c = 0; c < Math.ceil(W / cs); c++)
                if ((r + c) % 2 === 0) { bg.fillStyle(0x080430, 1); bg.fillRect(c * cs, r * cs, cs, cs); }
        bg.setAlpha(0.5);

        const isDraw = this.winner === 0;

        // Panel
        const panel = this.add.graphics();
        panel.fillStyle(0x0A0630, 0.92);
        panel.fillRoundedRect(W / 2 - 260, 160, 520, 470, 18);
        const borderColor = isDraw ? 0xAA8800 : (this.winner === 1 ? 0x880000 : 0x444444);
        panel.lineStyle(2, borderColor, 0.9);
        panel.strokeRoundedRect(W / 2 - 260, 160, 520, 470, 18);

        // "GAME OVER"
        this.add.text(W / 2, 240, 'GAME OVER', {
            fontSize: '64px',
            color: '#FFFFFF',
            fontFamily: 'Arial Black, Arial',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        // Winner / draw announcement
        const announcementColor = isDraw ? '#FFCC44' : (this.winner === 1 ? '#FF6644' : '#BBBBBB');
        const announcementText  = isDraw ? "It's a Draw!" : `${this.winnerName} wins!`;
        this.add.text(W / 2, 330, announcementText, {
            fontSize: '36px',
            color: announcementColor,
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Draw reason for draws, or winner piece graphic for wins
        const pg = this.add.graphics();
        if (isDraw) {
            // Show both pieces side-by-side to represent a draw
            const leftX = W / 2 - 30, rightX = W / 2 + 30, py = 395;
            pg.fillStyle(0x000000, 0.3);
            pg.fillCircle(leftX + 2, py + 2, 18);
            pg.fillStyle(0xBB1A00); pg.fillCircle(leftX, py, 18);
            pg.fillStyle(0xFF5533, 0.6); pg.fillCircle(leftX - 5, py - 5, 7);
            pg.fillStyle(0x000000, 0.3);
            pg.fillCircle(rightX + 2, py + 2, 18);
            pg.fillStyle(0x1A1A1A); pg.fillCircle(rightX, py, 18);
            pg.fillStyle(0x4A4A4A, 0.6); pg.fillCircle(rightX - 5, py - 5, 7);
        } else {
            const px = W / 2, py = 395;
            pg.fillStyle(0x000000, 0.3);
            pg.fillCircle(px + 3, py + 3, 22);
            pg.fillStyle(this.winner === 1 ? 0xBB1A00 : 0x1A1A1A);
            pg.fillCircle(px, py, 22);
            pg.fillStyle(this.winner === 1 ? 0xFF5533 : 0x4A4A4A, 0.6);
            pg.fillCircle(px - 6, py - 6, 9);
        }

        // Duration
        if (this.duration > 0) {
            const mins = Math.floor(this.duration / 60);
            const secs = this.duration % 60;
            const durStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
            this.add.text(W / 2, 444, `Game duration: ${durStr}`, {
                fontSize: '14px', color: '#445544', fontFamily: 'Arial'
            }).setOrigin(0.5);
        }

        // Buttons
        this.createButton(W / 2, 476, 'Play Again', () => {
            this.scene.start('Game', { mode: this.mode, difficulty: this.difficulty });
        });

        this.createButton(W / 2, 538, '🏆 Leaderboard', () => {
            this.scene.start('Leaderboard');
        });

        this.createButton(W / 2, 600, 'Main Menu', () => {
            this.scene.start('Menu');
        });
    }

    createButton(x, y, label, callback) {
        const bg = this.add.rectangle(x, y, 260, 52, 0x1A1A2E)
            .setInteractive({ useHandCursor: true });
        const border = this.add.graphics();

        const drawBorder = (color) => {
            border.clear();
            border.lineStyle(2, color, 0.7);
            border.strokeRect(x - 130, y - 26, 260, 52);
        };
        drawBorder(0x333366);

        const text = this.add.text(x, y, label, {
            fontSize: '22px', color: '#CCCCCC', fontFamily: 'Arial'
        }).setOrigin(0.5);

        bg.on('pointerover', () => { bg.setFillStyle(0x2A2A5E); drawBorder(0x8888FF); text.setColor('#FFFFFF'); });
        bg.on('pointerout',  () => { bg.setFillStyle(0x1A1A2E); drawBorder(0x333366); text.setColor('#CCCCCC'); });
        bg.on('pointerdown', callback);
    }
}
