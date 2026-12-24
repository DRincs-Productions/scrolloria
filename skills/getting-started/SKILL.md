---
name: scrolloria
description: Use @drincs/scrolloria to move the player and the NPCs left and right in side-scrolling Pixi'VN + NQTR games - setup, levels, movement, NPC routines, camera and parallax layers, events and saves.
---

# Scrolloria

Positions are only `x`, in pixels. The `y` belongs to the sprites. There is no jump. RPGoria is included in the
package: don't install it.

## Setup

After `Game.init`, and after registering the Pixi'VN characters and the NQTR rooms:

```ts
navigator.currentRoom = "street";
await scrolloria.init({ player: "mc" });
scrolloria.levels.register("street", {
    width: 1280,
    walls: [{ x: 700, width: 20 }],
    entrances: { default: 60, park: 1240 }, // by the previous room id
});
RegisteredScrollCharacters.add(new ScrollCharacter("mc", { x: 60 }), new ScrollCharacter("emma"));

scrolloria.layers.create("sky", { parallax: 0 });
scrolloria.layers.create("hills", { parallax: 0.5 });
const people = scrolloria.layers.create("people", { type: "characters" });
people.addChild(
    new ScrollCharacterSprite({ characterId: "mc", defaultSpritesheet: "mc", y: 160 }),
);
```

- Every room where someone walks needs a level.
- The sprites are direct children of a layer with `type: "characters"`.
- Animations: `walk_left`, `walk_right`, `idle_left`, `idle_right`. With only `walk` and `idle`, the images must face
  right and are mirrored.
- Definitions and event handlers are not saved: register them before loading a save too.

## Movement

```ts
const release = movement.bindKeyboard("mc"); // arrows, A and D, Shift to run
movement.setDirection("mc", "left"); // "right", "stop"
const { status } = await movement.moveTo("emma", 400); // reached, reached_nearest, unreachable, cancelled
await movement.teleport("mc", { x: 40, roomId: "park" });
movement.lock(); // during a dialogue
movement.unlock();
```

Characters pass through each other, unless both are `solid`.

## NPC routines

```ts
new ScrollCommitment("emma_walk", "emma", {
    timeSlot: { from: 8, to: 12 },
    scroll: { x: 240, path: [{ x: 620, wait: 2 }], loop: true },
});
```

Register it in `RegisteredCommitments` and in the `routine` of its room. A command of the game suspends the route:
resume it with `scrolloria.routine.continue(id)`.

## Camera

It follows the player inside the limits of the level. `camera.follow(id)` changes the character; setting `camera.x`
stops following. Position in the level of a click: `camera.x + event.getLocalPosition(stage).x`.

## Events

`addMovementHandler({ event, actor, characterId, once, handler })`, with `positionChanged` (`from` and `to` are
numbers), `movementStart`, `movementEnd`, `facingChanged`, `movementBlocked`, `characterEncounter`,
`moveToCompleted`, `teleported`. To change room at the end of a level, set `navigator.currentRoom` in
`positionChanged`.
