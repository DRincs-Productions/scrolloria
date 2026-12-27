import { navigator, timeTracker } from "@drincs/nqtr";
import { Game } from "@drincs/pixi-vn";
import { CanvasManagerStatic } from "@drincs/pixi-vn/canvas";
import PIXI from "@drincs/pixi-vn/pixi.js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
    addMovementHandler,
    camera,
    movement,
    RegisteredScrollCharacters,
    ScrollCharacter,
    ScrollCharacterSprite,
    scrolloria,
} from "../src";

const state = (id: "mc" | "emma" | string) => scrolloria.characters.getState(id);

function run(seconds: number) {
    for (let i = 0; i < Math.round(seconds / 0.02); i++) {
        movement.update(0.02);
    }
}

async function settle<T>(promise: Promise<T>): Promise<T> {
    let done = false;
    void promise.finally(() => {
        done = true;
    });
    for (let i = 0; i < 1000 && !done; i++) {
        movement.update(0.02);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
    }
    return promise;
}

beforeEach(async () => {
    const manager = CanvasManagerStatic as unknown as { _app: unknown; _isInitialized: boolean };
    manager._app = { stage: new PIXI.Container(), ticker: new PIXI.Ticker() };
    manager._isInitialized = true;
    CanvasManagerStatic.canvasWidth = 320;
    CanvasManagerStatic.canvasHeight = 180;
    RegisteredScrollCharacters.clear();
    Game.clear();
    timeTracker.initialize({ dayStartTime: 0, dayEndTime: 24, defaultTimeSpent: 1 });
    timeTracker.currentTime = 8;
    navigator.currentRoom = "street";
    scrolloria.levels.register("street", {
        width: 1000,
        walls: [{ x: 600, width: 20 }],
        entrances: { default: 50, park: 990 },
    });
    scrolloria.levels.register("park", { width: 500, entrances: { default: 20 } });
    await scrolloria.init({
        player: "mc",
        movement: { updateMode: "manual", models: [{ id: "walk", speed: 100 }] },
    });
    RegisteredScrollCharacters.add(
        new ScrollCharacter("mc", { x: 50 }),
        new ScrollCharacter("emma"),
    );
});

describe("movement", () => {
    test("left, right and stop", () => {
        expect(state("mc")).toMatchObject({ x: 50, facing: "right", isMoving: false });
        movement.setDirection("mc", "right");
        run(1);
        expect(state("mc")?.x).toBeCloseTo(150);
        expect(state("mc")).toMatchObject({ facing: "right", movementId: "walk" });
        movement.setDirection("mc", "left");
        run(0.5);
        expect(state("mc")?.x).toBeCloseTo(100);
        expect(state("mc")?.facing).toBe("left");
        movement.setDirection("mc", "stop");
        run(1);
        expect(state("mc")?.x).toBeCloseTo(100);
        expect(state("mc")?.isMoving).toBe(false);
    });

    test("the limits of the level and the walls stop the character", async () => {
        movement.setDirection("mc", "left");
        run(1);
        expect(state("mc")?.x).toBeCloseTo(8);
        await expect(settle(movement.moveTo("mc", 800))).resolves.toEqual({
            status: "reached_nearest",
        });
        const x = state("mc")?.x ?? 0;
        expect(x).toBeGreaterThan(570);
        expect(x).toBeLessThanOrEqual(592);
    });

    test("moveTo reaches the exact point, through the other characters", async () => {
        const encounters: string[] = [];
        const remove = addMovementHandler({
            event: "characterEncounter",
            actor: "player",
            handler: ({ otherId, willBlock }) => {
                expect(willBlock).toBe(false);
                encounters.push(otherId);
            },
        });
        await expect(settle(movement.moveTo("mc", 412.5))).resolves.toEqual({ status: "reached" });
        remove();
        expect(state("mc")?.x).toBe(412.5);
        expect(encounters).toContain("emma");
    });

    test("the events have only one dimension", () => {
        const handler = vi.fn();
        const remove = addMovementHandler({ event: "positionChanged", characterId: "mc", handler });
        movement.setDirection("mc", "right");
        run(0.02);
        remove();
        expect(handler).toHaveBeenCalledExactlyOnceWith({ characterId: "mc", from: 50, to: 52 });
    });

    test("the controls and the marker", async () => {
        const controls = movement.createControls("mc");
        controls.press("right");
        run(0.1);
        expect(state("mc")?.x).toBeCloseTo(60);
        controls.dispose();
        run(0.1);
        expect(state("mc")?.isMoving).toBe(false);
        const marker = { x: 0, y: 150, visible: false };
        const walk = movement.moveTo("mc", 100, { marker });
        expect(marker).toEqual({ x: 100, y: 150, visible: true });
        await settle(walk);
        expect(marker.visible).toBe(false);
    });

    test("solid characters block each other", () => {
        RegisteredScrollCharacters.add(
            new ScrollCharacter("mc", { solid: true }),
            new ScrollCharacter("emma", { solid: true }),
        );
        const by = vi.fn();
        const remove = addMovementHandler({
            event: "movementBlocked",
            characterId: "mc",
            handler: ({ otherId }) => by(otherId),
        });
        movement.setDirection("mc", "right");
        run(3);
        remove();
        expect(by).toHaveBeenCalledWith("emma");
    });
});

