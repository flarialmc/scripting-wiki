# World

This page covers the game's world as a script sees it: the per-tick event, the world time, whether a world is loaded, which world and dimension the player is in, the block the player is aiming at, the block types, and the biome and weather at the player. Write listeners as described in [Events](events.md). The vectors and integer positions used here are on [Math](math.md). The player's own position is on [Actors](actors.md).

## Events

### `ClientTickEvent`

Tells a listener that one game tick has passed in the loaded world.

**When it fires:** once per game tick while a world is loaded, before the game updates entities for that tick. It does not fire when no world is loaded, for example on the title screen or in the world list.

**What you can read:** nothing. The event has no fields.

**What you can change:** nothing. The event cannot be cancelled.

**Warnings:** this runs about as often as the game ticks, so keep the listener cheap. Call `inWorld()` first if your code reads world data, because the world can close between ticks.

```angelscript
[module "World Tick Example"]
[description "Counts game ticks while a world is loaded and prints the level name when it changes."]
[category "Misc"]
class WorldTickExample {
    int ticksInWorld = 0;
    string lastLevel = "";

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            ticksInWorld = 0;
            lastLevel = "";
            return;
        }
        ++ticksInWorld;
        const string level = currentLevelName();
        if (level != lastLevel) {
            lastLevel = level;
            print("Level: " + level + " (tick " + ticksInWorld + ")");
        }
    }
}
```

### `GetTimeEvent`

Lets a listener read and change the time of day the game uses for the loaded world.

**When it fires:** each time the game asks for the time of day for the world. The game asks often, so keep the listener cheap. Requests that come from the game's server side do not fire it.

**What you can read:**

| Property | Type | Meaning |
| --- | --- | --- |
| `worldTime` | `int` | The game's world time in ticks. The built-in Clock module counts 24000 ticks as one day, with tick 0 at 06:00. Read only. |
| `requestedTime` | `float` | The time of day the game will use, as a fraction of a day. It starts as the game's own value. |

**What you can change:**

- `requestedTime`: set it to the time of day you want the player to see. Use a value from 0 to 1. Flarial does not clamp or check the value, so a value outside that range or a NaN is used as it is.

If several listeners set `requestedTime`, the value left after the last listener runs is the one the game uses. Each listener gets the same event object.

**Warnings:** the event is valid only while your listener runs. Do not keep the event for later. Reading `worldTime` or writing `requestedTime` after your function returns raises an error.

```angelscript
[module "World Time Override Example"]
[description "Shows a fixed time of day in the loaded world."]
[category "Visual"]
class WorldTimeOverrideExample {
    [setting "Time of day"]
    [description "Fraction of a day to show, from 0 to 1."]
    [min 0.0f]
    [max 1.0f]
    [step 0.01f]
    float timeOfDay = 0.5f;

    [onEvent]
    void onTime(GetTimeEvent@ event) {
        event.requestedTime = timeOfDay;
    }
}
```

## Functions

### `inWorld()`

```angelscript
bool inWorld()
```

Returns `true` while a world is loaded. Returns `false` otherwise.

An open menu does not change the result. The pause screen and other menus shown over a world still count as being in the world. Use `gameplayInputActive()` (see [Keyboard and mouse](keyboard-mouse.md)) when you need to know whether the player is free to play.

### `currentLevelName()`

```angelscript
string currentLevelName()
```

Returns the name of the current level, as the game gives it. The name is also what the built-in Discord module checks to recognise the Hive Games server.

Returns an empty string when no world is loaded, when the name is longer than 1024 characters, or when the name contains a zero character.

### `currentWorldIdentity()`

```angelscript
WorldIdentitySnapshot currentWorldIdentity()
```

Returns a copy of the current world and dimension. The copy does not change when the world changes, so call the function again for new values.

Returns the default snapshot when no world is loaded, when the local player's dimension cannot be read, or when the dimension name is empty, longer than 128 characters or contains a zero character.

### `WorldIdentitySnapshot`

A value type. Get one from `currentWorldIdentity()`. You may keep it after your function returns.

| Property | Type | Meaning |
| --- | --- | --- |
| `valid` | `bool` | `true` when the snapshot holds a usable dimension. |
| `dimensionId` | `int` | `0` for the Overworld, `1` for the Nether, `2` for The End. `-1` for any other dimension, and for an invalid snapshot. |
| `dimensionName` | `string` | The dimension name as the game gives it. Empty when the snapshot is invalid. |
| `worldId` | `string` | The level ID the game gives for this session. Empty when the session does not give one. Flarial does not substitute a server address or a world name. |

The default snapshot has `valid` set to `false`, `dimensionId` set to `-1` and both strings empty.

```angelscript
[module "World Identity Example"]
[description "Prints the dimension when the player changes it."]
[category "Misc"]
class WorldIdentityExample {
    string lastDimension = "";

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        const WorldIdentitySnapshot world = currentWorldIdentity();
        if (!world.valid || world.dimensionName == lastDimension) return;
        lastDimension = world.dimensionName;
        print("Dimension: " + world.dimensionName + " (id " + world.dimensionId + ")");
    }
}
```

### `getLocalPlayerRayResult()`

```angelscript
HitResult getLocalPlayerRayResult()
```

Returns a copy of the game's current hit result for the local player: the block or entity the player is aiming at. The built-in Custom Crosshair module reads it for the crosshair. The copy does not update by itself. Call the function again for a new result.

Raises an error and stops the calling function when no world is loaded, or when the game has no hit result. Call `inWorld()` first.

### `HitResult`

A value type. Get one from `getLocalPlayerRayResult()`. Its fields are plain values, so changing your copy does not change what the game uses.

