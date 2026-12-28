import { useEffect, useState } from "react";
import { TurnContext } from "./contexts/TurnContext";
import { InGame } from "./pages/InGame";
import { MainMenu } from "./pages/MainMenu";
import { HowToPlay } from "./pages/HowToPlay";
import { LevelSelect } from "./pages/LevelSelect";

export const App = () => {
  const [screenWidth, setScreenWidth] = useState(window.innerWidth);
  const [currentPlayer, setCurrentPlayer] = useState(() => Math.random() < 0.5 ? 1 : 2);

  // 0: not started 
  // 1: local
  // 2: vs CPU
  // 3: how to play
  // 4: game over
  // 5: level select
  const [gameState, setGameState] = useState(0);
  const [isAIMode, setIsAIMode] = useState(false);
  const [aiLevel, setAILevel] = useState(1);
  // Idle: CPU vs CPU, both sides on Expert. Only meaningful with isAIMode.
  const [isIdleMode, setIsIdleMode] = useState(false);
  // Incremented on every "New game" request; the board resets once per bump.
  const [reset, setReset] = useState(0);

  useEffect(() => {
    const handleResize = () => {
      setScreenWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const togglePlayer = () => {
    // Functional update: callers such as the AI timeout may hold a stale
    // `currentPlayer` from an older render.
    setCurrentPlayer(player => player === 1 ? 2 : 1);
  };

  const randomizePlayer = () => {
    setCurrentPlayer(Math.random() < 0.5 ? 1 : 2); // Randomly assign starting player
  }

  const handleGameStateChange = (newState: number) => {
    if(newState === 1 || newState === 2){
      randomizePlayer();
    }
    setGameState(newState);
  };

  const handleIsAIMode = (state: boolean) => {
    setIsAIMode(state);
  };

  const handleAILevel = (level: number) => {
    setAILevel(level);
  }

  const isPlaying = gameState === 1 || gameState === 2;

  const handleReset = () => {
    setReset(count => count + 1);
  }
  
  return (
    <TurnContext.Provider value={{
      currentPlayer,
      randomizePlayer,
      togglePlayer,
      screenWidth,
      gameState,
      handleGameStateChange,
      isAIMode,
      handleIsAIMode,
      aiLevel,
      isIdleMode,
      handleIdleMode: setIsIdleMode,
      handleAILevel,
      reset,
      handleReset
    }}>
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
              isPlaying ? (currentPlayer === 1 ? "0" : "-100vw") : "-50vw"
            })`,
          }}
        >
          <div className="h-full w-screen bg-[radial-gradient(120%_80%_at_30%_0%,hsl(205,100%,90%),transparent_60%),linear-gradient(to_right,hsl(207,92%,82%),hsl(211,84%,70%))]" />
          <div className="h-full w-screen bg-[radial-gradient(120%_80%_at_70%_0%,hsl(10,100%,92%),transparent_60%),linear-gradient(to_right,hsl(355,76%,71%),hsl(356,86%,83%))]" />
        </div>

        <div className="relative z-10 h-full w-full">
          {gameState === 0
            ? <MainMenu /> : gameState === 3
            ? <HowToPlay /> : gameState === 5
            ? <LevelSelect /> : <InGame />
          }
        </div>
      </main>
    </TurnContext.Provider>
  );
};