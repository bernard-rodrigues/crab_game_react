import Modal from '@mui/material/Modal';
import Slide from '@mui/material/Slide';
import { useContext } from 'react';
import { TurnContext } from '../contexts/TurnContext';
import { MenuButton } from './MenuButton';

interface MessageModalProps{
  message: string
  isOpen: boolean
  closeModalFunction: () => void
}

export const MessageModal = (props: MessageModalProps) => {
  const {gameState, isAIMode} = useContext(TurnContext);
  const isGameOver = gameState === 4;

  return (
    <Modal
      open={props.isOpen}
      onClose={props.closeModalFunction}
      aria-describedby="modal-message"
      closeAfterTransition
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'hsl(14 30% 12% / 0.28)',
            backdropFilter: 'blur(3px)',
          },
        },
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 3,
      }}
    >
      <Slide in={props.isOpen} direction="down">
        <div
          className="surface w-full max-w-sm rounded-[28px] px-8 py-8 text-center outline-none select-none"
          onClick={props.closeModalFunction}
        >
          <p
            id="modal-message"
            className={`font-display font-semibold text-ink ${isGameOver ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}
          >
            {props.message}
          </p>
          {isGameOver ?
            <div
              className='mt-7 flex gap-3 justify-center'
              onClick={e => e.stopPropagation()}
            >
              <MenuButton gameState={isAIMode ? 2 : 1} title="Play again" isModal={true} variant="ink" />
              <MenuButton gameState={0} title="Exit" isModal={true} />
            </div>
            : <p className="mt-3 text-sm text-ink-soft">Tap anywhere to continue</p>
          }
        </div>
      </Slide>
    </Modal>
  );
}
