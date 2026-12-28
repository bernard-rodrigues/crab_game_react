import { useCallback, useMemo, useState } from "react";
import { TurnContext } from "./contexts/TurnContext";
import { InGame } from "./pages/InGame";
import { MainMenu } from "./pages/MainMenu";
import { HowToPlay } from "./pages/HowToPlay";
import { LevelSelect } from "./pages/LevelSelect";
import { SoundToggle } from "./components/SoundToggle";
import { ExitButton } from "./components/ExitButton";
import { GAME_STATE, isPlayingState } from "./constants/constants";
import type { GameState } from "./constants/constants";

const drawFirstPlayer = () => (Math.random() < 0.5 ? 1 : 2);

export const App = () => {
  const [currentPlayer, setCurrentPlayer] = useState(drawFirstPlayer);
  const [gameState, setGameState] = useState<GameState>(GAME_STATE.MENU);
  const [isAIMode, setIsAIMode] = useState(false);
  const [aiLevel, setAILevel] = useState(1);
  const [isIdleMode, setIsIdleMode] = useState(false);
  const [reset, setReset] = useState(0);
  // Every match opens with the board being set up (see Board); until it is
  // done the background stays centered and nobody has the turn.
  const [isBoardReady, setIsBoardReady] = useState(false);

  // Functional update: callers such as the AI timeout may hold a stale
  // `currentPlayer` from an older render.
  const togglePlayer = useCallback(() => {
    setCurrentPlayer(player => player === 1 ? 2 : 1);
  }, []);

  const handleGameStateChange = useCallback((newState: GameState) => {
    if (isPlayingState(newState)) {
      setCurrentPlayer(drawFirstPlayer());
      setIsAIMode(newState === GAME_STATE.CPU);
      setIsBoardReady(false);
    }
    setGameState(newState);
  }, []);

  // Used by "New game" and "Play again": same mode, new draw, fresh board.
  const startNewGame = useCallback(() => {
    setCurrentPlayer(drawFirstPlayer());
    setReset(count => count + 1);
    setIsBoardReady(false);
    setGameState(isAIMode ? GAME_STATE.CPU : GAME_STATE.LOCAL);
  }, [isAIMode]);

  const handleBoardReady = useCallback(() => setIsBoardReady(true), []);

  const contextValue = useMemo(() => ({
    currentPlayer,
    togglePlayer,
    gameState,
    handleGameStateChange,
    startNewGame,
    isAIMode,
    aiLevel,
    handleAILevel: setAILevel,
    isIdleMode,
    handleIdleMode: setIsIdleMode,
    reset,
    isBoardReady,
    handleBoardReady,
  }), [currentPlayer, togglePlayer, gameState, handleGameStateChange, startNewGame, isAIMode, aiLevel, isIdleMode, reset, isBoardReady, handleBoardReady]);

  const isPlaying = isPlayingState(gameState);
  const isMatchScreen = isPlaying || gameState === GAME_STATE.GAME_OVER;

  return (
    <TurnContext.Provider value={contextValue}>
      <main className="relative h-dvh w-screen overflow-clip font-body text-ink select-none">
        {/*
          Two full-screen halves on a 200vw strip. Only `transform` moves, so
          the divider always travels in one direction: centered on menus,
          sliding fully to the side of the player whose turn it is.
        */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 z-0 flex w-[200vw] transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]"
          style={{
            transform: `translateX(${
              isPlaying && isBoardReady ? (currentPlayer === 1 ? "0" : "-100vw") : "-50vw"
            })`,
          }}
        >
          <div className="h-full w-screen bg-[radial-gradient(120%_80%_at_30%_0%,hsl(205,100%,90%),transparent_60%),linear-gradient(to_right,hsl(207,92%,82%),hsl(211,84%,70%))]" />
          <div className="h-full w-screen bg-[radial-gradient(120%_80%_at_70%_0%,hsl(10,100%,92%),transparent_60%),linear-gradient(to_right,hsl(355,76%,71%),hsl(356,86%,83%))]" />
        </div>

        <div className="relative z-10 h-full w-full">
          {gameState === GAME_STATE.MENU
            ? <MainMenu /> : gameState === GAME_STATE.HOW_TO_PLAY
            ? <HowToPlay /> : gameState === GAME_STATE.LEVEL_SELECT
            ? <LevelSelect /> : <InGame />
          }
        </div>

        {/* Top-right corner: the sound toggle on every screen, plus Exit
            during a match, side by side so they never overlap. */}
        <div className="
          fixed z-20 top-[max(0.75rem,env(safe-area-inset-top))] md:top-5 right-3 md:right-5
          flex items-center gap-2 md:gap-3
        ">
          <SoundToggle />
          {isMatchScreen && <ExitButton variant="game" />}
        </div>
      </main>
    </TurnContext.Provider>
  );
};