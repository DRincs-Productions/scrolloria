# Scrolloria

Move the player and the NPCs left and right, in the side-scrolling games made with
[Pixi’VN](https://pixi-vn.com) and NQTR.

- Movement from any device, click to move, teleports and walls.
- NPCs that follow the NQTR **routines**, or that follow someone and wander.
- **Interaction** with the NPCs and with the NQTR activities placed in the level.
- Room changes with your own effects.
- A **camera** that follows a character, with smooth zoom and **parallax** layers.
- Everything is in the Pixi’VN **saves**.

There is no jump: the characters always walk on the ground.

```bash
npm install @drincs/scrolloria @drincs/nqtr @drincs/pixi-vn
```

```ts
await scrolloria.init({ player: "mc" });
scrolloria.levels.register("street", { width: 1280, entrances: { default: 60 } });
RegisteredScrollCharacters.add(new ScrollCharacter("mc", { x: 60 }));

scrolloria.layers.create("hills", { parallax: 0.5 });
const people = scrolloria.layers.create("people", { type: "characters" });
people.addChild(new ScrollCharacterSprite({ characterId: "mc", defaultSpritesheet: "mc", y: 160 }));

const controls = movement.createControls("mc"); // connect your buttons: controls.press("left")...
await movement.moveTo("mc", 400);
```

## Development

RPGoria is included in the package at build time, so it is a development dependency. Until it is on npm, it is read
from `../rpgoria`:

```bash
cd ../rpgoria && bun install && bun run build
cd ../scrolloria && bun install --force # copies the new build of RPGoria
bun run test
bun run build
bun run playground:dev
```
