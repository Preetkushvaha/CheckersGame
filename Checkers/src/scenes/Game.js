import { api, getUser } from '../api.js';

// Board constants
const CELL = 70;
const COLS = 8;
const ROWS = 8;
const BW = CELL * COLS;   // 560
const BH = CELL * ROWS;   // 560
const BX = (1280 - BW) / 2; // 360
const BY = (720 - BH) / 2;  // 80

// Piece values
const EMPTY = 0;
const P1 = 1;    // Red — human, starts bottom (rows 5-7), moves up
const P2 = 2;    // Black — opponent, starts top (rows 0-2), moves down
const P1K = 3;   // Red king
const P2K = 4;   // Black king

// ─── Board utilities ───────────────────────────────────────────────────────

function cloneBoard(board) {
    return board.map(row => [...row]);
}

function onBoard(r, c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

function getPlayer(piece) {
    if (piece === P1 || piece === P1K) return 1;
    if (piece === P2 || piece === P2K) return 2;
    return 0;
}

function isKingPiece(piece) {
    return piece === P1K || piece === P2K;
}

function getDirs(piece) {
    if (piece === P1)  return [[-1, -1], [-1, 1]];
    if (piece === P2)  return [[1, -1], [1, 1]];
    return [[-1, -1], [-1, 1], [1, -1], [1, 1]]; // kings
}

function applyMove(board, move) {
    const nb = cloneBoard(board);
    const piece = nb[move.fromRow][move.fromCol];
    nb[move.fromRow][move.fromCol] = EMPTY;
    for (const cap of move.captured) {
        nb[cap.row][cap.col] = EMPTY;
    }
    let dest = piece;
    if (piece === P1 && move.toRow === 0)  dest = P1K;
    if (piece === P2 && move.toRow === 7)  dest = P2K;
    nb[move.toRow][move.toCol] = dest;
    return nb;
}

// ─── Game Scene ────────────────────────────────────────────────────────────

export class Game extends Phaser.Scene {
    constructor() {
        super('Game');
    }

    init(data) {
        this.mode       = data.mode       || 'pvp';
        this.difficulty = data.difficulty || 'medium';
    }

    create() {
        this.board = this.buildBoard();
        this.currentPlayer = 1;
        this.selected = null;
        this.validMoves = [];
        this.mandatoryPieces = [];
        this.gameOver = false;
        this.aiThinking = false;
        this.movesSinceCapture = 0;
        this.positionHistory = {};
        this.gameStartTime = Date.now();

        // Render layers (order = z-depth)
        this.add.rectangle(640, 360, 1280, 720, 0x040218);
        this.boardGfx = this.add.graphics();
        this.pieceGfx = this.add.graphics();
        this.hlGfx    = this.add.graphics();

        this.renderBoard();
        this.renderPieces();
        this.renderPanels();

        // Text
        this.turnText = this.add.text(640, 44, '', {
            fontSize: '22px', color: '#FFFFFF', fontFamily: 'Arial',
            fontStyle: 'bold', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.statusText = this.add.text(640, 694, '', {
            fontSize: '16px', color: '#FFAA44', fontFamily: 'Arial'
        }).setOrigin(0.5);

        // Piece count texts (updated each move)
        this.p1CountText = this.add.text(180, 395, '', {
            fontSize: '18px', color: '#FF6644', fontFamily: 'Arial', align: 'center'
        }).setOrigin(0.5);
        this.p2CountText = this.add.text(1100, 395, '', {
            fontSize: '18px', color: '#AAAAAA', fontFamily: 'Arial', align: 'center'
        }).setOrigin(0.5);

        this.updateCounts();
        this.updateTurnText();
        this.computeMandatory();
        this.recordPosition();

        // Click handler
        this.input.on('pointerdown', (ptr) => {
            if (!this.gameOver && !this.aiThinking) {
                this.handleClick(ptr.x, ptr.y);
            }
        });

        // Menu button
        const menuBtn = this.add.text(18, 18, '← Menu', {
            fontSize: '17px', color: '#666666', fontFamily: 'Arial'
        }).setInteractive({ useHandCursor: true });
        menuBtn.on('pointerover',  () => menuBtn.setColor('#FFFFFF'));
        menuBtn.on('pointerout',   () => menuBtn.setColor('#666666'));
        menuBtn.on('pointerdown',  () => this.scene.start('Menu'));
    }

    // ── Board initialisation ────────────────────────────────────────────────

    buildBoard() {
        const b = Array.from({ length: 8 }, () => new Array(8).fill(EMPTY));
        for (let r = 0; r < 3; r++)
            for (let c = 0; c < 8; c++)
                if ((r + c) % 2 === 1) b[r][c] = P2;
        for (let r = 5; r < 8; r++)
            for (let c = 0; c < 8; c++)
                if ((r + c) % 2 === 1) b[r][c] = P1;
        return b;
    }

    // ── Rendering ───────────────────────────────────────────────────────────

    renderBoard() {
        const g = this.boardGfx;
        g.clear();

        // Frame
        g.fillStyle(0x3D1A00);
        g.fillRect(BX - 10, BY - 10, BW + 20, BH + 20);

        // Squares
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                g.fillStyle((r + c) % 2 === 0 ? 0xF0D9B5 : 0xB58863);
                g.fillRect(BX + c * CELL, BY + r * CELL, CELL, CELL);
            }
        }

        // Coordinate labels (created as text once)
        if (!this.labelsCreated) {
            this.labelsCreated = true;
            for (let i = 0; i < 8; i++) {
                this.add.text(BX + i * CELL + CELL / 2, BY + BH + 14,
                    String.fromCharCode(65 + i),
                    { fontSize: '13px', color: '#666666', fontFamily: 'Arial' }
                ).setOrigin(0.5, 0);

                this.add.text(BX - 14, BY + i * CELL + CELL / 2,
                    String(8 - i),
                    { fontSize: '13px', color: '#666666', fontFamily: 'Arial' }
                ).setOrigin(0.5);
            }
        }
    }

    renderPieces() {
        const g = this.pieceGfx;
        g.clear();

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const piece = this.board[r][c];
                if (piece === EMPTY) continue;

                const px = BX + c * CELL + CELL / 2;
                const py = BY + r * CELL + CELL / 2;
                const rad = 27;
                const isRed = piece === P1 || piece === P1K;
                const king  = isKingPiece(piece);

                // Shadow
                g.fillStyle(0x000000, 0.35);
                g.fillCircle(px + 3, py + 3, rad);

                // Body
                g.fillStyle(isRed ? 0xBB1A00 : 0x1A1A1A);
                g.fillCircle(px, py, rad);

                // Rim highlight
                g.lineStyle(2, isRed ? 0xFF5533 : 0x444444, 0.8);
                g.strokeCircle(px, py, rad - 1);

                // Inner sheen
                g.fillStyle(isRed ? 0xFF5533 : 0x4A4A4A, 0.6);
                g.fillCircle(px - 7, py - 7, 11);

                // King crown: gold ring + centre dot
                if (king) {
                    g.lineStyle(3, 0xFFD700, 1);
                    g.strokeCircle(px, py, 15);
                    g.fillStyle(0xFFD700);
                    g.fillCircle(px, py, 5);
                }
            }
        }
    }

    renderHighlights() {
        const g = this.hlGfx;
        g.clear();

        // Selected square
        if (this.selected) {
            const { row, col } = this.selected;
            g.lineStyle(4, 0xFFFF00, 1);
            g.strokeRect(BX + col * CELL + 2, BY + row * CELL + 2, CELL - 4, CELL - 4);
        }

        // Valid move targets
        for (const mv of this.validMoves) {
            const px = BX + mv.toCol * CELL + CELL / 2;
            const py = BY + mv.toRow * CELL + CELL / 2;
            const hasCapture = mv.captured.length > 0;
            g.fillStyle(hasCapture ? 0xFF7700 : 0x33BB33, 0.75);
            g.fillCircle(px, py, 13);
        }

        // Mandatory capture pieces (orange outline when no piece selected)
        if (!this.selected) {
            for (const { row, col } of this.mandatoryPieces) {
                g.lineStyle(3, 0xFF7700, 0.85);
                g.strokeRect(BX + col * CELL + 2, BY + row * CELL + 2, CELL - 4, CELL - 4);
            }
        }
    }

    renderPanels() {
        const pg = this.add.graphics();

        // Panel backgrounds
        pg.fillStyle(0x080425, 0.7);
        pg.fillRoundedRect(20, 150, 320, 420, 10);
        pg.fillRoundedRect(940, 150, 320, 420, 10);

        pg.lineStyle(1, 0x330000, 0.5);
        pg.strokeRoundedRect(20, 150, 320, 420, 10);
        pg.strokeRoundedRect(940, 150, 320, 420, 10);

        // P1 sample piece
        pg.fillStyle(0x000000, 0.3);
        pg.fillCircle(183, 263, 27);
        pg.fillStyle(0xBB1A00);
        pg.fillCircle(180, 260, 27);
        pg.fillStyle(0xFF5533, 0.6);
        pg.fillCircle(173, 253, 11);

        // P2 sample piece
        pg.fillStyle(0x000000, 0.3);
        pg.fillCircle(1103, 263, 27);
        pg.fillStyle(0x1A1A1A);
        pg.fillCircle(1100, 260, 27);
        pg.fillStyle(0x4A4A4A, 0.6);
        pg.fillCircle(1093, 253, 11);

        // Labels
        this.add.text(180, 175, 'PLAYER 1', {
            fontSize: '18px', color: '#FF5533', fontFamily: 'Arial', fontStyle: 'bold'
        }).setOrigin(0.5);
        this.add.text(180, 200, 'Red', {
            fontSize: '14px', color: '#884433', fontFamily: 'Arial'
        }).setOrigin(0.5);

        const p2Name = this.mode === 'pvai' ? 'COMPUTER' : 'PLAYER 2';
        this.add.text(1100, 175, p2Name, {
            fontSize: '18px', color: '#AAAAAA', fontFamily: 'Arial', fontStyle: 'bold'
        }).setOrigin(0.5);
        const p2Sub = this.mode === 'pvai'
            ? ({ easy: 'Easy', medium: 'Medium', hard: 'Hard' })[this.difficulty]
            : 'Black';
        const subColor = this.mode === 'pvai'
            ? ({ easy: '#44DD77', medium: '#FFCC44', hard: '#FF4444' })[this.difficulty]
            : '#666666';
        this.add.text(1100, 200, p2Sub, {
            fontSize: '14px', color: subColor, fontFamily: 'Arial', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Dividers
        pg.lineStyle(1, 0x222222);
        pg.lineBetween(40, 300, 320, 300);
        pg.lineBetween(960, 300, 1240, 300);

        // Labels for counts area
        this.add.text(180, 315, 'Pieces', {
            fontSize: '13px', color: '#555555', fontFamily: 'Arial'
        }).setOrigin(0.5);
        this.add.text(1100, 315, 'Pieces', {
            fontSize: '13px', color: '#555555', fontFamily: 'Arial'
        }).setOrigin(0.5);
    }

    updateCounts() {
        let p1 = 0, p2 = 0, p1k = 0, p2k = 0;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const p = this.board[r][c];
                if (p === P1)  { p1++; }
                else if (p === P1K) { p1++; p1k++; }
                else if (p === P2)  { p2++; }
                else if (p === P2K) { p2++; p2k++; }
            }
        }
        this.p1CountText.setText(`${p1} pieces  (${p1k} kings)`);
        this.p2CountText.setText(`${p2} pieces  (${p2k} kings)`);
    }

    updateTurnText() {
        if (this.gameOver) return;
        if (this.aiThinking) {
            this.turnText.setText('Computer is thinking…');
            this.turnText.setColor('#FFAA44');
        } else if (this.currentPlayer === 1) {
            this.turnText.setText("Player 1's Turn  (Red)");
            this.turnText.setColor('#FF6644');
        } else {
            const name = this.mode === 'pvai' ? "Computer's Turn  (Black)" : "Player 2's Turn  (Black)";
            this.turnText.setText(name);
            this.turnText.setColor('#AAAAAA');
        }
    }

    // ── Input handling ──────────────────────────────────────────────────────

    handleClick(x, y) {
        const col = Math.floor((x - BX) / CELL);
        const row = Math.floor((y - BY) / CELL);
        if (!onBoard(row, col)) return;
        if ((row + col) % 2 === 0) return; // light square

        const piece = this.board[row][col];
        const clickedOwner = getPlayer(piece);

        if (this.selected) {
            // Try to execute a move
            const mv = this.validMoves.find(m => m.toRow === row && m.toCol === col);
            if (mv) {
                this.executeMove(mv);
                return;
            }
            // Re-select own piece
            if (clickedOwner === this.currentPlayer) {
                this.selectPiece(row, col);
                return;
            }
            // Deselect
            this.selected = null;
            this.validMoves = [];
            this.renderHighlights();
        } else {
            if (clickedOwner === this.currentPlayer) {
                this.selectPiece(row, col);
            }
        }
    }

    selectPiece(row, col) {
        this.selected = { row, col };

        // Captures are optional — show both captures and simple moves
        const captures = this.getMandatoryCaptures(this.board, this.currentPlayer)
            .filter(m => m.fromRow === row && m.fromCol === col);
        const simple = this.getSimpleMoves(this.board, row, col);

        // Captures listed first so they appear highlighted in orange
        this.validMoves = [...captures, ...simple];

        this.statusText.setText('');
        this.renderHighlights();
    }

    // ── Move execution ──────────────────────────────────────────────────────

    executeMove(move) {
        this.selected = null;

        // Track irreversible events for draw rules
        const origPiece = this.board[move.fromRow][move.fromCol];
        const hadCapture = move.captured.length > 0;
        const hadPromotion = (origPiece === P1 && move.toRow === 0) ||
                             (origPiece === P2 && move.toRow === 7);

        this.board = applyMove(this.board, move);

        if (hadCapture || hadPromotion) {
            // Irreversible move — reset both draw counters
            this.movesSinceCapture = 0;
            this.positionHistory = {};
        } else {
            this.movesSinceCapture++;
        }

        this.renderPieces();
        this.updateCounts();

        const winner = this.detectWinner();
        if (winner !== null) {
            this.endGame(winner);
            return;
        }

        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
        this.validMoves = [];

        // 40-move draw rule (80 half-moves = 40 full moves per player)
        if (this.movesSinceCapture >= 80) {
            this.endGame(0);
            return;
        }

        // Three-fold repetition draw
        if (this.recordPosition() >= 3) {
            this.endGame(0);
            return;
        }

        // Check if next player has any moves at all
        const nextMoves = this.getAllMoves(this.board, this.currentPlayer);
        if (nextMoves.length === 0) {
            // Opponent cannot move — the one who just moved wins
            this.endGame(this.currentPlayer === 1 ? 2 : 1);
            return;
        }

        this.computeMandatory();
        this.renderHighlights();
        this.updateTurnText();

        if (this.mode === 'pvai' && this.currentPlayer === 2) {
            this.aiThinking = true;
            this.updateTurnText();
            this.time.delayedCall(600, () => this.doAiTurn());
        }
    }

    boardStateKey() {
        return this.board.map(row => row.join(',')).join('|') + ':' + this.currentPlayer;
    }

    recordPosition() {
        const key = this.boardStateKey();
        this.positionHistory[key] = (this.positionHistory[key] || 0) + 1;
        return this.positionHistory[key];
    }

    computeMandatory() {
        const caps = this.getMandatoryCaptures(this.board, this.currentPlayer);
        const seen = new Set();
        this.mandatoryPieces = [];
        for (const m of caps) {
            const key = `${m.fromRow},${m.fromCol}`;
            if (!seen.has(key)) {
                seen.add(key);
                this.mandatoryPieces.push({ row: m.fromRow, col: m.fromCol });
            }
        }
    }

    // ── Move generation ─────────────────────────────────────────────────────

    getMandatoryCaptures(board, player) {
        const result = [];
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (getPlayer(board[r][c]) !== player) continue;
                const seqs = this.findCaptures(board, r, c, []);
                for (const seq of seqs) {
                    result.push({
                        fromRow: r, fromCol: c,
                        toRow: seq.endRow, toCol: seq.endCol,
                        captured: seq.captured
                    });
                }
            }
        }
        return result;
    }

    // Recursive capture-chain finder (returns chains starting from row,col)
    findCaptures(board, row, col, capturedSoFar) {
        const piece = board[row][col];
        const player = getPlayer(piece);
        const king = isKingPiece(piece);
        const promRow = player === 1 ? 0 : 7;

        // Stop multi-jump when a non-king lands on the promotion row mid-chain
        if (capturedSoFar.length > 0 && !king && row === promRow) return [];

        const dirs = getDirs(piece);
        const results = [];

        for (const [dr, dc] of dirs) {
            const midR = row + dr, midC = col + dc;
            const toR  = row + 2 * dr, toC = col + 2 * dc;

            if (!onBoard(midR, midC) || !onBoard(toR, toC)) continue;

            const midPiece = board[midR][midC];
            if (midPiece === EMPTY) continue;
            if (getPlayer(midPiece) !== (player === 1 ? 2 : 1)) continue;
            if (capturedSoFar.some(cp => cp.row === midR && cp.col === midC)) continue;
            if (board[toR][toC] !== EMPTY) continue;

            const newCaptured = [...capturedSoFar, { row: midR, col: midC }];

            // Simulate jump on a fresh clone for the recursive call
            const nb = cloneBoard(board);
            nb[row][col] = EMPTY;
            nb[midR][midC] = EMPTY;
            nb[toR][toC] = piece;

            const further = this.findCaptures(nb, toR, toC, newCaptured);

            if (further.length === 0) {
                results.push({ endRow: toR, endCol: toC, captured: newCaptured });
            } else {
                results.push(...further);
            }
        }

        return results;
    }

    getSimpleMoves(board, row, col) {
        const piece = board[row][col];
        const moves = [];
        for (const [dr, dc] of getDirs(piece)) {
            const toR = row + dr, toC = col + dc;
            if (onBoard(toR, toC) && board[toR][toC] === EMPTY) {
                moves.push({ fromRow: row, fromCol: col, toRow: toR, toCol: toC, captured: [] });
            }
        }
        return moves;
    }

    getAllMoves(board, player) {
        const caps = this.getMandatoryCaptures(board, player);
        const moves = [];
        for (let r = 0; r < ROWS; r++)
            for (let c = 0; c < COLS; c++)
                if (getPlayer(board[r][c]) === player)
                    moves.push(...this.getSimpleMoves(board, r, c));
        // Captures first (preferred by AI), then simple moves
        return [...caps, ...moves];
    }

    // ── Win detection ────────────────────────────────────────────────────────

    detectWinner() {
        let p1 = 0, p2 = 0;
        for (let r = 0; r < ROWS; r++)
            for (let c = 0; c < COLS; c++) {
                const p = this.board[r][c];
                if (p === P1 || p === P1K) p1++;
                else if (p === P2 || p === P2K) p2++;
            }
        if (p1 === 0) return 2;
        if (p2 === 0) return 1;
        return null;
    }

    endGame(winner) {
        this.gameOver = true;
        this.hlGfx.clear();
        const duration = Math.floor((Date.now() - this.gameStartTime) / 1000);

        let winnerName;
        if (winner === 0) {
            winnerName = 'Draw';
        } else {
            winnerName = winner === 1
                ? 'Player 1 (Red)'
                : (this.mode === 'pvai' ? 'Computer' : 'Player 2 (Black)');
        }

        // Save result to backend (fire-and-forget)
        this.saveResult(winner, duration);

        this.time.delayedCall(700, () => {
            this.scene.start('GameOver', { winner, winnerName, mode: this.mode, difficulty: this.difficulty, duration });
        });
    }

    async saveResult(winner, duration) {
        try {
            const winnerKey = winner === 0 ? 'draw'
                            : winner === 1 ? 'player1'
                            : (this.mode === 'pvai' ? 'computer' : 'player2');
            await api.saveGame({
                mode:       this.mode,
                difficulty: this.difficulty || 'none',
                winner:     winnerKey,
                duration
            });
        } catch (e) {
            console.warn('Could not save game result:', e.message);
        }
    }

    // ── AI ───────────────────────────────────────────────────────────────────

    doAiTurn() {
        const moves = this.getAllMoves(this.board, 2);
        if (moves.length === 0) {
            this.aiThinking = false;
            this.endGame(1);
            return;
        }

        let move;
        if (this.difficulty === 'easy' && Math.random() < 0.6) {
            // Easy: 60% chance of a random move
            move = moves[Math.floor(Math.random() * moves.length)];
        } else {
            move = this.getBestMove(this.board);
        }

        // Brief visual: flash the chosen piece
        this.selected   = { row: move.fromRow, col: move.fromCol };
        this.validMoves = [move];
        this.renderHighlights();

        this.time.delayedCall(350, () => {
            this.aiThinking = false;
            this.selected   = null;
            this.validMoves = [];
            this.executeMove(move);
        });
    }

    getBestMove(board) {
        const moves = this.getAllMoves(board, 2);
        if (moves.length === 0) return null;

        const depth = this.difficulty === 'hard' ? 6
                    : this.difficulty === 'easy'  ? 2
                    : 4; // medium

        let best = null;
        let bestScore = -Infinity;

        for (const move of moves) {
            const nb = applyMove(board, move);
            const score = this.minimax(nb, depth, -Infinity, Infinity, false);
            if (score > bestScore) {
                bestScore = score;
                best = move;
            }
        }
        return best;
    }

    // maximizing = P2 (AI), minimizing = P1 (human)
    minimax(board, depth, alpha, beta, maximizing) {
        let p1 = 0, p2 = 0;
        for (let r = 0; r < ROWS; r++)
            for (let c = 0; c < COLS; c++) {
                const p = board[r][c];
                if (p === P1 || p === P1K) p1++;
                else if (p === P2 || p === P2K) p2++;
            }

        if (p1 === 0) return  10000;
        if (p2 === 0) return -10000;
        if (depth === 0) return this.evalBoard(board);

        const player = maximizing ? 2 : 1;
        const moves = this.getAllMoves(board, player);

        if (moves.length === 0) return maximizing ? -10000 : 10000;

        if (maximizing) {
            let best = -Infinity;
            for (const mv of moves) {
                const score = this.minimax(applyMove(board, mv), depth - 1, alpha, beta, false);
                best = Math.max(best, score);
                alpha = Math.max(alpha, score);
                if (beta <= alpha) break;
            }
            return best;
        } else {
            let best = Infinity;
            for (const mv of moves) {
                const score = this.minimax(applyMove(board, mv), depth - 1, alpha, beta, true);
                best = Math.min(best, score);
                beta = Math.min(beta, score);
                if (beta <= alpha) break;
            }
            return best;
        }
    }

    // Positive score = good for P2 (AI), negative = good for P1 (human)
    evalBoard(board) {
        let score = 0;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const p = board[r][c];
                if (p === P1)  score -= 5 + (7 - r) * 0.15; // reward advancement
                else if (p === P1K) score -= 9;
                else if (p === P2)  score += 5 + r * 0.15;
                else if (p === P2K) score += 9;
            }
        }
        // Back-row defence bonus
        for (let c = 1; c < COLS; c += 2) {
            if (board[7][c] === P1 || board[7][c] === P1K) score -= 0.5;
            if (board[0][c] === P2 || board[0][c] === P2K) score += 0.5;
        }
        return score;
    }
}
