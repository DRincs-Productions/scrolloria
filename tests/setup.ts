import {
    LocationBaseModel,
    MapBaseModel,
    RegisteredCommitments,
    RegisteredLocations,
    RegisteredMaps,
    RegisteredRooms,
    RoomBaseModel,
} from "@drincs/nqtr";
import { CharacterBaseModel, Game, RegisteredCharacters } from "@drincs/pixi-vn";
import { ScrollCommitment } from "../src";

Game.init();

RegisteredCharacters.add(...["mc", "emma"].map((id) => new CharacterBaseModel(id, { name: id })));
const world = new MapBaseModel("world", { name: "world" });
RegisteredMaps.add(world);
const town = new LocationBaseModel("town", world, { name: "town" });
RegisteredLocations.add(town);

const emmaWalk = new ScrollCommitment("emma_walk", "emma", {
    timeSlot: { from: 8, to: 12 },
    scroll: { x: 200, path: [{ x: 300, wait: 1 }], loop: true },
});
const emmaPark = new ScrollCommitment("emma_park", "emma", {
    timeSlot: { from: 12, to: 20 },
    scroll: { spawn: 10, x: 60, facing: "left" },
});
RegisteredCommitments.add(emmaWalk, emmaPark);
RegisteredRooms.add(
    new RoomBaseModel("street", town, { name: "street", routine: [emmaWalk] }),
    new RoomBaseModel("park", town, { name: "park", routine: [emmaPark] }),
);
