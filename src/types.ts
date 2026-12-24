import type { MovementModelOrId } from "@drincs/rpgoria";

export type ScrollDirection = "left" | "right";

/**
 * How a character walks: `"walk"`, `"run"`, the id of a model declared in `scrolloria.init`, or
 * `{ id, speed, acceleration }` in pixels per second.
 */
export type ScrollMovement = MovementModelOrId;

export interface MovementOptions {
    /** @default the `movement` of the character */
    movement?: ScrollMovement;
}
