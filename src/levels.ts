import type { RoomIdType } from "@drincs/nqtr/registries";
import { type Position, type RoomMapData, rpgoria } from "@drincs/rpgoria";

/** The size of a room, seen from the side. */
export interface LevelData {
    /** The length of the level, in pixels. */
    width: number;
    /** The parts of the level that nobody can cross, in pixels. */
    walls?: { x: number; width: number }[];
    /**
     * Where the player appears when it enters the room by changing `navigator.currentRoom`: by the
     * id of the previous room, or `default`.
     */
    entrances?: { default?: number } & { [previousRoomId: string]: number | undefined };
}

export type LevelSource = LevelData | (() => LevelData | Promise<LevelData>);

/** The preferred size of the cells used to look for a path. */
const CELL_WIDTH = 16;

/** The levels are maps with only one row: everyone has the same vertical position. */
const ROW_Y = 0.5;
export const at = (x: number): Position => ({ x, y: ROW_Y, unit: "pixel" });

const widths = new Map<string, number>();

export function widthOf(roomId: string | undefined) {
    return roomId === undefined ? undefined : widths.get(roomId);
}

function toMap(roomId: string, { width, walls = [], entrances = {} }: LevelData): RoomMapData {
    widths.set(roomId, width);
    const columns = Math.max(1, Math.round(width / CELL_WIDTH));
    return {
        columns,
        rows: 1,
        cellWidth: width / columns,
        cellHeight: 1,
        obstacles: walls.map((wall) => ({ ...wall, y: 0, height: 1 })),
        entrances: Object.fromEntries(
            Object.entries(entrances).flatMap(([id, x]) => (x === undefined ? [] : [[id, at(x)]])),
        ),
    };
}

export const levels = {
    /**
     * Set the size of a room. Every room where the characters walk needs one.
     * @param roomId The id of the NQTR room.
     * @param source The level, or a function that loads it the first time it is needed.
     * @example
     * ```ts
     * scrolloria.levels.register("street", {
     *     width: 1280,
     *     entrances: { default: 40, shop: 600 },
     * });
     * ```
     */
    register(roomId: RoomIdType, source: LevelSource): void {
        rpgoria.maps.register(
            roomId,
            typeof source === "function"
                ? async () => toMap(roomId, await source())
                : toMap(roomId, source),
        );
    },
};
