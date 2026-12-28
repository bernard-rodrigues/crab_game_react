import { MenuButton } from "../components/MenuButton";

/** Two resting tokens, one per player, used as the game's mark. */
const TokenMark = () => (
    <div aria-hidden className="flex justify-center -space-x-3">
        <span className="size-9 md:size-11 rounded-full bg-[radial-gradient(circle_at_34%_28%,hsl(204,100%,80%),hsl(211,82%,52%)_46%,hsl(216,74%,36%))] shadow-[inset_0_2px_2px_hsl(0_0%_100%/0.45),0_3px_0_hsl(219,70%,25%),0_8px_14px_-4px_hsl(14_40%_18%/0.4)]" />
        <span className="size-9 md:size-11 rounded-full bg-[radial-gradient(circle_at_34%_28%,hsl(2,100%,84%),hsl(354,76%,57%)_46%,hsl(350,68%,40%))] shadow-[inset_0_2px_2px_hsl(0_0%_100%/0.45),0_3px_0_hsl(347,66%,28%),0_8px_14px_-4px_hsl(14_40%_18%/0.4)]" />
    </div>
);

export const MainMenu = () => {
    return(
        <div className="h-full w-full flex flex-col items-center justify-center gap-10 md:gap-14 px-6">
            <header className="
                surface animate-appear-from-up
                w-full max-w-md rounded-[28px] px-8 pt-8 pb-6 md:px-10 md:pt-10 text-center
            ">
                <TokenMark />
                <h1 className="font-display mt-5 text-5xl md:text-6xl font-semibold text-ink">
                    Crab Game
                </h1>
                <p className="mt-2 text-base md:text-lg text-ink-soft">
                    Line up four before your opponent does.
                </p>
                <div className="mt-6 pt-4 border-t border-line text-xs md:text-sm text-ink-soft leading-relaxed">
                    <p>
                        Based on <a className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink" href="https://www.happyjuice.games/" target="_blank" rel="noreferrer">Lost in Play's</a> crab puzzle minigame
                    </p>
                    <p>
                        Designed by <a className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink" href="https://bernard-rodrigues.github.io/portifolio/" target="_blank" rel="noreferrer">Bernard Rodrigues</a>
                    </p>
                </div>
            </header>

            <nav aria-label="Game modes" className="w-full max-w-72 md:max-w-80 flex flex-col gap-4 animate-appear-from-down">
                <MenuButton title="Two Players" gameState={1} isModal={false} variant="ink" />
                <MenuButton title="Versus CPU" gameState={5} isModal={false} />
                <MenuButton title="How to Play" gameState={3} isModal={false} />
            </nav>
        </div>
    )
}
