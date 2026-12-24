import type { ActiveScheduling } from "@drincs/nqtr";
import type { RoomIdType } from "@drincs/nqtr/registries";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { type MoveToResult, movement as rpg, type TeleportStatus } from "@drincs/rpgoria";
import { updateCamera } from "./camera";
import { at } from "./levels";
import type { MovementOptions, ScrollDirection, ScrollMovement } from "./types";

export interface TeleportDestination {
    x: number;
    /** @default the current room of the character */
    roomId?: RoomIdType;
    /** @default the current one */
    facing?: ScrollDirection;
}

export interface TeleportOptions {
    /**
     * When an NPC goes to another room, how long it stays there before going back to its routine.
     * Use `{}` to keep it there until its next teleport.
     * @default one `defaultTimeSpent` of NQTR, from now
     */
    schedule?: ActiveScheduling;
}

export interface TeleportResult {
    status: TeleportStatus;
    /** The effective position in pixels, if the character has one. */
    x?: number;
    /** The room of the character after the operation. */
    roomId?: string;
}

export interface KeyboardOptions {
    /**
     * The `KeyboardEvent.code` of the keys of each direction.
     * @default the arrows, A and D
     */
    keys?: Partial<Record<ScrollDirection, string[]>>;
    /**
     * The keys to hold to use the `runMovement`. An empty array disables it.
     * @default ["ShiftLeft", "ShiftRight"]
     */
    runKeys?: string[];
    /** @default "run" */
    runMovement?: ScrollMovement;
    /** @default the `movement` of the character */
    movement?: ScrollMovement;
    /** @default window */
    target?: EventTarget;
}

/** Move the characters. A new command replaces the previous one of the same character. */
export const movement = {
    /**
     * Walk in a direction until the next command. It is ignored while the character is locked or is
     * teleporting.
     * @param direction `"stop"` stops the character, but not a `moveTo`.
     */
    setDirection(
        characterId: CharacterIdType,
        direction: ScrollDirection | "stop",
        options?: MovementOptions,
    ): void {
        rpg.setDirection(characterId, direction, options);
    },
    /**
     * Walk to a point of the current room. If it can't be reached, the character goes to the nearest
     * one that can.
     */
    moveTo(
        characterId: CharacterIdType,
        x: number,
        options?: MovementOptions,
    ): Promise<MoveToResult> {
        return rpg.moveTo(characterId, at(x), options);
    },
    /** Cancel the `moveTo` of a character. It resolves when the character is still. */
    cancelMoveTo(characterId: CharacterIdType): Promise<void> {
        return rpg.cancelMoveTo(characterId);
    },
    /**
     * Put a character in a point, immediately and also in another room. An NPC in another room gets
     * a temporary NQTR commitment; the player changes the NQTR current room.
     */
    async teleport(
        characterId: CharacterIdType,
        { x, roomId, facing }: TeleportDestination,
        options?: TeleportOptions,
    ): Promise<TeleportResult> {
        const { status, position, ...result } = await rpg.teleport(
            characterId,
            { ...at(x), roomId, facing },
            options,
        );
        updateCamera();
        return { status, x: position?.x, roomId: result.roomId };
    },
    /** Turn a character without moving it. It is ignored while the character is moving. */
    face(characterId: CharacterIdType, direction: ScrollDirection): void {
        rpg.face(characterId, direction);
    },
    /** Prevent a character, or all the registered ones, from moving (e.g. during a dialogue). */
    lock(characterId?: CharacterIdType): void {
        rpg.lock(characterId);
    },
    /** Let a character, or all the registered ones, move again. */
    unlock(characterId?: CharacterIdType): void {
        rpg.unlock(characterId);
    },
    /**
     * Control a character with the keyboard.
     * @returns A function that releases the keyboard.
     */
    bindKeyboard(
        characterId: CharacterIdType,
        { keys, ...options }: KeyboardOptions = {},
    ): () => void {
        return rpg.bindKeyboard(characterId, { ...options, keys: { ...keys, up: [], down: [] } });
    },
    /**
     * Advance the simulation. Only with `updateMode: "manual"`.
     * @param deltaTime The seconds elapsed since the previous call.
     */
    update(deltaTime: number): void {
        rpg.update(deltaTime);
        updateCamera();
    },
};
