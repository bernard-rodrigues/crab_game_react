import { useContext } from "react"
import { TurnContext } from "../contexts/TurnContext"
import { ExitDoor } from "../components/ExitDoor";
import { levels } from "../constants/constants";

export const LevelSelect = () => {
    const {handleAILevel, handleGameStateChange} = useContext(TurnContext);

    const handleLevelSelect = (level: number) => {
        handleAILevel(level);
        handleGameStateChange(2);
    }

    return(
        <>
            <ExitDoor />
            <div className="h-full w-full flex items-center justify-center px-6">
                <section
                    aria-labelledby="level-title"
                    className="surface animate-appear-from-up w-full max-w-sm md:max-w-md rounded-[28px] p-6 md:p-8"
                >
                    <h2 id="level-title" className="font-display text-3xl md:text-4xl font-semibold text-center">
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
                </section>
            </div>
        </>
    )
}