describe("looking up and down", () => {
    test("the character turns without moving", () => {
        const blocked = vi.fn();
        const remove = addMovementHandler({ event: "movementBlocked", handler: blocked });
        movement.setDirection("mc", "up");
        expect(state("mc")).toMatchObject({ x: 50, facing: "up", isMoving: false });
        run(1);
        expect(state("mc")).toMatchObject({ x: 50, facing: "up", isMoving: false });
        movement.setDirection("mc", "right");
        run(0.1);
        movement.setDirection("mc", "down");
        run(1);
        remove();
        expect(state("mc")).toMatchObject({ x: 60, facing: "down", isMoving: false });
        expect(blocked).not.toHaveBeenCalled();
    });

    test("the controls: walking comes first, at full speed", () => {
        const controls = movement.createControls("mc");
        controls.press("up");
        controls.press("right");
        run(0.5);
        expect(state("mc")?.x).toBeCloseTo(100);
        expect(state("mc")?.facing).toBe("right");
        controls.press("down");
        run(0.1);
        expect(state("mc")).toMatchObject({ facing: "right", isMoving: true });
        controls.release("down");
        controls.release("right");
        run(0.1);
        expect(state("mc")).toMatchObject({ facing: "up", isMoving: false });
        controls.release("up");
        run(0.1);
        expect(state("mc")?.facing).toBe("up");
        controls.dispose();
        controls.press("down");
        expect(state("mc")?.facing).toBe("up");
    });

    test("an NPC turns in a point of its route, then continues", () => {
        run(1.5);
        expect(state("emma")).toMatchObject({ x: 300, facing: "up", isMoving: false });
        run(1);
        expect(state("emma")).toMatchObject({ facing: "left", isMoving: true });
    });

    test("a door opens by looking up in front of it, or with the action button", async () => {
        const entered = vi.fn();
        const remove = addMovementHandler({
            event: "activityEntered",
            handler: ({ activity }) => entered(activity.id),
        });
        movement.setDirection("mc", "up");
        movement.setDirection("emma", "up");
        await movement.teleport("mc", { x: 390 });
        movement.setDirection("mc", "up");
        expect(scrolloria.interaction.find()).toBeUndefined();
        await movement.teleport("mc", { x: 410 });
        movement.setDirection("mc", "down");
        movement.lock("mc");
        movement.setDirection("mc", "up");
        movement.unlock("mc");
        expect(entered).not.toHaveBeenCalled();
        const target = scrolloria.interaction.find();
        expect(target).toMatchObject({ kind: "activity", activity: { id: "door" } });
        movement.setDirection("mc", "up");
        movement.setDirection("mc", "up");
        remove();
        expect(entered.mock.calls).toEqual([["door"], ["door"]]);
    });

    test("the character turns to the door before leaving, even if it was walking", async () => {
        await movement.teleport("mc", { x: 402 });
        movement.setDirection("mc", "right");
        run(0.04);
        let leaving: unknown;
        const change = scrolloria.changeRoom("park", {
            leaveFacing: "up",
            facing: "down",
            onLeave: () => {
                run(0.1);
                leaving = state("mc");
            },
        });
        await change;
        run(0.1);
        expect(leaving).toMatchObject({ roomId: "street", x: 406, facing: "up", isMoving: false });
        expect(state("mc")).toMatchObject({ roomId: "park", x: 20, facing: "down" });
    });
});

describe("rooms and routines", () => {
    test("an NPC follows its route, then goes to the other room", async () => {
        expect(state("emma")).toMatchObject({ roomId: "street", x: 200 });
        run(0.5);
        expect(state("emma")?.x).toBeGreaterThan(220);
        timeTracker.currentTime = 12;
        run(0.02);
        expect(state("emma")).toMatchObject({ roomId: "park", isPresent: false, x: undefined });
        navigator.currentRoom = "park";
        run(1);
        expect(state("mc")?.x).toBe(20);
        expect(state("emma")).toMatchObject({ x: 60, facing: "left", isPresent: true });
        navigator.currentRoom = "street";
        run(0.02);
        expect(state("mc")?.x).toBe(990);
    });

    test("teleport", async () => {
        await expect(movement.teleport("mc", { x: 100, roomId: "park" })).resolves.toEqual({
            status: "reached",
            x: 100,
            roomId: "park",
        });
        expect(navigator.currentRoomId).toBe("park");
        await movement.teleport("emma", { x: 30, roomId: "park", facing: "left" });
        expect(state("emma")).toMatchObject({ x: 30, facing: "left", roomId: "park" });
    });
});

