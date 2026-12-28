import { createContext } from "react";

interface TurnContextProps{
  currentPlayer: number
  randomizePlayer: () => void
  togglePlayer: () => void
  screenWidth: number
  gameState: number
  handleGameStateChange: (newState: number) => void
  isAIMode: boolean
  handleIsAIMode: (state: boolean) => void
  aiLevel: number
  isIdleMode: boolean
  handleIdleMode: (state: boolean) => void
  handleAILevel: (level: number) => void
  reset: number
  handleReset: () => void
}

export const TurnContext = createContext({} as TurnContextProps);