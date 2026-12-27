import type { RoomIdType } from "@drincs/nqtr/registries";
import { scrolloria } from "@drincs/scrolloria";

/** The effect between two rooms is up to the game: Scrolloria only waits for it. */
function slide(from: string, to: string) {
    const curtain = document.getElementById("curtain") as HTMLElement;
    return curtain.animate(
        [
            { opacity: 1, transform: `translateX(${from})` },
            { opacity: 1, transform: `translateX(${to})` },
        ],
        { duration: 350, easing: "ease-in-out", fill: "forwards" },
    ).finished;
}

/** The curtain moves in the direction of the walk. */
export function goTo(roomId: RoomIdType, side: "left" | "right") {
    const [start, end] = side === "right" ? ["100%", "-100%"] : ["-100%", "100%"];
    return scrolloria.changeRoom(roomId, {
        onLeave: () => slide(start, "0"),
        onEnter: () => slide("0", end),
    });
}

function fade(from: number, to: number) {
    const curtain = document.getElementById("curtain") as HTMLElement;
    return curtain.animate(
        [
            { opacity: from, transform: "none" },
            { opacity: to, transform: "none" },
        ],
        { duration: 250, fill: "forwards" },
    ).finished;
}

/** The character turns to the door, and keeps that direction in the new room. */
export function goThroughDoor(roomId: RoomIdType, direction: "up" | "down") {
    return scrolloria.changeRoom(roomId, {
        leaveFacing: direction,
        facing: direction,
        onLeave: () => fade(0, 1),
        onEnter: () => fade(1, 0),
    });
}
