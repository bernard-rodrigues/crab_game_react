import { useContext } from "react"
import { TurnContext } from "../contexts/TurnContext"
import { ExitButton } from "../components/ExitButton";
import { GAME_STATE, IDLE_LEVEL, levels } from "../constants/constants";
import { playSound } from "../audio/sounds";

export const LevelSelect = () => {
    const {handleAILevel, handleIdleMode, handleGameStateChange} = useContext(TurnContext);

    const handleLevelSelect = (level: number) => {
        playSound("click");
        handleIdleMode(false);
        handleAILevel(level);
        handleGameStateChange(GAME_STATE.CPU);
    }

    const handleIdleSelect = () => {
        playSound("click");
        handleIdleMode(true);
        handleAILevel(IDLE_LEVEL);
        handleGameStateChange(GAME_STATE.CPU);
    }

    return(
        <>
            <ExitButton />
            {/* On phones, leave the top row (Menu, sound) clear of the card. */}
            <div className="h-full w-full flex items-center justify-center px-6 pt-16 pb-4 md:py-0">
                <section
                    aria-labelledby="level-title"
                    className="surface animate-appear-from-up w-full max-w-sm md:max-w-md rounded-[28px] p-6 md:p-8"
                >
                    <h2 id="level-title" className="font-display text-3xl md:text-4xl text-center">
                        CPU Level
                    </h2>
                    <p className="mt-1 mb-6 text-center text-ink-soft">You play Blue. Pick your opponent.</p>

                    <div className="flex flex-col gap-3">
                        {levels.map((level, index) => (
                            <button
                                key={level}
                                type="button"
                                onClick={() => handleLevelSelect(index + 1)}
                                className="btn btn-paper w-full justify-between px-5 py-3 text-lg"
                            >
                                <span>{level}</span>
                                <span aria-label={`Difficulty ${index + 1} of ${levels.length}`} className="flex gap-1.5">
                                    {levels.map((_, pip) => (
                                        <span
                                            key={pip}
                                            className={`size-2 rounded-full ${pip <= index ? "bg-crab-red" : "bg-line"}`}
                                        />
                                    ))}
                                </span>
                            </button>
                        ))}
                    </div>

                    <p className="mt-5 text-center text-sm text-ink-soft">Heads up: even Easy puts up a fight.</p>

                    {/* Not a difficulty: a separate mode to sit back and watch. */}
                    <div className="mt-6 pt-6 border-t border-line">
                        <button
                            type="button"
                            onClick={handleIdleSelect}
                            className="btn btn-paper w-full justify-between px-5 py-3 text-lg"
                        >
                            <span>Idle</span>
                            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">
                                <span aria-hidden className="size-2 rounded-full bg-crab-blue" />
                                CPU vs CPU
                                <span aria-hidden className="size-2 rounded-full bg-crab-red" />
                            </span>
                        </button>
                        <p className="mt-3 text-center text-sm text-ink-soft">Watch two Expert CPUs play each other.</p>
                    </div>
                </section>
            </div>
        </>
    )
}
