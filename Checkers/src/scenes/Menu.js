import { getUser, clearAuth } from '../api.js';

export class Menu extends Phaser.Scene {
    constructor() {
        super('Menu');
    }

    create() {
        const W = 1280, H = 720;
        const user = getUser();

        this.add.rectangle(W / 2, H / 2, W, H, 0x040218);

        // Decorative checkerboard background
        const bg = this.add.graphics();
        const cs = 50;
        for (let r = 0; r < Math.ceil(H / cs); r++)
            for (let c = 0; c < Math.ceil(W / cs); c++)
                if ((r + c) % 2 === 0) { bg.fillStyle(0x080430, 1); bg.fillRect(c * cs, r * cs, cs, cs); }
        bg.setAlpha(0.6);

        // Center panel
        const panel = this.add.graphics();
        panel.fillStyle(0x0A0630, 0.9);
        panel.fillRoundedRect(W / 2 - 220, 100, 440, 520, 16);
        panel.lineStyle(2, 0x440000, 0.8);
        panel.strokeRoundedRect(W / 2 - 220, 100, 440, 520, 16);

        // Title
        this.add.text(W / 2, 190, 'CHECKERS', {
            fontSize: '72px', color: '#CC2200',
            fontFamily: 'Arial Black, Arial', fontStyle: 'bold',
            stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(W / 2, 268, 'Classic Board Game', {
            fontSize: '18px', color: '#886655', fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Divider
        const div = this.add.graphics();
        div.lineStyle(1, 0x440000, 0.5);
        div.lineBetween(W / 2 - 180, 292, W / 2 + 180, 292);

        // Player name badge
        if (user) {
            const badgeBg = this.add.graphics();
            badgeBg.fillStyle(0x110830, 1);
            badgeBg.fillRoundedRect(W / 2 - 100, 302, 200, 28, 8);
            this.add.text(W / 2, 316, `👤  ${user.username}`, {
                fontSize: '13px', color: '#887766', fontFamily: 'Arial'
            }).setOrigin(0.5);
        }

        // === MAIN BUTTONS ===
        this.mainGroup = [];
        this.mainGroup.push(...this.createButton(W / 2, 390, '2 Player Game', '#4488FF', 0x112255, () => {
            this.scene.start('Game', { mode: 'pvp' });
        }));
        this.mainGroup.push(...this.createButton(W / 2, 462, 'vs Computer', '#FF5533', 0x331100, () => {
            this.showDifficulty();
        }));

        // Divider before leaderboard
        this.lbDivider = this.add.graphics();
        this.lbDivider.lineStyle(1, 0x220000, 0.4);
        this.lbDivider.lineBetween(W / 2 - 160, 508, W / 2 + 160, 508);

        // Leaderboard button (inside panel)
        this.lbBtn = this.add.text(W / 2, 535, '🏆  Leaderboard', {
            fontSize: '16px', color: '#665522', fontFamily: 'Arial', fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.lbBtn.on('pointerover',  () => this.lbBtn.setColor('#FFCC44'));
        this.lbBtn.on('pointerout',   () => this.lbBtn.setColor('#665522'));
        this.lbBtn.on('pointerdown',  () => this.scene.start('Leaderboard'));

        // Footer
        this.footerText = this.add.text(W / 2, 578, 'AI powered by Minimax + Alpha-Beta Pruning', {
            fontSize: '12px', color: '#332222', fontFamily: 'Arial'
        }).setOrigin(0.5);

        // === DIFFICULTY BUTTONS (hidden initially) ===
        this.diffLabel = this.add.text(W / 2, 330, 'Select Difficulty', {
            fontSize: '18px', color: '#666666', fontFamily: 'Arial'
        }).setOrigin(0.5).setVisible(false);

        this.diffGroup = [];
        this.diffGroup.push(...this.createButton(W / 2, 395, 'Easy',   '#44DD77', 0x0D2211, () => {
            this.scene.start('Game', { mode: 'pvai', difficulty: 'easy' });
        }));
        this.diffGroup.push(...this.createButton(W / 2, 463, 'Medium', '#FFCC44', 0x221A00, () => {
            this.scene.start('Game', { mode: 'pvai', difficulty: 'medium' });
        }));
        this.diffGroup.push(...this.createButton(W / 2, 531, 'Hard',   '#FF4444', 0x220000, () => {
            this.scene.start('Game', { mode: 'pvai', difficulty: 'hard' });
        }));
        this.diffGroup.forEach(o => o.setVisible(false));

        // Back button
        this.backBtnBg = this.add.rectangle(W / 2, 590, 180, 36, 0x111133)
            .setInteractive({ useHandCursor: true }).setVisible(false);
        this.backBtnBorder = this.add.graphics().setVisible(false);
        this.backBtnBorder.lineStyle(1, 0x333366, 0.8);
        this.backBtnBorder.strokeRect(W / 2 - 90, 572, 180, 36);
        this.backBtn = this.add.text(W / 2, 590, '← Back', {
            fontSize: '16px', color: '#7777AA', fontFamily: 'Arial'
        }).setOrigin(0.5).setVisible(false);
        this.backBtnBg.on('pointerover',  () => { this.backBtnBg.setFillStyle(0x222255); this.backBtn.setColor('#FFFFFF'); });
        this.backBtnBg.on('pointerout',   () => { this.backBtnBg.setFillStyle(0x111133); this.backBtn.setColor('#7777AA'); });
        this.backBtnBg.on('pointerdown',  () => this.showMain());

        // Top-right logout
        const logoutBtn = this.add.text(W - 20, 18, 'Logout', {
            fontSize: '14px', color: '#3A3A4A', fontFamily: 'Arial'
        }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
        logoutBtn.on('pointerover',  () => logoutBtn.setColor('#FF4444'));
        logoutBtn.on('pointerout',   () => logoutBtn.setColor('#3A3A4A'));
        logoutBtn.on('pointerdown',  () => { clearAuth(); window.location.href = '/login.html'; });

        // Decorative pieces
        const positions = [
            { x: 140, y: 200, color: 0xCC2200 }, { x: 140, y: 280, color: 0x222222 },
            { x: 1140, y: 200, color: 0x222222 }, { x: 1140, y: 280, color: 0xCC2200 },
            { x: 140, y: 460, color: 0x222222 }, { x: 1140, y: 460, color: 0xCC2200 },
        ];
        const dg = this.add.graphics();
        for (const p of positions) {
            dg.fillStyle(0x000000, 0.3); dg.fillCircle(p.x + 3, p.y + 3, 26);
            dg.fillStyle(p.color);       dg.fillCircle(p.x, p.y, 26);
            dg.fillStyle(p.color === 0xCC2200 ? 0xFF4422 : 0x555555);
            dg.fillCircle(p.x - 7, p.y - 7, 12);
        }
    }

    showDifficulty() {
        this.mainGroup.forEach(o => o.setVisible(false));
        this.lbBtn.setVisible(false);
        this.lbDivider.setVisible(false);
        this.footerText.setVisible(false);
        this.diffLabel.setVisible(true);
        this.diffGroup.forEach(o => o.setVisible(true));
        this.backBtn.setVisible(true);
        this.backBtnBg.setVisible(true);
        this.backBtnBorder.setVisible(true);
    }

    showMain() {
        this.diffGroup.forEach(o => o.setVisible(false));
        this.diffLabel.setVisible(false);
        this.backBtn.setVisible(false);
        this.backBtnBg.setVisible(false);
        this.backBtnBorder.setVisible(false);
        this.mainGroup.forEach(o => o.setVisible(true));
        this.lbBtn.setVisible(true);
        this.lbDivider.setVisible(true);
        this.footerText.setVisible(true);
    }

    createButton(x, y, label, textColor, bgColor, callback) {
        const bg = this.add.rectangle(x, y, 300, 58, bgColor)
            .setInteractive({ useHandCursor: true });
        const border = this.add.graphics();
        const drawBorder = (color) => {
            border.clear();
            border.lineStyle(2, color, 0.8);
            border.strokeRect(x - 150, y - 29, 300, 58);
        };
        drawBorder(0x333333);
        const text = this.add.text(x, y, label, {
            fontSize: '22px', color: textColor, fontFamily: 'Arial', fontStyle: 'bold'
        }).setOrigin(0.5);
        bg.on('pointerover', () => { bg.setAlpha(1.4); drawBorder(0xFFFFFF); text.setScale(1.05); });
        bg.on('pointerout',  () => { bg.setAlpha(1);   drawBorder(0x333333); text.setScale(1); });
        bg.on('pointerdown', callback);
        return [bg, border, text];
    }
}
