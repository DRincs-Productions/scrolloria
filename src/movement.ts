import type { ActiveScheduling } from "@drincs/nqtr";
import type { RoomIdType } from "@drincs/nqtr/registries";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { type MoveToResult, movement as rpg, type TeleportStatus } from "@drincs/rpgoria";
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

export interface ControlsOptions {
    /** @default the `movement` of the character */
    movement?: ScrollMovement;
    /** The movement used while running. @default "run" */
    runMovement?: ScrollMovement;
}

/** Turns the buttons of any device (keyboard, gamepad, touch) into the movement of a character. */
export interface Controls {
    /** A direction starts to be held. Left and right together cancel each other. */
    press(direction: ScrollDirection): void;
    release(direction: ScrollDirection): void;
    /** Use the `runMovement`, or go back to walking. */
    setRunning(isRunning: boolean): void;
    /** Release everything, e.g. when the page loses the focus. */
    releaseAll(): void;
    /** Release everything and stop working. */
    dispose(): void;
}

export interface MoveToOptions extends MovementOptions {
    /**
     * Shows where the character is going: add it, hidden, to a layer created with `saved: false`.
     * It is moved horizontally, shown during the movement and hidden at the end.
     */
    marker?: { x: number; visible: boolean };
}

export interface ApproachOptions extends MovementOptions {
    /** The space to leave, in pixels. @default 4 */
    distance?: number;
}

/** The height of the marker is chosen by the game. */
const horizontal = (marker: { x: number; visible: boolean }) => ({
    y: 0,
    get x() {
        return marker.x;
    },
    set x(value) {
        marker.x = value;
    },
    get visible() {
        return marker.visible;
    },
    set visible(value) {
        marker.visible = value;
    },
});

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
        { marker, ...options }: MoveToOptions = {},
    ): Promise<MoveToResult> {
        return rpg.moveTo(characterId, at(x), { ...options, marker: marker && horizontal(marker) });
    },
    /**
     * Walk near a character, even if it moves in the meantime, and turn towards it: e.g. when the
     * player clicks on it.
     */
    approach(
        characterId: CharacterIdType,
        targetId: CharacterIdType,
        options?: ApproachOptions,
    ): Promise<MoveToResult> {
        return rpg.approach(characterId, targetId, options);
    },
    /** Cancel the `moveTo` or the `approach` of a character. It resolves when the character is still. */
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
     * Connect your buttons to a character. It remembers the directions that are held, so that the
     * character starts again after an unlock or a teleport.
     */
    createControls(characterId: CharacterIdType, options?: ControlsOptions): Controls {
        return rpg.createControls(characterId, options);
    },
    /**
     * Advance the simulation. Only with `updateMode: "manual"`.
     * @param deltaTime The seconds elapsed since the previous call.
     */
    update(deltaTime: number): void {
        rpg.update(deltaTime);
    },
};
