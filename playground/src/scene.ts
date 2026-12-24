import { navigator, timeTracker } from "@drincs/nqtr";
import { canvas, Game, ImageSprite } from "@drincs/pixi-vn";
import {
    addMovementHandler,
    camera,
    movement,
    ScrollCharacterSprite,
    scrolloria,
} from "@drincs/scrolloria";
import { CHARACTERS, LEVEL_WIDTH } from "./world";

/** The height of the ground the characters walk on. */
const FLOOR = 160;

async function image(alias: string, x: number, y: number, label = alias) {
    const sprite = new ImageSprite({ anchor: { x: 0, y: 1 } }, alias);
    sprite.label = label;
    sprite.position.set(x, y);
    await sprite.load();
    return sprite;
}

/** From the farthest to the nearest: each layer follows the camera at its own speed. */
export async function createScene() {
    const { street } = LEVEL_WIDTH;
    const sky = scrolloria.layers.create("sky", { parallax: 0 });
    sky.addChild(await image("sky", 0, 180));

    for (const [id, parallax] of [
        ["hills-far", 0.2],
        ["hills-near", 0.5],
    ] as const) {
        const hills = scrolloria.layers.create(id, { parallax });
        for (let x = 0; x < street * parallax + 320; x += 320) {
            hills.addChild(await image(id, x, 180));
        }
    }

    const ground = scrolloria.layers.create("ground");
    for (let x = 0; x < street; x += 64) {
        ground.addChild(await image("ground", x, 180));
    }
    for (const x of [140, 164, 500, 900]) {
        ground.addChild(await image("crate", x, FLOOR - 6, "street"));
    }
    for (const x of [90, 220, 400, 540]) {
        ground.addChild(await image("tree", x, FLOOR - 6, "park"));
    }

    const people = scrolloria.layers.create("people", { type: "characters" });
    // The player is the last one, in front of the others.
    for (const characterId of [...CHARACTERS].reverse()) {
        people.addChild(
            new ScrollCharacterSprite({ characterId, defaultSpritesheet: characterId, y: FLOOR }),
        );
    }
}

/** Show only what belongs to the current room. */
function showRoom() {
    for (const child of canvas.layers.get("ground")?.children ?? []) {
        child.visible = child.label === "ground" || child.label === navigator.currentRoomId;
    }
}

export function startGame(log: (message: string) => void) {
    canvas.app.ticker.add(showRoom);

    addMovementHandler({
        event: "positionChanged",
        actor: "player",
        handler: ({ from, to }) => {
            const room = navigator.currentRoomId;
            if (room === "street" && to > from && to > LEVEL_WIDTH.street - 12) {
                navigator.currentRoom = "park";
            } else if (room === "park" && to < from && to < 12) {
                navigator.currentRoom = "street";
            }
        },
    });
    addMovementHandler({
        event: "characterEncounter",
        actor: "player",
        handler: ({ otherId }) => log(`You met ${otherId}`),
    });
    addMovementHandler({
        event: "moveToCompleted",
        actor: "player",
        handler: ({ result }) => log(`moveTo: ${result.status}`),
    });

    movement.bindKeyboard("mc");
    const { stage } = canvas.app;
    stage.eventMode = "static";
    stage.hitArea = canvas.app.screen;
    stage.on("pointerdown", (event) => {
        void movement.moveTo("mc", camera.x + event.getLocalPosition(stage).x);
    });
}

export function advanceTime(hours: number) {
    timeTracker.increaseTime(hours);
}

const SAVE_KEY = "scrolloria-playground";
export async function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(await Game.exportGameState()));
}
export async function load() {
    const data = localStorage.getItem(SAVE_KEY);
    if (data) {
        await Game.restoreGameState(Game.jsonToGameState(data));
    }
}
export const hasSave = () => localStorage.getItem(SAVE_KEY) !== null;
