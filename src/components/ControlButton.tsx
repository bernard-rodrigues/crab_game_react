import type { ReactNode } from "react";
import { playSound } from "../audio/sounds";

interface ControlButtonProps {
    label: string;
    icon: ReactNode;
    side: "left" | "right";
    onClick: () => void;
    /** Placed by a parent group instead of pinned to its own corner. */
    inline?: boolean;
}

/** Corner control (new game, exit, back) with a visible label and icon. */
export const ControlButton = (props: ControlButtonProps) => (
    <button
        type="button"
        onClick={() => {
            playSound("click");
            props.onClick();
        }}
        className={`
            btn btn-paper px-4 md:px-5 text-sm md:text-base animate-appear
            ${props.side === "right" ? "flex-row-reverse" : ""}
            ${props.inline ? "" : `fixed z-20 top-[max(0.75rem,env(safe-area-inset-top))] md:top-5
                ${props.side === "left" ? "left-3 md:left-5" : "right-3 md:right-5"}`}
        `}
    >
        <span aria-hidden className="size-5 [&>svg]:size-full">{props.icon}</span>
        <span>{props.label}</span>
    </button>
);

const iconProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
};

export const RestartIcon = () => (
    <svg {...iconProps}>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v5h5" />
    </svg>
);

export const ExitIcon = () => (
    <svg {...iconProps}>
        <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
        <path d="M16 16l4-4-4-4" />
        <path d="M20 12H10" />
    </svg>
);

export const BackIcon = () => (
    <svg {...iconProps}>
        <path d="M15 18l-6-6 6-6" />
    </svg>
);
