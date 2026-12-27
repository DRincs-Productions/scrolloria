import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { type MovementModel, rpgoria } from "@drincs/rpgoria";
import { layers } from "./camera";
import { characters } from "./characters";
import { levels } from "./levels";
import { behavior, changeRoom, interaction, setPlayer } from "./npc";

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
    camera?: {
        /**
         * The smallest value of `camera.zoom`. Below 1 the scene is smaller than the screen, so the
         * images must be larger than it.
         * @default 1
         */
        minZoom?: number;
        /** The largest value of `camera.zoom`. @default 4 */
        maxZoom?: number;
    };
}

/** The entry point of Scrolloria. To move the characters, use `movement`. */
export const scrolloria = {
    /** Configure Scrolloria. Call it after `Game.init`. */
    async init({
        player,
        movement = {},
        routine,
        camera = {},
    }: ScrolloriaOptions = {}): Promise<void> {
        setPlayer(player);
        await rpgoria.init({
            player,
            routine,
            camera: { axis: "x", minZoom: camera.minZoom ?? 1, maxZoom: camera.maxZoom ?? 4 },
            movement: { solidCharacters: false, ...movement, mode: "free" },
        });
    },
    levels,
    layers,
    characters,
    /** The routes of the NPCs. */
    routine: rpgoria.routine,
    behavior,
    interaction,
    changeRoom,
};

export { camera, type LayerOptions } from "./camera";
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
    type ApproachOptions,
    type Controls,
    type ControlsOptions,
    movement,
    type MoveToOptions,
    type TeleportDestination,
    type TeleportOptions,
    type TeleportResult,
} from "./movement";
export {
    type ChangeRoomOptions,
    type FollowOptions,
    type InteractionOptions,
    ScrollActivity,
    type ScrollActivityPlacement,
    type WanderArea,
    type WanderOptions,
} from "./npc";
export { ScrollCharacterSprite, type ScrollCharacterSpriteOptions } from "./ScrollCharacterSprite";
export type * from "./types";
export type {
    EncounterDecision,
    InteractionTarget,
    MovementModel,
    MoveToCancelReason,
    MoveToResult,
    OnCharacterRemove,
    TeleportStatus,
    VisualChanges,
    VisualState,
} from "@drincs/rpgoria";
