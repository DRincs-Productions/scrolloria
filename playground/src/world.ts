import {
    LocationBaseModel,
    MapBaseModel,
    RegisteredActivities,
    RegisteredCommitments,
    RegisteredLocations,
    RegisteredMaps,
    RegisteredRooms,
    RoomBaseModel,
    timeTracker,
} from "@drincs/nqtr";
import { Assets, CharacterBaseModel, RegisteredCharacters } from "@drincs/pixi-vn";
import {
    RegisteredScrollCharacters,
    ScrollActivity,
    ScrollCharacter,
    ScrollCommitment,
    scrolloria,
} from "@drincs/scrolloria";
import { talk } from "./dialogue";
import { goThroughDoor, goTo } from "./transitions";

export const CHARACTERS = ["mc", "emma", "liam", "nora"];
export const IMAGES = ["sky", "hills-far", "hills-near", "ground", "crate", "tree", "sign", "marker", "house", "house-inside", "exit"];
export const LEVEL_WIDTH = { street: 1280, park: 640, house: 400 };
/** The middle of the door in the street, and of the way out in the house. */
export const DOOR = { street: 306, house: 60 };
const DOOR_WIDTH = 24;

/** What exists in the game: it must be registered before loading a save. */
export function registerWorld() {
    for (const id of CHARACTERS) {
        Assets.add({ alias: id, src: `/assets/${id}.json` });
    }
    for (const id of IMAGES) {
        Assets.add({ alias: id, src: `/assets/${id}.png` });
    }

    timeTracker.initialize({ dayStartTime: 0, dayEndTime: 24, defaultTimeSpent: 1 });
    RegisteredCharacters.add(
        new CharacterBaseModel("mc", { name: "Alex" }),
        new CharacterBaseModel("emma", { name: "Emma" }),
        new CharacterBaseModel("liam", { name: "Liam" }),
        new CharacterBaseModel("nora", { name: "Nora" }),
    );

    const emmaWalk = new ScrollCommitment("emma_walk", "emma", {
        timeSlot: { from: 8, to: 12 },
        onRun: () => talk("Emma", "At 12 I go to the park."),
        // She looks at the window of the house, then towards us, without moving.
        scroll: {
            x: 272,
            wait: 3,
            facing: "up",
            path: [{ x: 620, wait: 2, facing: "down" }],
            loop: true,
        },
    });
    const emmaPark = new ScrollCommitment("emma_park", "emma", {
        timeSlot: { from: 12, to: 20 },
        onRun: () => talk("Emma", "What a nice park!"),
        scroll: { spawn: 20, x: 320, facing: "left" },
    });
    const liamStill = new ScrollCommitment("liam_still", "liam", {
        onRun: async () => {
            await talk("Liam", "Let's explore together! Talk to me again when you are tired.");
            scrolloria.behavior.follow("liam", "mc", { betweenRooms: true });
        },
        scroll: { x: 760, facing: "left" },
    });
    const noraPark = new ScrollCommitment("nora_park", "nora", {
        onRun: () => talk("Nora", "I lost my keys somewhere in this park..."),
        scroll: { x: 480, wander: { radius: 70, pause: [0.5, 2] } },
    });
    RegisteredCommitments.add(emmaWalk, emmaPark, liamStill, noraPark);

    // NQTR knows which activities each room has, and when. Here they also have a place.
    const toPark = new ScrollActivity("to_park", () => goTo("park", "right"), {
        scroll: { x: LEVEL_WIDTH.street - 12, width: 12 },
    });
    const toStreet = new ScrollActivity("to_street", () => goTo("street", "left"), {
        scroll: { x: 0, width: 12 },
    });
    const readSign = new ScrollActivity(
        "read_sign",
        () => talk("Sign", "The park is at the end of the street."),
        { scroll: { x: 112, trigger: "interact" } },
    );
    // The doors are used by looking at them, or with the action button.
    const enterHouse = new ScrollActivity("enter_house", () => goThroughDoor("house", "up"), {
        scroll: { x: DOOR.street - DOOR_WIDTH / 2, width: DOOR_WIDTH, trigger: "up" },
    });
    const leaveHouse = new ScrollActivity("leave_house", () => goThroughDoor("street", "down"), {
        scroll: { x: DOOR.house - DOOR_WIDTH / 2, width: DOOR_WIDTH, trigger: "down" },
    });
    RegisteredActivities.add(toPark, toStreet, readSign, enterHouse, leaveHouse);

    const world = new MapBaseModel("world", { name: "World" });
    const town = new LocationBaseModel("town", world, { name: "Town" });
    RegisteredMaps.add(world);
    RegisteredLocations.add(town);
    RegisteredRooms.add(
        new RoomBaseModel("street", town, { name: "Street", routine: [emmaWalk, liamStill], activities: [toPark, readSign, enterHouse] }),
        new RoomBaseModel("park", town, { name: "Park", routine: [emmaPark, noraPark], activities: [toStreet] }),
        new RoomBaseModel("house", town, { name: "House", activities: [leaveHouse] }),
    );

    // Walking beyond the right side of the street leads to the left side of the park.
    scrolloria.levels.register("street", {
        width: LEVEL_WIDTH.street,
        entrances: { default: 60, park: LEVEL_WIDTH.street - 40, house: DOOR.street },
    });
    scrolloria.levels.register("park", {
        width: LEVEL_WIDTH.park,
        entrances: { default: 40 },
    });
    scrolloria.levels.register("house", {
        width: LEVEL_WIDTH.house,
        entrances: { default: DOOR.house },
    });

    RegisteredScrollCharacters.add(
        new ScrollCharacter("mc", { x: 60 }),
        new ScrollCharacter("emma", { movement: { id: "walk", speed: 45 } }),
        new ScrollCharacter("liam"),
        new ScrollCharacter("nora", { movement: { id: "walk", speed: 35 } }),
    );
}

export function initScrolloria() {
    return scrolloria.init({
        player: "mc",
        movement: {
            models: [
                { id: "walk", speed: 80 },
                { id: "run", speed: 150, acceleration: 400 },
            ],
        },
    });
}
