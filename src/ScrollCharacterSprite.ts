import { canvasComponentDecorator, getSpritesheet } from "@drincs/pixi-vn/canvas";
import {
    CharacterAnimatedSprite,
    type CharacterAnimatedSpriteOptions,
    type VisualChanges,
    type VisualState,
} from "@drincs/rpgoria";
import type { ScrollDirection } from "./types";

export type ScrollCharacterSpriteOptions = CharacterAnimatedSpriteOptions;

/**
 * The image of a character, that must be a direct child of a layer with `type: "characters"`.
 * Scrolloria changes its `x` and its animation; the `y` is yours, and is the ground under its feet.
 *
 * The animations of the spritesheet are `walk_left`, `walk_right`, `idle_left`, `idle_right`,
 * `idle_up` and `idle_down`. Without the last two, the character keeps looking to the side.
 * If there are none for the left (e.g. only `walk` and `idle`), the images must face right and are
 * mirrored.
 * @example
 * ```ts
 * people.addChild(
 *     new ScrollCharacterSprite({ characterId: "mc", defaultSpritesheet: "mc", y: 150 }),
 * );
 * ```
 */
@canvasComponentDecorator({ name: "ScrollCharacterSprite" })
export class ScrollCharacterSprite extends CharacterAnimatedSprite {
    private isMirrored = false;
    private lastState?: VisualState;
    private side: ScrollDirection = "right";

    override async load(): Promise<void> {
        await super.load();
        if (this.haveEmptyTexture) {
            return;
        }
        const { data } = await getSpritesheet(this.defaultSpritesheet);
        const names = Object.keys(data.animations ?? {});
        this.isMirrored = !names.some((name) => name === "left" || name.endsWith("_left"));
        if (this.lastState && !this.destroyed) {
            this.mirror();
        }
    }

    protected override animationNames(state: VisualState): string[] {
        return [
            ...super.animationNames(state),
            ...super.animationNames({ ...state, facing: this.side }),
        ];
    }

    private mirror() {
        if (this.isMirrored) {
            this.scale.x = Math.abs(this.scale.x) * (this.side === "left" ? -1 : 1);
        }
    }

    override onVisualUpdate(state: VisualState, changes: VisualChanges): void {
        const { y } = this;
        if (state.facing === "left" || state.facing === "right") {
            this.side = state.facing;
        }
        super.onVisualUpdate(state, changes);
        this.y = y;
        this.lastState = state;
        this.mirror();
    }
}
