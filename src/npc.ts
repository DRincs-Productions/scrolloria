import {
    ActivityBaseModel,
    navigator,
    RegisteredRooms,
    type ActivityInterface,
    type ActivityProps,
    type OnRunEvent,
} from "@drincs/nqtr";
import type { RoomIdType } from "@drincs/nqtr/registries";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { type InteractionTarget, rpgoria } from "@drincs/rpgoria";
import { at, CELL_WIDTH } from "./levels";
import type { ScrollFacing } from "./types";

/* Behaviors */

export interface FollowOptions {
    /** The space to leave, in pixels. @default 4 */
    distance?: number;
    /** The id of a movement model. @default the `movement` of the character */
    movement?: string;
    /**
     * Follow the player into the other rooms too. Until `behavior.stop`, the character leaves its
     * NQTR routine.
     * @default false
     */
    betweenRooms?: boolean;
}

export interface WanderArea {
    /** How far the character goes, in pixels. @default 48 */
    radius?: number;
    /** The shortest and the longest pause between two walks, in seconds. @default [1, 4] */
    pause?: [min: number, max: number];
}

export interface WanderOptions extends WanderArea {
    /** The id of a movement model. @default the `movement` of the character */
    movement?: string;
}

export const toCells = ({ radius, ...options }: WanderArea) => ({
    ...options,
    radius: radius === undefined ? undefined : Math.max(1, radius / CELL_WIDTH),
});

/**
 * What the NPCs do by themselves. A behavior is saved, it suspends the route of the NPC and lasts
 * until `behavior.stop`, or until a new NQTR activity begins. A command (e.g. `movement.moveTo`) has
 * the precedence: at its end, the behavior continues.
 */
export const behavior = {
    /** Follow a character, also to chase it. When it is reached, `targetReached` is emitted. */
    follow(characterId: CharacterIdType, targetId: CharacterIdType, options?: FollowOptions): void {
        rpgoria.behavior.follow(characterId, targetId, options);
    },
    /** Walk around freely, with random pauses, without going far from the current position. */
    wander(characterId: CharacterIdType, { movement, ...area }: WanderOptions = {}): void {
        rpgoria.behavior.wander(characterId, { ...toCells(area), movement });
    },
    /**
     * End the behavior. A character with `betweenRooms` goes back to its routine; for the others, use
     * `scrolloria.routine.continue`.
     */
    stop(characterId: CharacterIdType): void {
        rpgoria.behavior.stop(characterId);
    },
    /** The current behavior of a character. The free walk of an activity is not included. */
    get(characterId: CharacterIdType): "follow" | "wander" | undefined {
        return rpgoria.behavior.get(characterId);
    },
};

/* Interaction */

export interface InteractionOptions {
    /** How far it can reach, in pixels. @default 16 */
    reach?: number;
}

/** What is under a door is far from it: the character must be exactly in front. */
function isReachable(characterId: CharacterIdType | undefined, target: InteractionTarget) {
    if (target.kind !== "activity") {
        return true;
    }
    const { scroll } = target.activity as Partial<ScrollActivity>;
    return (
        (scroll?.trigger !== "up" && scroll?.trigger !== "down") || isInside(characterId, scroll)
    );
}

let player: CharacterIdType | undefined;
export function setPlayer(characterId: CharacterIdType | undefined) {
    player = characterId;
}

function isInside(
    characterId: CharacterIdType | undefined,
    { x, width = DEFAULT_WIDTH }: ScrollActivityPlacement,
) {
    const position = characterId && rpgoria.characters.getState(characterId)?.position;
    return !!position && position.x >= x && position.x < x + width;
}

/** The player has just turned up or down: if there is a door there, it wants to use it. */
export function enterFacing(characterId: CharacterIdType, direction: "up" | "down") {
    const roomId = navigator.currentRoomId;
    if (characterId !== player || !roomId) {
        return;
    }
    for (const activity of RegisteredRooms.get(roomId)?.activities ?? []) {
        const { scroll } = activity as Partial<ScrollActivity>;
        if (scroll?.trigger === direction && isInside(characterId, scroll)) {
            rpgoria.interaction.enter(activity.id);
            return;
        }
    }
}

