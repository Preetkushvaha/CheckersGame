import { api, getUser } from '../api.js';

export class Leaderboard extends Phaser.Scene {
    constructor() { super('Leaderboard'); }

    async create() {
        const W = 1280, H = 720;
        this.add.rectangle(W / 2, H / 2, W, H, 0x040218);

        // Background grid
        const bg = this.add.graphics();
        for (let r = 0; r < 15; r++)
            for (let c = 0; c < 26; c++)
                if ((r + c) % 2 === 0) { bg.fillStyle(0x080430, 1); bg.fillRect(c * 50, r * 50, 50, 50); }
        bg.setAlpha(0.4);

        // Panel  (x: 160 → 1120, width: 960)
        const PX = 160, PW = 960, PY = 55, PH = 610;
        const panel = this.add.graphics();
        panel.fillStyle(0x0a0630, 0.92);
        panel.fillRoundedRect(PX, PY, PW, PH, 14);
        panel.lineStyle(2, 0x440000, 0.7);
        panel.strokeRoundedRect(PX, PY, PW, PH, 14);

        // Title
        this.add.text(W / 2, 108, '🏆  LEADERBOARD', {
            fontSize: '34px', color: '#FFCC44',
            fontFamily: 'Arial Black, Arial', fontStyle: 'bold',
            stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5);

        // Logged in as
        const user = getUser();
        const myName = user ? user.username : '';
        this.add.text(W / 2, 150, `Logged in as:  ${myName}`, {
            fontSize: '13px', color: '#445544', fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Divider below title
        const divT = this.add.graphics();
        divT.lineStyle(1, 0x220a00, 0.6);
        divT.lineBetween(PX + 30, 168, PX + PW - 30, 168);

        // Column layout — evenly spaced inside panel
        // Panel usable: x=190 to x=1090 = 900px
        const cols  = [210,  370,  520,  610,  700,  790,  875,  975];
        const heads = ['Rank','Player','Wins','Losses','Draws','Games','Win %','Streak'];

        // Header background
        const hdrBg = this.add.graphics();
        hdrBg.fillStyle(0x0d0838, 1);
        hdrBg.fillRect(PX + 10, 175, PW - 20, 34);

        heads.forEach((h, i) => {
            this.add.text(cols[i], 192, h, {
                fontSize: '12px', color: '#667788',
                fontFamily: 'Arial', fontStyle: 'bold'
            }).setOrigin(0.5);
        });

        // Divider below headers
        const divH = this.add.graphics();
        divH.lineStyle(1, 0x1a0a30, 1);
        divH.lineBetween(PX + 10, 209, PX + PW - 10, 209);

        // Loading text
        const loadingText = this.add.text(W / 2, 390, 'Loading…', {
            fontSize: '18px', color: '#333', fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Fetch
        try {
            const board = await api.leaderboard();
            loadingText.destroy();
            this.drawRows(board, cols, myName, PX, PW);
        } catch {
            loadingText.setText('Could not load leaderboard.\nMake sure the backend is running.').setColor('#ff4444');
        }

        // Back button
        const backBg = this.add.rectangle(W / 2, 626, 220, 42, 0x0e0828)
            .setInteractive({ useHandCursor: true });
        const backBorder = this.add.graphics();
        const drawBB = (c) => { backBorder.clear(); backBorder.lineStyle(1, c, 0.8); backBorder.strokeRect(W/2 - 110, 605, 220, 42); };
        drawBB(0x2a2060);
        const backText = this.add.text(W / 2, 626, '← Back to Menu', {
            fontSize: '15px', color: '#6666AA', fontFamily: 'Arial'
        }).setOrigin(0.5);
        backBg.on('pointerover',  () => { backBg.setFillStyle(0x1a1050); drawBB(0x7777FF); backText.setColor('#FFFFFF'); });
        backBg.on('pointerout',   () => { backBg.setFillStyle(0x0e0828); drawBB(0x2a2060); backText.setColor('#6666AA'); });
        backBg.on('pointerdown',  () => this.scene.start('Menu'));
    }

    drawRows(board, cols, myName, PX, PW) {
        const medals = ['🥇', '🥈', '🥉'];
        const rankColors = ['#FFD700', '#C0C0C0', '#CD7F32'];

        if (board.length === 0) {
            this.add.text(640, 390, 'No players yet. Be the first to play!', {
                fontSize: '18px', color: '#333', fontFamily: 'Arial'
            }).setOrigin(0.5);
            return;
        }

        board.forEach((p, i) => {
            const y = 232 + i * 40;
            const isMe = p.username === myName;

            // Row highlight for current user
            if (isMe) {
                const hl = this.add.graphics();
                hl.fillStyle(0x1a0a40, 0.5);
                hl.fillRect(PX + 10, y - 14, PW - 20, 34);
            }

            // Alternating subtle row bg
            if (i % 2 === 1) {
                const rowBg = this.add.graphics();
                rowBg.fillStyle(0x080320, 0.4);
                rowBg.fillRect(PX + 10, y - 14, PW - 20, 34);
            }

            const rankLabel = i < 3 ? medals[i] : `#${p.rank}`;
            const rankColor = i < 3 ? rankColors[i] : '#445566';

            this.add.text(cols[0], y, rankLabel,          { fontSize:'15px', color: rankColor,                                    fontFamily:'Arial', fontStyle:'bold'}).setOrigin(0.5);
            this.add.text(cols[1], y, p.username,         { fontSize:'15px', color: isMe ? '#FF6644' : '#CCCCCC',                fontFamily:'Arial', fontStyle: isMe ? 'bold' : 'normal'}).setOrigin(0.5);
            this.add.text(cols[2], y, String(p.wins),     { fontSize:'15px', color:'#44DD77',  fontFamily:'Arial', fontStyle:'bold'}).setOrigin(0.5);
            this.add.text(cols[3], y, String(p.losses),   { fontSize:'15px', color:'#DD4444',  fontFamily:'Arial'}).setOrigin(0.5);
            this.add.text(cols[4], y, String(p.draws),    { fontSize:'15px', color:'#DDAA44',  fontFamily:'Arial'}).setOrigin(0.5);
            this.add.text(cols[5], y, String(p.totalGames),{ fontSize:'15px', color:'#778899', fontFamily:'Arial'}).setOrigin(0.5);
            this.add.text(cols[6], y, `${p.winRate}%`,    { fontSize:'15px', color:'#88AAFF',  fontFamily:'Arial'}).setOrigin(0.5);
            this.add.text(cols[7], y, `🔥 ${p.bestStreak}`,{ fontSize:'14px', color:'#FF8844', fontFamily:'Arial'}).setOrigin(0.5);
        });
    }
}
