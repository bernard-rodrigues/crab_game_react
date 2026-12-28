import { MenuButton } from "../components/MenuButton";
import { GAME_STATE } from "../constants/constants";
import { playSound } from "../audio/sounds";
import { useEffect } from "react";

export const MainMenu = () => {
    // Chimes as the cards slide in. Silent on the very first load: browsers
    // only allow sound after the player has interacted with the page.
    useEffect(() => playSound("menu"), []);

    return(
        <div className="h-full w-full flex flex-col items-center justify-center gap-10 md:gap-14 px-6">
            <header className="
                surface animate-appear-from-up
                w-full max-w-lg rounded-[28px] px-8 pt-8 pb-6 md:px-10 md:pt-10 text-center
            ">
                <h1 className="font-display whitespace-nowrap text-3xl sm:text-4xl md:text-5xl text-ink flex items-center justify-center gap-2 md:gap-3">
                    <span aria-hidden>🦀</span>
                    <span>Crab Game!</span>
                    <span aria-hidden>🦀</span>
                </h1>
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
                <MenuButton title="Two Players" gameState={GAME_STATE.LOCAL} isModal={false} />
                <MenuButton title="Versus CPU" gameState={GAME_STATE.LEVEL_SELECT} isModal={false} />
                <MenuButton title="How to Play" gameState={GAME_STATE.HOW_TO_PLAY} isModal={false} />
            </nav>
        </div>
    )
}
