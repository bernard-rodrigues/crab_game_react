# 🦀 Crab Game (Crab Connect)

Crab Connect is a strategic board game where players move crabs across a 6x6 grid with the goal of aligning four of their crabs horizontally or vertically. Challenge a friend in two-player mode or test your skills against a sophisticated AI opponent!

## 📋 Table of Contents
- [Description](#-description)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Execution (Development)](#-execution-development)
- [Execution (Production)](#-execution-production)
- [Deployment](#-deployment)
- [AI Logic Details](#-ai-logic-details)

## 📖 Description
The game board consists of a 6x6 grid. Each player controls a set of crabs. Crabs move horizontally or vertically until they hit another crab or the edge of the board. The objective is to be the first to align four crabs in a row (horizontal or vertical).

## ✨ Key Features
- **Two Player Mode:** Compete against a friend locally.
- **AI Opponent:** Play against a Minimax-based AI with four difficulty levels (Easy to Expert). Its turn is paced so you can follow it: it thinks, shows the piece it picked and the target, then moves.
- **Idle Mode:** Sit back and watch two Expert CPUs play each other.
- **Board Setup:** Every match opens with the pieces popping onto the board one by one, in random order, before the first player is revealed.
- **Cozy Sounds:** Soft UI and game sounds synthesized in code with FM synthesis (Web Audio, no audio files), with a mute button that remembers your choice.
- **Intuitive Movement:** Tap a crab and a target square, or swipe the crab in a direction. Visual indicators show available moves, and the last move stays marked.
- **Win Detection:** Automatic detection of horizontal and vertical winning lines.
- **Responsive Design:** Optimized for various screen sizes, from mobile to desktop.

## 🛠 Tech Stack
- **Framework:** [React 19](https://react.dev/) (TypeScript)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/)
- **Bundler:** [Vite](https://vitejs.dev/)
- **State Management:** React Context API
- **Deployment:** GitHub Pages

## ⚙️ Prerequisites
Before starting, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- [npm](https://www.npmjs.com/) (usually comes with Node.js)

## 🚀 Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/bernard-rodrigues/crab_game_react.git
   cd crab_game_react
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

## 💻 Execution (Development)
To start the development server:
```bash
npm run dev
```
Open your browser and navigate to the address shown in the terminal (usually `http://localhost:5173`).

## 🏗 Execution (Production)
To build the project for production:
```bash
npm run build
```
The optimized output will be generated in the `dist/` directory. You can preview the production build locally with:
```bash
npm run preview
```

## 🚢 Deployment
The live version runs on Vercel at https://crab-game-react.vercel.app/, built from `main` and served from the domain root.

There is also a GitHub Pages deploy:
```bash
npm run deploy
```
*Note: GitHub Pages serves the app from `/crab_game_react/`, so `predeploy` builds with `--base=/crab_game_react/`. Everything else (dev, `npm run build`, Vercel) uses the root path set in `vite.config.ts`. If the base disagrees with the real URL, the page loads blank.*

## 🧠 AI Logic Details
The AI opponent implements the **Minimax Algorithm** with **Alpha-Beta Pruning** to search for optimal moves. The decision-making process is guided by a heuristic evaluation function that weights:
- **Immediate Win/Loss:** Highest priority to secure a win or block an opponent's winning move.
- **Line Formation:** Scoring for 2 or 3 crabs in a row that can potentially lead to a win.
- **Mobility:** Calculating available moves to maximize its own options while restricting the opponent.

Internally the search works on a flat 36-cell board, applying and undoing moves in place, so even the Expert level decides in a few milliseconds and never stalls the animations. Lower levels also have a chance to miss wins, miss blocks or play a distracted move, so they play like people rather than engines.

---
Built with ❤️ by [Bernard Rodrigues](https://github.com/bernard-rodrigues)
