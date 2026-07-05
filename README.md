# Checkers Game

A Checkers game with a Phaser-based frontend and a Node.js/Express + MongoDB backend.

## Project Structure

```
Checkers/
├── Checkers/       # Frontend (Phaser game)
│   ├── index.html
│   ├── login.html
│   ├── phaser.js
│   └── src/
└── backend/        # Backend API (Express + MongoDB)
    ├── server.js
    ├── routes/
    ├── models/
    ├── middleware/
    └── admin/
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/Preetkushvaha/CheckersGame.git
cd CheckersGame
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (copy from `.env.example`):

```bash
cp .env.example .env
```

Fill in the values:

```
PORT=3000
MONGO_URI=mongodb://localhost:27017/checkers_game
JWT_SECRET=your_jwt_secret_here
```

### 3. Run the backend

```bash
npm run dev     # with nodemon (auto-restart)
# or
npm start       # plain node
```

The API runs at `http://localhost:3000`, and the admin panel at `http://localhost:3000/admin`.

### 4. Run the frontend

Open `Checkers/index.html` directly in a browser, or serve the folder with any static server, e.g.:

```bash
cd Checkers
npx serve .
```

Then log in via `login.html` and play.

## Notes

- Make sure MongoDB is running before starting the backend.
- `node_modules/` and `.env` are gitignored — never commit them.
