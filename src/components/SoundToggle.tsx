import { useState } from "react";
import { isMuted, playSound, setMuted } from "../audio/sounds";

const iconProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
};

const SpeakerIcon = ({ muted }: { muted: boolean }) => (
    <svg {...iconProps}>
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        {muted
            ? <path d="m16 9 5 6M21 9l-5 6" />
            : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
    </svg>
);

/** Corner button that mutes every sound; the choice is remembered. */
export const SoundToggle = () => {
    const [muted, setMutedState] = useState(isMuted);

    const toggle = () => {
        const next = !muted;
        setMuted(next);
        setMutedState(next);
        // Turning sound back on answers with a click, as confirmation.
        if (!next) playSound("click");
    };

    return (
        <button
            type="button"
            onClick={toggle}
            aria-pressed={muted}
            aria-label="Mute sounds"
            title={muted ? "Sound off" : "Sound on"}
            className="
                btn btn-paper size-11 p-0 justify-center animate-appear
            "
        >
            <span aria-hidden className={`size-5 [&>svg]:size-full ${muted ? "text-ink-soft" : ""}`}>
                <SpeakerIcon muted={muted} />
            </span>
        </button>
    );
};
