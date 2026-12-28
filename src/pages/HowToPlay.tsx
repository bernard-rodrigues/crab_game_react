import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ExitButton } from "../components/ExitButton";
import { RuleSection } from "../components/RuleSection";
import { rules } from "../constants/constants";
import { RulesButton } from "../components/RulesButton";
import { playSound } from "../audio/sounds";

interface DragGesture {
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    /** null until the gesture is clearly horizontal or vertical. */
    axis: "x" | "y" | null;
}

const AXIS_LOCK_DISTANCE = 8;

export const HowToPlay = () => {
    const [step, setStep] = useState(1);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const gestureRef = useRef<DragGesture | null>(null);
    const previousStepRef = useRef(step);

    // One sound per actual card change, whatever caused it (buttons, dots,
    // arrow keys or drag). Pushing past the first or last card stays quiet.
    useEffect(() => {
        if (previousStepRef.current === step) return;
        previousStepRef.current = step;
        playSound("page");
    }, [step]);

    const goToStep = (nextStep: number) => {
        setStep(Math.min(Math.max(nextStep, 1), rules.length));
    };

    const handleStepChange = (direction: "left" | "right") => {
        setStep(prev => Math.min(Math.max(prev + (direction === "left" ? -1 : 1), 1), rules.length));
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "ArrowLeft") handleStepChange("left");
            if (event.key === "ArrowRight") handleStepChange("right");
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        gestureRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startTime: performance.now(),
            axis: null,
        };
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const gesture = gestureRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        const deltaX = event.clientX - gesture.startX;
        const deltaY = event.clientY - gesture.startY;

        if (!gesture.axis) {
            if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < AXIS_LOCK_DISTANCE) return;
            gesture.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
            if (gesture.axis === "x") {
                event.currentTarget.setPointerCapture(event.pointerId);
                setIsDragging(true);
            }
        }
        if (gesture.axis !== "x") return;

        // Rubber band past the first and last cards.
        const pullingPastEdge = (step === 1 && deltaX > 0) || (step === rules.length && deltaX < 0);
        setDragOffset(pullingPastEdge ? deltaX * 0.3 : deltaX);
    };

    const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
        const gesture = gestureRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;
        gestureRef.current = null;

        if (gesture.axis === "x" && !cancelled) {
            const deltaX = event.clientX - gesture.startX;
            const velocity = deltaX / Math.max(performance.now() - gesture.startTime, 1);
            const threshold = Math.min(window.innerWidth * 0.2, 120);

            if (deltaX < -threshold || velocity < -0.5) handleStepChange("right");
            else if (deltaX > threshold || velocity > 0.5) handleStepChange("left");
        }

        setIsDragging(false);
        setDragOffset(0);
    };

    return (
        <>
            <ExitButton />

            <div
                className={`absolute inset-0 touch-pan-y ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => finishDrag(event)}
                onPointerCancel={(event) => finishDrag(event, true)}
                role="region"
                aria-roledescription="carousel"
                aria-label="How to play"
            >
                {rules.map((rule, index) => (
                    <RuleSection
                        key={rule.title}
                        title={rule.title}
                        content={rule.content}
                        step={step}
                        sectionIndex={index}
                        total={rules.length}
                        dragOffset={dragOffset}
                        isDragging={isDragging}
                    />
                ))}
            </div>

            <nav
                aria-label="Tutorial steps"
                className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] md:bottom-[6vh] flex flex-col items-center gap-5 pointer-events-none"
            >
                <div className="flex gap-2 pointer-events-auto">
                    {rules.map((rule, index) => (
                        <button
                            key={rule.title}
                            type="button"
                            aria-label={`Step ${index + 1}: ${rule.title}`}
                            aria-current={index + 1 === step ? "step" : undefined}
                            onClick={() => goToStep(index + 1)}
                            className="grid place-items-center size-6 cursor-pointer rounded-full"
                        >
                            <span className={`
                                block h-2 rounded-full transition-all duration-300
                                ${index + 1 === step ? "w-6 bg-ink" : "w-2 bg-ink/30 hover:bg-ink/50"}
                            `} />
                        </button>
                    ))}
                </div>

                {/* Two equal halves: the gap between the buttons sits exactly
                    on the screen's center divider. */}
                <div className="grid w-full grid-cols-2 gap-3 md:gap-4">
                    <div className="flex justify-end">
                        <RulesButton direction="left" handleStepChange={handleStepChange} step={step} />
                    </div>
                    <div className="flex justify-start">
                        <RulesButton direction="right" handleStepChange={handleStepChange} step={step} />
                    </div>
                </div>
            </nav>
        </>
    );
}
