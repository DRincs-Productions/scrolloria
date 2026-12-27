import {
    RegisteredActivities,
    LocationBaseModel,
    MapBaseModel,
    RegisteredCommitments,
    RegisteredLocations,
    RegisteredMaps,
    RegisteredRooms,
    RoomBaseModel,
} from "@drincs/nqtr";
import { CharacterBaseModel, Game, RegisteredCharacters } from "@drincs/pixi-vn";
import { ScrollActivity, ScrollCommitment, scrolloria } from "../src";

Game.init();

RegisteredCharacters.add(...["mc", "emma"].map((id) => new CharacterBaseModel(id, { name: id })));
const world = new MapBaseModel("world", { name: "world" });
RegisteredMaps.add(world);
const town = new LocationBaseModel("town", world, { name: "town" });
RegisteredLocations.add(town);

const emmaWalk = new ScrollCommitment("emma_walk", "emma", {
    timeSlot: { from: 8, to: 12 },
    scroll: { x: 200, path: [{ x: 300, wait: 1, facing: "up" }], loop: true },
});
const emmaPark = new ScrollCommitment("emma_park", "emma", {
    timeSlot: { from: 12, to: 20 },
    scroll: { spawn: 10, x: 60, facing: "left" },
});
RegisteredCommitments.add(emmaWalk, emmaPark);
const shop = new ScrollActivity("shop", () => {}, { scroll: { x: 120, width: 10 } });
const door = new ScrollActivity(
    "door",
    () => scrolloria.changeRoom("park", { leaveFacing: "up", facing: "down" }),
    { scroll: { x: 400, width: 20, trigger: "up" } },
);
RegisteredActivities.add(shop, door);
RegisteredRooms.add(
    new RoomBaseModel("street", town, {
        name: "street",
        routine: [emmaWalk],
        activities: [shop, door],
    }),
    new RoomBaseModel("park", town, { name: "park", routine: [emmaPark] }),
);
