import type { Container } from "@drincs/pixi-vn/canvas";
import type { CharacterIdType } from "@drincs/pixi-vn/characters";
import {
    type OnCharacterRemove,
    removeCharacterView,
    camera as rpgCamera,
    rpgoria,
} from "@drincs/rpgoria";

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
    /**
     * If `false`, the content is not saved, and loading a save doesn't touch it: for the temporary
     * things, like the marker of a destination. Not for `type: "characters"`.
     * @default true
     */
    saved?: boolean;
}

export const layers = {
    /**
     * Create a layer that scrolls with the camera, above the existing ones. Its content is saved, so
     * it must be made of Pixi'VN components.
     * @throws {PixiError} if the id is already used by another layer.
     */
    create(id: string, options: LayerOptions = {}): Container<any> {
        const { parallax, type, saved, onCharacterRemove = removeCharacterView } = options;
        return rpgoria.layers.create(
            id,
            type === "characters"
                ? { type, sortMode: "none", parallax, onCharacterRemove }
                : { parallax, saved },
        );
    },
};

export const camera = {
    /** The left side of the visible area, in pixels. Setting it stops following the character. */
    get x(): number {
        return rpgCamera.x;
    },
    set x(value: number) {
        rpgCamera.x = value;
    },
    /**
     * How much the layers are enlarged, inside the limits set in `scrolloria.init`. The bottom of
     * the screen stays where it is, so the ground is always visible. Setting it has an immediate
     * effect: for a smooth one use `zoomTo` or `zoomBy`.
     * @default 1
     */
    get zoom(): number {
        return rpgCamera.zoom;
    },
    set zoom(value: number) {
        rpgCamera.zoom = value;
    },
    /** Reach a zoom smoothly. Calling it again, also before the end, changes the value to reach. */
    zoomTo(value: number): void {
        rpgCamera.zoomTo(value);
    },
    /**
     * Multiply the zoom smoothly: more than 1 enlarges, less than 1 reduces. Close calls add up, so
     * it can be connected to the wheel of the mouse, to a pinch or to two buttons.
     * @example
     * ```ts
     * element.addEventListener("wheel", (event) => {
     *     event.preventDefault();
     *     camera.zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2);
     * }, { passive: false });
     * ```
     */
    zoomBy(factor: number): void {
        rpgCamera.zoomBy(factor);
    },
    /** The character kept in the center of the screen. */
    get target(): CharacterIdType | undefined {
        return rpgCamera.target;
    },
    /**
     * Keep a character in the center of the screen, without going beyond the limits of the level. A
     * level smaller than the screen is centered. At the beginning the camera follows the player.
     */
    follow(characterId: CharacterIdType): void {
        rpgCamera.follow(characterId);
    },
    /** The point of the level under a point of the canvas: it turns a click into a destination. */
    toLevel(x: number): number {
        return rpgCamera.toMap({ x, y: 0 }).x;
    },
    /** The point of the canvas where a point of the level is drawn. */
    toScreen(x: number): number {
        return rpgCamera.toScreen({ x, y: 0 }).x;
    },
};