describe("camera", () => {
    test("it follows the player inside the level, and moves the layers", async () => {
        const hills = scrolloria.layers.create("hills", { parallax: 0.5 });
        const people = scrolloria.layers.create("people", { type: "characters" });
        run(0.02);
        expect(camera.x).toBe(0);
        await movement.teleport("mc", { x: 400 });
        expect(camera.x).toBe(240);
        expect([hills.x, people.x]).toEqual([-120, -240]);
        await movement.teleport("mc", { x: 990 });
        expect(camera.x).toBe(680);
        camera.x = 100;
        run(0.1);
        expect(people.x).toBe(-100);
        expect(camera.target).toBeUndefined();
        camera.follow("mc");
        expect(people.x).toBe(-680);
    });

    test("the zoom keeps the ground on the screen, inside its limits", async () => {
        const hills = scrolloria.layers.create("hills", { parallax: 0.5 });
        const people = scrolloria.layers.create("people", { type: "characters" });
        await movement.teleport("mc", { x: 400 });
        camera.zoomBy(2);
        run(1);
        expect([camera.zoom, camera.x]).toEqual([2, 320]);
        // The bottom of both layers, 180, is still at the bottom of the screen.
        expect([people.y + 180 * 2, hills.y + 180 * 2]).toEqual([180, 180]);
        // What is in the center of the screen doesn't move: 400 for the people, 280 for the hills.
        expect([people.x + 400 * 2, hills.x + 280 * 2]).toEqual([160, 160]);
        expect(camera.toLevel(160)).toBe(400);
        camera.zoomBy(100);
        run(1);
        expect(camera.zoom).toBe(4);
        camera.zoomTo(0.1);
        run(1);
        expect(camera.zoom).toBe(1);
        expect([people.x, people.y, hills.x, hills.y]).toEqual([-240, 0, -120, 0]);
    });

    test("it is saved", async () => {
        scrolloria.layers.create("hills", { parallax: 0.5 });
        camera.x = 100;
        const save = JSON.stringify(await Game.exportGameState());
        camera.follow("mc");
        await movement.teleport("mc", { x: 990 });
        await Game.restoreGameState(Game.jsonToGameState(save));
        expect(camera.x).toBe(100);
        expect(camera.target).toBeUndefined();
        expect(state("mc")?.x).toBe(50);
    });
});

test("the image keeps its height on the ground", async () => {
    const people = scrolloria.layers.create("people", { type: "characters" });
    const sprite = new ScrollCharacterSprite();
    sprite.characterId = "mc";
    sprite.y = 150;
    people.addChild(sprite);
    movement.setDirection("mc", "right");
    run(0.1);
    expect([sprite.x, sprite.y, sprite.visible]).toEqual([60, 150, true]);
    scrolloria.characters.removeFromMap("mc");
    expect(people.children).toHaveLength(0);
});

describe("NPCs", () => {
    test("approach, interact, and then the route continues", async () => {
        await expect(settle(movement.approach("mc", "emma"))).resolves.toEqual({
            status: "reached",
        });
        const target = scrolloria.interaction.start();
        expect(target).toMatchObject({ kind: "character", characterId: "emma" });
        run(1);
        const x = state("emma")?.x;
        expect(state("emma")).toMatchObject({ isInteracting: true, facing: "left" });
        expect(scrolloria.characters.getAt(x ?? 0)).toEqual(["emma"]);
        run(1);
        expect(state("emma")?.x).toBe(x);
        scrolloria.interaction.end("emma");
        run(1);
        expect(state("emma")?.x).not.toBe(x);
    });

    test("a companion follows the player into the other room", async () => {
        scrolloria.behavior.follow("emma", "mc", { betweenRooms: true });
        run(4);
        expect(Math.abs((state("emma")?.x ?? 0) - 50)).toBeLessThan(40);
        const onEnter = vi.fn();
        await expect(scrolloria.changeRoom("park", { x: 200, onEnter })).resolves.toBe(true);
        expect(onEnter).toHaveBeenCalledOnce();
        run(0.1);
        expect(state("mc")?.x).toBe(200);
        expect(state("emma")).toMatchObject({ roomId: "park", isPresent: true });
        expect(Math.abs((state("emma")?.x ?? 0) - 200)).toBeLessThan(40);
        scrolloria.behavior.stop("emma");
        run(0.1);
        expect(state("emma")?.roomId).toBe("street");
    });

    test("wander stays in its area", () => {
        const home = state("emma")?.x ?? 0;
        scrolloria.behavior.wander("emma", { radius: 40, pause: [0, 0.1] });
        let farthest = 0;
        for (let i = 0; i < 500; i++) {
            run(0.02);
            farthest = Math.max(farthest, Math.abs((state("emma")?.x ?? 0) - home));
        }
        expect(farthest).toBeGreaterThan(10);
        expect(farthest).toBeLessThanOrEqual(56);
    });

    test("an activity in the level", async () => {
        const entered = vi.fn();
        const remove = addMovementHandler({
            event: "activityEntered",
            handler: ({ activity }) => entered(activity.id),
        });
        await settle(movement.moveTo("mc", 140));
        remove();
        expect(entered).toHaveBeenCalledExactlyOnceWith("shop");
    });
});
