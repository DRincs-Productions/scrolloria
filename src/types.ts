import type { MovementModelOrId } from "@drincs/rpgoria";

/** Where a character can walk. */
export type ScrollDirection = "left" | "right";

/** Where a character can look: towards `"up"` and `"down"` it turns, but it never moves. */
export type ScrollFacing = ScrollDirection | "up" | "down";

/**
 * How a character walks: `"walk"`, `"run"`, the id of a model declared in `scrolloria.init`, or
 * `{ id, speed, acceleration }` in pixels per second.
 */
export type ScrollMovement = MovementModelOrId;

export interface MovementOptions {
    /** @default the `movement` of the character */
    movement?: ScrollMovement;
}
