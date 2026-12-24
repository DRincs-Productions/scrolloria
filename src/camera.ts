import { navigator } from "@drincs/nqtr/handlers";
import { createExportableElement, Game } from "@drincs/pixi-vn";
import type { GameState, GameStepStateData } from "@drincs/pixi-vn";
import { canvas } from "@drincs/pixi-vn/canvas";
import type { Container } from "@drincs/pixi-vn/canvas";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import { type OnCharacterRemove, removeCharacterView, rpgoria } from "@drincs/rpgoria";
import { widthOf } from "./levels";

export interface ScrolloriaGameState {
    x: number;
    target?: string;
    /** The parallax of each layer. */
    parallax: { [layerId: string]: number };
}

declare module "@drincs/pixi-vn" {
    interface GameState {
        /** The Scrolloria game state (the camera). */
        scrolloria?: ScrolloriaGameState;
    }
    interface GameStepStateData {
        /** The Scrolloria game state of the step, rewound when the player goes back. */
        scrolloria?: ScrolloriaGameState;
    }
}

const emptyState = (): ScrolloriaGameState => ({ x: 0, parallax: {} });
let state = emptyState();
let player: string | undefined;

export interface LayerOptions {
    /**
     * How much the layer follows the camera: 0 is still (e.g. the sky), 0.5 moves at half speed
     * (e.g. the hills), 1 is the place where the characters walk.
     * @default 1
     */
    parallax?: number;
    /**
     * `"characters"` for the layers with the images of the characters, which must be its direct
     * children.
     * @default "static"
     */
    type?: "characters" | "static";
    /**
     * Only with `type: "characters"`: how to remove the image of a character.
     * @default it removes the direct children with its `characterId`
     */
    onCharacterRemove?: OnCharacterRemove;
}

export const layers = {
    /**
     * Create a layer that scrolls with the camera, above the existing ones. Its content is saved, so
     * it must be made of Pixi'VN components.
     * @throws {PixiError} if the id is already used by another layer.
     */
    create(id: string, options: LayerOptions = {}): Container<any> {
        const { parallax = 1, type, onCharacterRemove = removeCharacterView } = options;
        const layer = rpgoria.layers.create(
            id,
            type === "characters" ? { type, sortMode: "none", onCharacterRemove } : {},
        );
        state.parallax[id] = parallax;
        updateCamera();
        return layer;
    },
};

export const camera = {
    /** The left side of the visible area, in pixels. Setting it stops following the character. */
    get x(): number {
        return state.x;
    },
    set x(value: number) {
        state.target = undefined;
        state.x = value;
        updateCamera();
    },
    /** The character kept in the center of the screen. */
    get target(): CharacterIdType | undefined {
        return state.target as CharacterIdType | undefined;
    },
    /**
     * Keep a character in the center of the screen, without going beyond the limits of the level.
     * At the beginning the camera follows the player.
     */
    follow(characterId: CharacterIdType): void {
        state.target = characterId;
        updateCamera();
    },
};

export function initCamera(playerId: string | undefined) {
    player = playerId;
    state.target = playerId;
    updateCamera();
}

export function updateCamera() {
    if (!canvas.isInitialized) {
        return;
    }
    const x =
        state.target === undefined
            ? state.x
            : rpgoria.characters.getState(state.target as CharacterIdType)?.position?.x;
    if (x !== undefined) {
        const { width: screen } = canvas;
        const left = state.target === undefined ? x : x - screen / 2;
        const width = widthOf(navigator.currentRoomId);
        state.x =
            width === undefined ? left : Math.max(0, Math.min(left, Math.max(0, width - screen)));
    }
    for (const [id, parallax] of Object.entries(state.parallax)) {
        const layer = canvas.layers.get(id);
        if (layer) {
            // Whole pixels, or the pixel art would flicker.
            layer.x = -Math.round(state.x * parallax);
        }
    }
}

const onExport = (data: GameState | GameStepStateData) => {
    data.scrolloria = createExportableElement(state);
};
const onRestore = (data: GameState | GameStepStateData) => {
    state = data.scrolloria
        ? createExportableElement(data.scrolloria)
        : { ...emptyState(), target: player, parallax: state.parallax };
};
Game.addOnExportGameState(onExport);
Game.addOnExportGameStepState(onExport);
Game.addOnRestoreGameState(onRestore);
Game.addOnRestoreGameStepState(onRestore);
Game.addOnRestoreGameState(updateCamera, { timing: "after" });
Game.addOnRestoreGameStepState(updateCamera, { timing: "after" });
Game.addOnClear(() => {
    // The layers are emptied, but they still exist.
    state = { ...emptyState(), target: player, parallax: state.parallax };
});
