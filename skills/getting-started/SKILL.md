---

name: scrolloria
description: Use @drincs/scrolloria to move the player and the NPCs left and right in side-scrolling Pixi'VN + NQTR games - setup, levels, movement, buttons, NPC routines and behaviors, interaction, doors, room transitions, camera and parallax layers, events and saves.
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
people.addChild(new ScrollCharacterSprite({ characterId: "mc", defaultSpritesheet: "mc", y: 160 }));
```

- Every room where someone walks needs a level.
- The sprites are direct children of a layer with `type: "characters"`.
- Animations: `walk_left`, `walk_right`, `idle_left`, `idle_right`, and `idle_up`, `idle_down` to look there. With only `walk` and `idle`, the images must face
  right and are mirrored.
- The saves contain the characters and the camera, never the layers, the levels, the definitions or the event handlers:
  create and register them when the game starts, before loading a save.

## Movement

```ts
const controls = movement.createControls("mc");
controls.press("left"); // on keydown
controls.release("left"); // on keyup
controls.setRunning(true);
controls.releaseAll(); // on blur

movement.setDirection("mc", "left"); // "right", "stop"; "up" and "down" only turn the character
const { status } = await movement.moveTo("emma", 400); // reached, reached_nearest, unreachable, cancelled
await movement.approach("mc", "emma"); // near her, even if she walks
await movement.teleport("mc", { x: 40, roomId: "park" });
movement.lock(); // during a dialogue
movement.unlock();
```

The library has no key bindings: the game listens to the keyboard, the gamepad or the touch.
`moveTo(id, x, { marker })` shows a component at the destination: add it, hidden, to a layer.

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

Each point of the route can have `wait` (seconds) and `facing` (`"left"`, `"right"`, `"up"`, `"down"`): the NPC turns
without moving, e.g. to look at a shop window.

`wander: true`, or `{ radius, pause }` with the radius in pixels, in `scroll`: at the end of the route the NPC walks
around freely.

Behaviors, saved and independent from the routine: `scrolloria.behavior.follow(id, targetId, { distance, movement,
betweenRooms })`, `wander(id, { radius, pause })`, `stop(id)`.

## Interaction, doors and rooms

```ts
const target = scrolloria.interaction.start(); // on the action button: it stops the NPC and turns it
if (target?.kind === "character") {
    await target.commitment?.run(props);
    scrolloria.interaction.end(target.characterId); // always, or the NPC stays still
} else {
    await target?.activity.run(props);
}

// A NQTR activity with a place: add it to RegisteredActivities and to the `activities` of its room.
new ScrollActivity("to_park", () => scrolloria.changeRoom("park", { onLeave: fadeOut, onEnter: fadeIn }), {
    scroll: { x: 1268, width: 12 }, // trigger: "interact" for a sign
});
addMovementHandler({ event: "activityEntered", handler: ({ activity }) => void activity.run(props) });
```

A door behind the characters: `trigger: "up"`. `activityEntered` is emitted when the player presses up in front of it, and
`interaction.start()` finds it too. For the way out of a building use `trigger: "down"`.

```ts
new ScrollActivity(
    "enter_house",
    () => scrolloria.changeRoom("house", { leaveFacing: "up", facing: "up", onLeave: fadeOut, onEnter: fadeIn }),
    { scroll: { x: 294, width: 24, trigger: "up" } },
);
```

## Camera

It follows the player inside the limits of the level. `camera.follow(id)` changes the character; setting `camera.x`
stops following. Position in the level of a click: `camera.toLevel(event.getLocalPosition(stage).x)`.
`scrolloria.characters.getAt(x)` says who is there.

Zoom: `camera.zoomBy(factor)` and `camera.zoomTo(value)` are smooth, `camera.zoom = value` is immediate. The limits are
`camera: { minZoom, maxZoom }` in `scrolloria.init` (default 1 and 4). The bottom of the canvas stays still, so draw the
ground there. The library listens to no input: connect the wheel in the game.

```ts
element.addEventListener("wheel", (event) => {
    event.preventDefault();
    camera.zoomBy(1.2 ** (-event.deltaY / 100));
}, { passive: false });
```

## Events

`addMovementHandler({ event, actor, characterId, once, handler })`, with `positionChanged` (`from` and `to` are
numbers), `movementStart`, `movementEnd`, `facingChanged`, `movementBlocked`, `characterEncounter`,
`moveToCompleted`, `teleported`, `activityEntered`, `targetReached`.
