import { createContext } from "react";
import type { GameState } from "../constants/constants";

interface TurnContextProps{
  currentPlayer: number
  togglePlayer: () => void
  gameState: GameState
  /** Moves to another screen. Entering a match also draws the first player. */
  handleGameStateChange: (newState: GameState) => void
  /** Restarts the current mode (local or CPU) with a fresh first-player draw. */
  startNewGame: () => void
  isAIMode: boolean
  aiLevel: number
  handleAILevel: (level: number) => void
  /** Idle: CPU vs CPU, both sides on Expert. Only meaningful with isAIMode. */
  isIdleMode: boolean
  handleIdleMode: (state: boolean) => void
  /** Bumped on every new game; the board is rebuilt once per bump. */
  reset: number
  /** False while the pieces pop onto a fresh board; nobody can play yet. */
  isBoardReady: boolean
  handleBoardReady: () => void
}

export const TurnContext = createContext({} as TurnContextProps);
