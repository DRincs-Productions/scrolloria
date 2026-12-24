import {
    LocationBaseModel,
    MapBaseModel,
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
    ScrollCharacter,
    ScrollCommitment,
    scrolloria,
} from "@drincs/scrolloria";

export const CHARACTERS = ["mc", "emma", "liam"];
export const IMAGES = ["sky", "hills-far", "hills-near", "ground", "crate", "tree"];
export const LEVEL_WIDTH = { street: 1280, park: 640 };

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
    );

    const emmaWalk = new ScrollCommitment("emma_walk", "emma", {
        timeSlot: { from: 8, to: 12 },
        scroll: { x: 240, path: [{ x: 620, wait: 2 }], loop: true },
    });
    const emmaPark = new ScrollCommitment("emma_park", "emma", {
        timeSlot: { from: 12, to: 20 },
        scroll: { spawn: 20, x: 320, facing: "left" },
    });
    const liamStill = new ScrollCommitment("liam_still", "liam", {
        scroll: { x: 760, facing: "left" },
    });
    RegisteredCommitments.add(emmaWalk, emmaPark, liamStill);

    const world = new MapBaseModel("world", { name: "World" });
    const town = new LocationBaseModel("town", world, { name: "Town" });
    RegisteredMaps.add(world);
    RegisteredLocations.add(town);
    RegisteredRooms.add(
        new RoomBaseModel("street", town, { name: "Street", routine: [emmaWalk, liamStill] }),
        new RoomBaseModel("park", town, { name: "Park", routine: [emmaPark] }),
    );

    // Walking beyond the right side of the street leads to the left side of the park.
    scrolloria.levels.register("street", {
        width: LEVEL_WIDTH.street,
        entrances: { default: 60, park: LEVEL_WIDTH.street - 40 },
    });
    scrolloria.levels.register("park", {
        width: LEVEL_WIDTH.park,
        entrances: { default: 40 },
    });

    RegisteredScrollCharacters.add(
        new ScrollCharacter("mc", { x: 60 }),
        new ScrollCharacter("emma", { movement: { id: "walk", speed: 45 } }),
        new ScrollCharacter("liam"),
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
