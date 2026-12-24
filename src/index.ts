import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { canvas, UPDATE_PRIORITY } from "@drincs/pixi-vn/canvas";
import { type MovementModel, rpgoria } from "@drincs/rpgoria";
import { initCamera, layers, updateCamera } from "./camera";
import { characters } from "./characters";
import { levels } from "./levels";

export interface ScrolloriaOptions {
    /**
     * The id of the character controlled by the player. Its room is always the NQTR current room.
     * Every other character is an NPC, placed by its NQTR commitments.
     */
    player?: CharacterIdType;
    movement?: {
        /** Additional movement models, or replacements for `walk` (96 px/s) and `run` (176 px/s). */
        models?: MovementModel[];
        /**
         * - `"auto"`: updated by the Pixi'VN ticker.
         * - `"manual"`: you call `movement.update(deltaTime)`.
         * @default "auto"
         */
        updateMode?: "auto" | "manual";
        /**
         * If `true`, new characters are solid unless they say otherwise.
         * @default false
         */
        solidCharacters?: boolean;
    };
    routine?: {
        /**
         * How many seconds of walking correspond to one unit of NQTR time. It is used to know how
         * far an NPC went while its room was not visible.
         * @default 60
         */
        secondsPerTimeUnit?: number;
    };
}

/** The entry point of Scrolloria. To move the characters, use `movement`. */
export const scrolloria = {
    /** Configure Scrolloria. Call it after `Game.init`. */
    async init({ player, movement = {}, routine }: ScrolloriaOptions = {}): Promise<void> {
        await rpgoria.init({
            player,
            routine,
            movement: { solidCharacters: false, ...movement, mode: "free" },
        });
        if (canvas.isInitialized) {
            const { ticker } = canvas.app;
            ticker.remove(updateCamera);
            if (movement.updateMode !== "manual") {
                // After the movement of the same frame.
                ticker.add(updateCamera, undefined, UPDATE_PRIORITY.LOW);
            }
        }
        initCamera(player);
    },
    levels,
    layers,
    characters,
    /** The routes of the NPCs. */
    routine: rpgoria.routine,
};

export { camera, type LayerOptions, type ScrolloriaGameState } from "./camera";
export {
    RegisteredScrollCharacters,
    ScrollCharacter,
    type ScrollCharacterProps,
    type ScrollCharacterState,
    ScrollCommitment,
    type ScrollPlacement,
    type ScrollRoutePoint,
} from "./characters";
export {
    addMovementHandler,
    type ScrollEventName,
    type ScrollEvents,
    type ScrollHandlerOptions,
} from "./events";
export type { LevelData, LevelSource } from "./levels";
export {
    type KeyboardOptions,
    movement,
    type TeleportDestination,
    type TeleportOptions,
    type TeleportResult,
} from "./movement";
export { ScrollCharacterSprite, type ScrollCharacterSpriteOptions } from "./ScrollCharacterSprite";
export type * from "./types";
export type {
    EncounterDecision,
    MovementModel,
    MoveToCancelReason,
    MoveToResult,
    OnCharacterRemove,
    TeleportStatus,
    VisualChanges,
    VisualState,
} from "@drincs/rpgoria";
