import type { ActivityInterface } from "@drincs/nqtr";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import {
    addMovementHandler as addRpgHandler,
    type EncounterDecision,
    type MoveToResult,
} from "@drincs/rpgoria";
import type { ScrollDirection, ScrollFacing } from "./types";

interface BaseEvent {
    readonly characterId: CharacterIdType;
}

export interface ScrollEvents {
    movementStart: BaseEvent & { readonly position: number; readonly movementId: string };
    movementEnd: BaseEvent & { readonly position: number };
    /** Emitted at each update while the character moves. */
    positionChanged: BaseEvent & { readonly from: number; readonly to: number };
    facingChanged: BaseEvent & { readonly from: ScrollFacing; readonly to: ScrollFacing };
    /** Emitted once until the character moves again, or is blocked by something else. */
    movementBlocked: BaseEvent & {
        readonly by: "map" | "character";
        readonly otherId?: CharacterIdType;
        readonly direction: ScrollDirection;
    };
    teleported: BaseEvent & {
        readonly from: number | undefined;
        readonly fromRoomId: string | undefined;
        readonly to: number;
        readonly roomId: string | undefined;
    };
    /**
     * The player enters the area of an NQTR activity with `trigger: "enter"`, or turns up or down in
     * front of one with `trigger: "up"` or `"down"`. Scrolloria doesn't run the activity: call
     * `activity.run(props)`.
     */
    activityEntered: BaseEvent & { readonly activity: ActivityInterface; readonly roomId: string };
    /**
     * A character reaches the one it is following. It is emitted again only after it has been far
     * from it.
     */
    targetReached: BaseEvent & { readonly targetId: CharacterIdType };
    /** Emitted when `moveTo` ends by itself, not when it is cancelled. */
    moveToCompleted: BaseEvent & { readonly target: number; readonly result: MoveToResult };
    /** A character walks past another one. Emitted once per contact. */
    characterEncounter: BaseEvent & {
        readonly otherId: CharacterIdType;
        /** Whether the other character stops this one, unless a handler decides otherwise. */
        readonly willBlock: boolean;
        /** Let the character pass, like returning `{ block: false }`. */
        preventDefault(): void;
    };
}

export type ScrollEventName = keyof ScrollEvents;

export interface ScrollHandlerOptions<E extends ScrollEventName = ScrollEventName> {
    event: E;
    /** Only the events of the player, or only those of the other characters. */
    actor?: "player" | "npc";
    /** Only the events of this character. */
    characterId?: CharacterIdType;
    /** Remove the handler after the first call. */
    once?: boolean;
    /** Only the handlers of `characterEncounter` can return a decision. */
    // biome-ignore lint/suspicious/noConfusingVoidType: a handler without a decision returns nothing
    handler: (event: ScrollEvents[E]) => EncounterDecision | undefined | void;
}

/** In a level the positions have only one dimension. */
function flatten(event: object): object {
    return Object.fromEntries(
        Object.entries(event)
            .filter(([key]) => key !== "fromCell" && key !== "toCell")
            .map(([key, value]) => [
                key,
                key !== "activity" && typeof value === "object" && value !== null && "x" in value
                    ? value.x
                    : value,
            ]),
    );
}

/**
 * Listen to the movement of the characters. Handlers are synchronous and are not saved: register
 * them when the game starts.
 * @returns A function that removes the handler.
 */
export function addMovementHandler<E extends ScrollEventName>({
    handler,
    ...options
}: ScrollHandlerOptions<E>): () => void {
    return addRpgHandler({
        ...options,
        handler: ((event: object) => handler(flatten(event) as ScrollEvents[E])) as never,
    });
}
