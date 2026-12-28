interface SquareProps {
    squareId: number;
    moveCrabFunction: (squareId: number) => void;
    isAvailable: boolean;
    isSwipeTarget?: boolean;
    isWinningSquare?: boolean;
    isLastFrom?: boolean;
    isLastTo?: boolean;
}

export const Square = (props: SquareProps) => {
    const isDark = (Math.floor(props.squareId / 6) + props.squareId % 6) % 2 === 0;

    return(
        <div
            id={`square-${props.squareId}`}
            className="square"
            data-dark={isDark || undefined}
            data-available={props.isAvailable || undefined}
            data-swipe-target={props.isSwipeTarget || undefined}
            data-last-from={props.isLastFrom || undefined}
            data-last-to={props.isLastTo || undefined}
            onClick={() => props.moveCrabFunction(props.squareId)}
        >
            {props.isWinningSquare
                ? <div className="square-win" />
                : <div className="square-hint" />
            }
        </div>
    )
}