/**
 * The interaction between the player and what it has in front. Call it from your button: Scrolloria
 * only stops the NPC and turns it, everything else is up to your game.
 */
export const interaction = {
    /** What a character (the player, if omitted) has in front, without doing anything. */
    find(
        characterId: CharacterIdType | undefined = player,
        { reach = 16 }: InteractionOptions = {},
    ): InteractionTarget | undefined {
        const filter = (target: InteractionTarget) => isReachable(characterId, target);
        return rpgoria.interaction.find(characterId, { reach, filter });
    },
    /**
     * As `find`, but an NPC also stops and turns towards the character. It stays still until `end`,
     * even if the game is saved and loaded.
     */
    start(
        characterId: CharacterIdType | undefined = player,
        { reach = 16 }: InteractionOptions = {},
    ): InteractionTarget | undefined {
        const filter = (target: InteractionTarget) => isReachable(characterId, target);
        return rpgoria.interaction.start(characterId, { reach, filter });
    },
    /** Stop an NPC and turn it towards a character (the player, if omitted), wherever they are. */
    hold(npcId: CharacterIdType, characterId?: CharacterIdType): void {
        rpgoria.interaction.hold(npcId, characterId);
    },
    /** Let an NPC, or all of them, go back to what they were doing. */
    end(npcId?: CharacterIdType): void {
        rpgoria.interaction.end(npcId);
    },
};

const DEFAULT_WIDTH = 16;

/** Where an activity is, and how it starts. */
export interface ScrollActivityPlacement {
    /** The left side of the area, in pixels. */
    x: number;
    /** @default 16 */
    width?: number;
    /**
     * - `"enter"`: when the player walks into the area, `activityEntered` is emitted.
     * - `"interact"`: it is found by `scrolloria.interaction` when the player is near it.
     * - `"up"`, `"down"`: a door behind the characters, or an exit towards the screen. When the
     *   player turns in that direction inside the area, `activityEntered` is emitted. It is also
     *   found by `scrolloria.interaction`, but only inside the area.
     * @default "enter"
     */
    trigger?: "enter" | "interact" | "up" | "down";
}

/**
 * A NQTR activity with a place in the level. Add it to the `activities` of its room: NQTR decides when
 * it is available, Scrolloria detects that the player has reached it, and your game runs it.
 */
export class ScrollActivity extends ActivityBaseModel {
    /** Read by RPGoria. */
    readonly rpg: object;
    readonly scroll: ScrollActivityPlacement;

    constructor(
        id: string,
        onRun: OnRunEvent<ActivityInterface>,
        { scroll, ...props }: ActivityProps & { scroll: ScrollActivityPlacement },
    ) {
        super(id, onRun, props);
        const { x, width = DEFAULT_WIDTH, trigger = "enter" } = scroll;
        this.scroll = scroll;
        this.rpg = {
            x,
            y: 0,
            width,
            height: 1,
            unit: "pixel",
            trigger: trigger === "enter" ? "enter" : "interact",
        };
    }
}

/* Rooms */

export interface ChangeRoomOptions {
    /** Where the player appears. @default the entrance of the level */
    x?: number;
    /** @default the current one */
    facing?: ScrollFacing;
    /**
     * The direction to face before leaving, e.g. `"up"` towards a door.
     * @default the current one
     */
    leaveFacing?: ScrollFacing;
    /** Hide the old room, e.g. with a fade out. The room changes when the promise ends. */
    onLeave?: () => unknown;
    /**
     * Show the new room, e.g. with a fade in. It is also called if the room could not be changed, so
     * the screen is never left hidden.
     */
    onEnter?: () => unknown;
}

/**
 * Take the player to another room, with your own effects. The player can't move until the end.
 * Without effects, setting `navigator.currentRoom` is enough.
 * @returns `false` if the room has not changed.
 */
export function changeRoom(
    roomId: RoomIdType,
    { x, ...options }: ChangeRoomOptions = {},
): Promise<boolean> {
    return rpgoria.changeRoom(roomId, {
        ...options,
        position: x === undefined ? undefined : at(x),
    });
}