| Property | Type | Meaning |
| --- | --- | --- |
| `startPos` | `Vec3` | Where the ray starts, in world coordinates. |
| `rayDir` | `Vec3` | The ray direction. |
| `type` | `HitResultType` | What the ray hit. |
| `indirectHit` | `bool` | The game's own flag for an indirect hit. |
| `facing` | `uint8` | The face of the hit block, as a number from the game. Flarial does not name the values. |
| `block` | `IVec3` | The position of the hit block. Meaningful when `type` is `HitResultType::TILE`. |
| `pos` | `Vec3` | The exact point where the ray hit. |
| `entityAABB` | `AABB` | The bounding box of the hit entity. Meaningful when `type` is `HitResultType::ENTITY` or `HitResultType::ENTITY_OUT_OF_RANGE`. |
| `isHitLiquid` | `bool` | `true` when the ray also hit a liquid. |
| `liquidFacing` | `uint8` | The face of the liquid block that the ray hit, as a number from the game. |
| `liquid` | `IVec3` | The position of the liquid block. |
| `liquidPos` | `Vec3` | The exact point where the ray hit the liquid. |

### `HitResultType`

| Value | Meaning |
| --- | --- |
| `HitResultType::TILE` | The ray hit a block. |
| `HitResultType::ENTITY` | The ray hit an entity within the game's normal reach. |
| `HitResultType::ENTITY_OUT_OF_RANGE` | The ray hit an entity beyond the game's normal reach. |
| `HitResultType::NO_HIT` | The ray hit nothing. |

```angelscript
[module "World Aim Example"]
[description "Prints the name of the block the player is aiming at."]
[category "Misc"]
class WorldAimExample {
    string lastBlock = "";

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        const HitResult target = getLocalPlayerRayResult();
        if (target.type != HitResultType::TILE) {
            lastBlock = "";
            return;
        }
        BlockType@ block = blockTypeAt(target.block);
        if (block is null) return;
        const string name = block.fullName().getString();
        if (name == lastBlock) return;
        lastBlock = name;
        print("Aiming at " + name);
    }
}
```

### `blockTypeAt(IVec3 pos)`

```angelscript
BlockType@ blockTypeAt(IVec3 pos)
```

Returns the block type of the block at `pos` in the player's current dimension. `pos` is a block position: whole numbers, with each block spanning one unit.

Returns `null` when no world is loaded, when the local player's dimension cannot be read, or when the game has no block to read at that position.

### `BlockType`

A reference type. Get one from `blockTypeAt()`. Do not keep it after the world changes: get a new one after every world load.

| Method | Returns | Meaning |
| --- | --- | --- |
| `namespaceName()` | `string` | The namespace part of the block's name. |
| `fullName()` | `HashedString` | The full block name in the form `namespace:name`, for example `minecraft:cake`. Call `getString()` on it to get a `string`. |

`HashedString` is described on [Language](language.md).

### `currentPlayerBiome()`

```angelscript
Biome currentPlayerBiome()
```

Returns a `Biome` for the block at the local player's feet. The block is found from the player's feet position, with the x and z values rounded down to whole blocks and the y value taken from the bottom of the player's hitbox (see `feetPos` on [Actors](actors.md)).

Returns an invalid `Biome` when no world is loaded, when there is no local player, when the player has been removed, or when the player's position is not a finite number.

### `Biome`

A value type. Get one from `currentPlayerBiome()`. Each method reads the world again when you call it, so do not keep a `Biome` for long. After the player leaves the dimension, its methods report the invalid values below.

| Method | Returns | Meaning |
| --- | --- | --- |
| `isValid()` | `bool` | `true` while the dimension and its block data can be read. |
| `name()` | `string` | The biome name as the game gives it. It may or may not include a namespace. Empty when invalid. |
| `temperature()` | `float` | The biome's base temperature value, not adjusted for the position in the world. `0` when invalid. |

```angelscript
[module "World Biome Example"]
[description "Prints the biome and whether it is raining when either changes."]
[category "Misc"]
class WorldBiomeExample {
    string lastBiome = "";
    bool lastRaining = false;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        const Biome biome = currentPlayerBiome();
        const Weather weather = currentWeather();
        if (!biome.isValid() || !weather.isValid()) return;
        const string name = biome.name();
        const bool raining = weather.rainLevel() > 0.0f;
        if (name == lastBiome && raining == lastRaining) return;
        lastBiome = name;
        lastRaining = raining;
        print("Biome: " + name + ", raining: " + raining);
    }
}
```

### `currentWeather()`

```angelscript
Weather currentWeather()
```

Returns a `Weather` for the player's current dimension. Returns an invalid `Weather` when no world is loaded or when there is no local player.

### `Weather`

A value type. Get one from `currentWeather()`. Like `Biome`, it reads the world each time you call a method.

| Method | Returns | Meaning |
| --- | --- | --- |
| `isValid()` | `bool` | `true` when both rain and lightning levels can be read. |
| `rainLevel()` | `float` | The current rain level from 0 (none) to 1 (full). The value follows the game's own transition, so it changes smoothly. `0` when invalid. |
| `lightningLevel()` | `float` | The current lightning level from 0 (none) to 1 (full). The value follows the game's own transition. `0` when invalid. |

## Errors

- Functions that return a value return the default value when the world cannot be read, as described for each function. They do not raise an error.
- `getLocalPlayerRayResult()` is the exception: it raises an error when no world is loaded or the game has no hit result. Check `inWorld()` first.
- A `GetTimeEvent` read or write after your listener returns raises an error.
