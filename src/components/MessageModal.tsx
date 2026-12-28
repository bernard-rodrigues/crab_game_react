import { useContext, useEffect, useRef } from 'react';
import { TurnContext } from '../contexts/TurnContext';
import { MenuButton } from './MenuButton';
import { GAME_STATE } from '../constants/constants';
import { playSound } from '../audio/sounds';

interface MessageModalProps{
  message: string
  isOpen: boolean
  closeModalFunction: () => void
}

/**
 * Native <dialog> in modal mode: it renders in the top layer, traps focus,
 * closes with Esc and provides the ::backdrop. Clicking anywhere closes it,
 * except on the game-over buttons.
 */
export const MessageModal = (props: MessageModalProps) => {
  const {gameState, startNewGame} = useContext(TurnContext);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isGameOver = gameState === GAME_STATE.GAME_OVER;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (props.isOpen && !dialog.open) {
      dialog.showModal();
      playSound("modal");
    }
    else if (!props.isOpen && dialog.open) dialog.close();
  }, [props.isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-describedby="modal-message"
      className="message-modal"
      onClose={props.closeModalFunction}
      onClick={props.closeModalFunction}
    >
      <div className="surface w-[min(24rem,calc(100vw-3rem))] rounded-[28px] px-8 py-8 text-center select-none">
        <p
          id="modal-message"
          className={`font-display text-ink ${isGameOver ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}
        >
          {props.message}
        </p>
        {isGameOver ?
          <div
            className='mt-7 flex gap-3 justify-center'
            onClick={e => e.stopPropagation()}
          >
            <button type="button" className="btn btn-ink px-6 text-base" onClick={() => { playSound("click"); startNewGame(); }}>
              Play again
            </button>
            <MenuButton gameState={GAME_STATE.MENU} title="Exit" isModal={true} />
          </div>
          : <p className="mt-3 text-sm text-ink-soft">Tap anywhere to continue</p>
        }
      </div>
    </dialog>
  );
}
