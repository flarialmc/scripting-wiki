# Flarial V3 scripting

Flarial plugins are written in AngelScript. A plugin adds modules to the client: HUD elements, visual changes, commands, helpers for a server. These pages describe everything a script can use.

New to it? Read [Getting started](./v3/getting-started.md), then [Modules](./v3/modules.md), [Settings](./v3/settings.md) and [Events](./v3/events.md).

## Guides

| Page | What it covers |
|---|---|
| [Getting started](./v3/getting-started.md) | Making a plugin, `meta.json`, enabling, reloading, reading errors, limits |
| [Modules](./v3/modules.md) | The module class, its tags, keybinds, callbacks, when it runs |
| [Settings](./v3/settings.md) | Values the player can change: numbers, text, colors, choices, keybinds, groups |
| [Setting types](./v3/setting-types.md) | Palettes, color lists, hotkey groups, record lists, buttons, status text, dynamic dropdowns |
| [Events](./v3/events.md) | How listening works, and a table of every event |
| [Language](./v3/language.md) | Text, arrays, handles, callbacks, errors, `print`, plugin resources |
| [Maps and sets](./v3/containers.md) | `map<K, V>` and `set<T>` |

## Player and input

| Page | What it covers |
|---|---|
| [Keyboard and mouse](./v3/keyboard-mouse.md) | Key, mouse button and wheel events, key chords |
| [Game controls](./v3/game-controls.md) | The player's own bindings, movement input, video options |
| [Camera](./v3/camera.md) | Field of view, turning, perspective, bobbing, rotation lock |
| [Combat](./v3/combat.md) | Attacks, hurt actors, swing speed, sprinting |
| [Inventory](./v3/inventory.md) | Items, armour, counting, drop and pickup events |
| [Chat](./v3/chat.md) | Incoming and outgoing chat, titles, HUD chat lines, clipboard, chat log |
| [Commands](./v3/commands.md) | Your own chat commands, arguments, completion |

## World

| Page | What it covers |
|---|---|
| [World](./v3/world.md) | Ticks, time of day, blocks, the block you aim at, biome, weather |
| [Actors](./v3/actors.md) | Players, mobs, items and primed TNT in the world |
| [Players](./v3/players.md) | Your own state, attributes and effects, the online list, player heads |
| [Network and module state](./v3/network.md) | Server address, ping, other modules' state, server limits |
| [Hive](./v3/hive.md) | Hive statistics and map preferences |

## Drawing and UI

| Page | What it covers |
|---|---|
| [Render event](./v3/render-event.md) | The per-frame event, gamma, weather, view distance and other render requests |
| [Immediate UI](./v3/immediate-ui.md) | Panels, text and images on the screen, movable HUD elements |
| [Drawing](./v3/drawing.md) | Shapes and meshes in the world or over the UI |
| [World geometry](./v3/world-geometry.md) | Your own triangles, lines and ribbons in the world |
| [HUD](./v3/hud.md) | HUD visibility, crosshair, block outline, fire overlay, GUI scale |
| [Item rendering](./v3/item-rendering.md) | Held and dropped items, the hotbar highlight, game text |
| [Textures and injected UI](./v3/textures-and-html-ui.md) | Game textures, materials, resource packs, RML and RCSS |
| [Screens](./v3/screens.md) | Closing screens, containers, the crafting layout, server forms |

## Everything else

| Page | What it covers |
|---|---|
| [Math](./v3/math.md) | Vectors, matrices, boxes, math and easing functions, `frameDelta` |
| [Storage](./v3/storage.md) | Records that are saved between sessions |
| [System](./v3/system.md) | PC and game information, clock, date, random numbers |
| [Media, sound and notifications](./v3/media-sound-notifications.md) | Game sounds, media keys, notification cards |
| [Integrations](./v3/integrations.md) | Discord status, Mumble position, the pack changer |
