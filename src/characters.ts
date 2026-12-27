import type { CommitmentProps } from "@drincs/nqtr";
import type { RoomIdType } from "@drincs/nqtr/registries";
import type { CharacterIdType, CharacterInterface } from "@drincs/pixi-vn/characters";
import {
    type CharacterMapElement,
    CharacterMapStoredClass,
    RegisteredCharacterMapElements,
    RpgCommitment,
    rpgoria,
} from "@drincs/rpgoria";
import { at } from "./levels";
import { toCells, type WanderArea } from "./npc";
import type { ScrollFacing, ScrollMovement } from "./types";

export interface ScrollCharacterProps {
    /**
     * Where the character is at the beginning of the game. Only for the player: the NPCs are placed
     * by their NQTR commitments.
     */
    x?: number;
    /** @default "right" */
    facing?: ScrollFacing;
    /**
     * The width of the body in pixels, whatever the size of the image.
     * @default 16
     */
    width?: number;
    /**
     * Whether it blocks, and is blocked by, the other solid characters.
     * @default false
     */
    solid?: boolean;
    /** @default "walk" */
    movement?: ScrollMovement;
}

/**
 * A character that can walk in the levels. It describes the character, not its image: for that, see
 * `ScrollCharacterSprite`. Extend it to add your own properties.
 */
export class ScrollCharacter extends CharacterMapStoredClass {
    constructor(characterId: CharacterIdType, props: ScrollCharacterProps = {}) {
        super(characterId, {
            position: props.x === undefined ? undefined : at(props.x),
            facing: props.facing ?? "right",
            solid: props.solid,
            footprint: { width: props.width ?? 16, height: 1, unit: "pixel" },
            movement: props.movement,
        });
    }
}

/** The characters that can walk in the levels, one for each Pixi'VN character id. */
export const RegisteredScrollCharacters = {
    /**
     * Register one or more characters. If a character is already registered it is overwritten.
     * A character registered again finds the position it had.
     */
    add(...characters: (ScrollCharacter | ScrollCharacter[])[]): void {
        RegisteredCharacterMapElements.add(...characters.flat());
    },
    get<T extends ScrollCharacter = ScrollCharacter>(characterId: CharacterIdType): T | undefined {
        return RegisteredCharacterMapElements.get(characterId) as CharacterMapElement as
            | T
            | undefined;
    },
    has(characterId: CharacterIdType): boolean {
        return RegisteredCharacterMapElements.has(characterId);
    },
    keys(): CharacterIdType[] {
        return RegisteredCharacterMapElements.keys();
    },
    values<T extends ScrollCharacter = ScrollCharacter>(): T[] {
        return RegisteredCharacterMapElements.values() as CharacterMapElement[] as T[];
    },
    /** Unregister one or more characters, but keep their positions. */
    remove(...characters: (CharacterIdType | ScrollCharacter)[]): void {
        RegisteredCharacterMapElements.remove(...characters);
    },
    clear(): void {
        RegisteredCharacterMapElements.clear();
    },
};

/** A readonly copy of the state of a character. */
export interface ScrollCharacterState {
    readonly characterId: CharacterIdType;
    /** The room of the character according to NQTR. */
    readonly roomId: string | undefined;
    /** `true` if the character is in the current room. */
    readonly isPresent: boolean;
    /** The position in pixels, or `undefined` if the character is not in the current room. */
    readonly x: number | undefined;
    readonly facing: ScrollFacing;
    readonly isMoving: boolean;
    /** The id of the movement in use, or `null` when the character is still. */
    readonly movementId: string | null;
    readonly isTeleporting: boolean;
    readonly isLocked: boolean;
    /** `true` between `scrolloria.interaction.start` and `scrolloria.interaction.end`. */
    readonly isInteracting: boolean;
}

export const characters = {
    /** The registered characters that are in a room according to NQTR, including the player. */
    getByRoom(roomId: RoomIdType): readonly ScrollCharacter[] {
        return rpgoria.characters.getByRoom(
            roomId,
        ) as readonly CharacterMapElement[] as readonly ScrollCharacter[];
    },
    /** The registered characters in the current room, including the player. */
    get current(): readonly ScrollCharacter[] {
        return rpgoria.characters
            .current as readonly CharacterMapElement[] as readonly ScrollCharacter[];
    },
    /** The characters in a point of the current room (e.g. those under the pointer). */
    getAt(x: number): CharacterIdType[] {
        return rpgoria.characters.getAt(at(x));
    },
    /** A copy of the current state of a character, or `undefined` if it is not registered. */
    getState(characterId: CharacterIdType): ScrollCharacterState | undefined {
        const state = rpgoria.characters.getState(characterId);
        return (
            state &&
            Object.freeze({
                characterId: state.characterId,
                roomId: state.roomId,
                isPresent: state.isPresent,
                x: state.position?.x,
                facing: state.facing,
                isMoving: state.isMoving,
                movementId: state.movementId,
                isTeleporting: state.isTeleporting,
                isLocked: state.isLocked,
                isInteracting: state.isInteracting,
            })
        );
    },
    /** Permanently remove a character, its position and its images. */
    removeFromMap(characterId: CharacterIdType): void {
        rpgoria.characters.removeFromMap(characterId);
    },
};

export interface ScrollRoutePoint {
    x: number;
    /** How many seconds the character stays here. */
    wait?: number;
    /**
     * The direction to face here, e.g. `"up"` to look at a shop window while waiting.
     * @default the direction of the walk
     */
    facing?: ScrollFacing;
    /** Called when the character gets here in the current room, not while the room is not visible. */
    onReach?: (characterId: CharacterIdType) => void;
}

/** Where a character carries out its activity. */
export interface ScrollPlacement extends ScrollRoutePoint {
    /**
     * Where the character appears when it comes from another room, before walking to {@link x}.
     * @default the {@link x}
     */
    spawn?: number;
    /** Other points to reach in order, after {@link x}. */
    path?: ScrollRoutePoint[];
    /** Start again after the last point of the {@link path}. */
    loop?: boolean;
    /** Walk around freely after the end of the route, until the activity ends. */
    wander?: boolean | WanderArea;
    /**
     * The direction to face at the end of the route or, if there is a {@link path}, also in the
     * first point.
     */
    facing?: ScrollFacing;
    /** @default the `movement` of the character */
    movement?: ScrollMovement;
}

const toPoint = ({ x, wait, facing, onReach }: ScrollRoutePoint) => ({
    ...at(x),
    wait,
    facing,
    onReach,
});

/**
 * A NQTR commitment that also says where the character is inside the level.
 * @example
 * ```ts
 * new ScrollCommitment("emma_walk", "emma", {
 *     timeSlot: { from: 8, to: 12 },
 *     scroll: { x: 200, path: [{ x: 600, wait: 2 }], loop: true },
 * });
 * ```
 */
export class ScrollCommitment extends RpgCommitment {
    constructor(
        id: string,
        character:
            | (CharacterInterface | CharacterIdType)
            | (CharacterInterface | CharacterIdType)[]
            | undefined,
        { scroll, ...props }: CommitmentProps & { scroll: ScrollPlacement },
    ) {
        super(id, character, {
            ...props,
            rpg: {
                position: toPoint(scroll),
                spawn: scroll.spawn === undefined ? undefined : at(scroll.spawn),
                path: scroll.path?.map(toPoint),
                loop: scroll.loop,
                wander: typeof scroll.wander === "object" ? toCells(scroll.wander) : scroll.wander,
                facing: scroll.facing,
                movement: scroll.movement,
            },
        });
    }
}
