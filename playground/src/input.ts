import { canvas } from "@drincs/pixi-vn";
import type { ImageSprite } from "@drincs/pixi-vn";
import { camera, movement, type ScrollFacing, scrolloria } from "@drincs/scrolloria";
import { closeDialogue, talk } from "./dialogue";

/* The buttons belong to the game: Scrolloria only receives what the player wants to do. */

const DIRECTIONS: Record<string, ScrollFacing> = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    // Up and down turn the character, and open the doors.
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
};

/** The action button: talk to the character in front, or use the object. */
async function act() {
    if (closeDialogue()) {
        return;
    }
    // Scrolloria stops the NPC and turns it. The rest is up to the game.
    const target = scrolloria.interaction.start();
    if (!target) {
        return;
    }
    movement.lock("mc");
    try {
        if (target.kind === "activity") {
            await target.activity.run({});
        } else if (scrolloria.behavior.get(target.characterId) === "follow") {
            await talk("Liam", "All right, I'm going back to my place.");
            scrolloria.behavior.stop(target.characterId);
        } else {
            await target.commitment?.run({});
        }
    } finally {
        movement.unlock("mc");
        if (target.kind === "character") {
            scrolloria.interaction.end(target.characterId);
        }
    }
}

export function bindKeyboard() {
    const controls = movement.createControls("mc");
    window.addEventListener("keydown", (event) => {
        const direction = DIRECTIONS[event.code];
        if (direction) {
            event.preventDefault();
            controls.press(direction);
        } else if (event.key === "Shift") {
            controls.setRunning(true);
        } else if (event.code === "Space" || event.key === "Enter") {
            // Otherwise it would press the last button clicked in the panel.
            event.preventDefault();
            if (!event.repeat) {
                void act();
            }
        }
    });
    window.addEventListener("keyup", (event) => {
        const direction = DIRECTIONS[event.code];
        if (direction) {
            controls.release(direction);
        } else if (event.key === "Shift") {
            controls.setRunning(false);
        }
    });
    // The keys released while the page is not focused are never notified.
    window.addEventListener("blur", controls.releaseAll);
}

/** The wheel of the mouse, or two fingers on a touchpad, over the game. */
export function bindWheel() {
    const game = document.getElementById("game") as HTMLElement;
    game.addEventListener(
        "wheel",
        (event) => {
            // Otherwise the page would scroll, or zoom with Ctrl.
            event.preventDefault();
            // Some browsers count the lines, not the pixels.
            const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1);
            // A notch is about 100 pixels: 1.2 times larger or smaller.
            camera.zoomBy(1.2 ** (-pixels / 100));
        },
        { passive: false },
    );
}

/** Click on the ground to go there, on a character to talk to it. */
export function bindPointer() {
    const { stage } = canvas.app;
    stage.eventMode = "static";
    stage.hitArea = canvas.app.screen;
    stage.on("pointerdown", async (event) => {
        if (closeDialogue()) {
            return;
        }
        const x = camera.toLevel(event.getLocalPosition(stage).x);
        const [character] = scrolloria.characters.getAt(x).filter((id) => id !== "mc");
        if (character) {
            const { status } = await movement.approach("mc", character);
            if (status === "reached") {
                await act();
            }
            return;
        }
        const marker = canvas.layers.get("markers")?.getChildByLabel("destination") as ImageSprite;
        void movement.moveTo("mc", x, { marker });
    });
}
