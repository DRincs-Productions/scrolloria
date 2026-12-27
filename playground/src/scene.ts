import { navigator, timeTracker } from "@drincs/nqtr";
import { canvas, Game, ImageSprite } from "@drincs/pixi-vn";
import {
    addMovementHandler,
    ScrollCharacterSprite,
    scrolloria,
} from "@drincs/scrolloria";
import { bindKeyboard, bindPointer, bindWheel } from "./input";
import { CHARACTERS, DOOR, LEVEL_WIDTH } from "./world";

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
    ground.addChild(await image("house", DOOR.street - 56, FLOOR - 6, "street"));
    ground.addChild(await image("house-inside", 0, 180, "house"));
    for (const x of [140, 164, 500, 900]) {
        ground.addChild(await image("crate", x, FLOOR - 6, "street"));
    }
    for (const x of [90, 220, 400, 540]) {
        ground.addChild(await image("tree", x, FLOOR - 6, "park"));
    }

    ground.addChild(await image("sign", 112, FLOOR - 4, "street"));

    // The destination of the clicks. It is temporary, so it is not saved.
    const markers = scrolloria.layers.create("markers", { saved: false });
    const marker = new ImageSprite({ anchor: { x: 0.5, y: 0.5 }, visible: false }, "marker");
    marker.label = "destination";
    marker.y = FLOOR;
    markers.addChild(marker);
    await marker.load();

    // In the house there is no door: a triangle shows the way out.
    const exit = new ImageSprite({ anchor: { x: 0.5, y: 0 }, visible: false }, "exit");
    exit.label = "exit";
    exit.x = DOOR.house;
    markers.addChild(exit);
    await exit.load();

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
    const exit = canvas.layers.get("markers")?.getChildByLabel("exit");
    if (exit) {
        exit.visible = navigator.currentRoomId === "house";
        // Up and down, once per second.
        exit.y = FLOOR + 5 + 3 * Math.sin((performance.now() / 1000) * 2 * Math.PI);
    }
}

export function startGame(log: (message: string) => void) {
    canvas.app.ticker.add(showRoom);

    // Scrolloria says that the player has reached an activity, the game runs it.
    addMovementHandler({
        event: "activityEntered",
        handler: ({ activity }) => void activity.run({}),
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

    bindKeyboard();
    bindPointer();
    bindWheel();
}

export function advanceTime(hours: number) {
    timeTracker.increaseTime(hours);
}

// The old saves do not have the house.
const SAVE_KEY = "scrolloria-playground-2";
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
