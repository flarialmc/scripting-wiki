# Players

This page covers the local player's state, attributes and active effects, the list of players online, and player head pictures. Values are read when you call the function. Snapshot types are copies, so they do not change while your script runs.

Nothing on this page works outside a world. Each function says what it returns in that case.

## Local player state

### `PlayerStatusSnapshot getLocalPlayerStatus()`

Returns the local player's movement state. Outside a world, or when the game has no local player, every flag is `false` and `valid` is `false`.

| Property | Type | Meaning |
| --- | --- | --- |
| `valid` | `bool` | `true` when the local player was found. Check this first. |
| `sneaking` | `bool` | The player is sneaking. |
| `sprinting` | `bool` | The player is sprinting. |
| `swimming` | `bool` | The game reports the player as swimming. |
| `gliding` | `bool` | The game reports the player as gliding. |
| `sleeping` | `bool` | The game reports the player as sleeping. |
| `moving` | `bool` | The game reports the player as moving. |
| `riding` | `bool` | The player has a vehicle. |
| `emoting` | `bool` | The game reports the player as emoting. |

Writing to a field changes only your copy. It does not change the player.

## Local player attributes

### `PlayerAttributesSnapshot getLocalPlayerAttributes()`

Returns the local player's health, hunger, experience and game mode. Outside a world, or when the game has no local player, `valid` is `false` and every other field is `0` or `false`.

Each value comes with a `has...` flag. A value is `0` when its flag is `false`, because the game did not report it. Read the value only when its flag is `true`.

| Property | Type | Meaning |
| --- | --- | --- |
| `valid` | `bool` | `true` when the local player was found. |
| `hasHealth` | `bool` | `health` is set. |
| `health` | `float` | Health as the game reports it. The source does not state the range. |
| `hasHunger` | `bool` | `hunger` is set. |
| `hunger` | `float` | Hunger (food points) as the game reports it. |
| `hasSaturation` | `bool` | `saturation` is set. |
| `saturation` | `float` | Saturation as the game reports it. |
| `hasExperienceLevel` | `bool` | `experienceLevel` is set. It is `false` when the game's level is negative or too large for an `int`. |
| `experienceLevel` | `int` | The experience level. |
| `hasExperienceProgress` | `bool` | `experienceProgress` is set. |
| `experienceProgress` | `float` | Progress from the current level to the next, as a fraction. The built-in experience module clamps it to 0 to 1. |
| `hasGameType` | `bool` | `gameType` is set. |
| `gameType` | `int` | The game mode number. See the table below. |

Game mode values:

| Value | Meaning |
| --- | --- |
| `6` | Spectator. |
| `0` and `2` | The built-in health and hunger modules only show their displays in these two modes. The source does not name them. |

The source does not list the other game mode numbers. Do not rely on a number that is not in this table.

## Online players

### `bool forEachOnlinePlayer(onlinePlayerCallback@ callback)`

Calls `callback` once for each player in the current player list. It runs the callback before it returns, so you can use the results straight away.

Returns `true` when the list was read. Returns `false` when it could not be read, for example when you are not in a world or the game has no player list yet. A `false` result does not mean that nobody is online. Do not treat it as an empty list.

### `funcdef void onlinePlayerCallback(string uuid, string name)`

| Argument | Meaning |
| --- | --- |
| `uuid` | The player's ID in lowercase form with dashes, `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`. Pass it to `playerHeadTexture`. |
| `name` | The player's name as the game shows it. It can contain Minecraft colour codes. |

Pass the callback as a method handle, as the built-in modules do:

```angelscript
forEachOnlinePlayer(onlinePlayerCallback(this.collectPlayer));
```

## Player heads

### `Texture@ playerHeadTexture(const string &in uuid, bool overlay)`

Returns a 64 by 64 picture of a player's head. Use the `uuid` from `forEachOnlinePlayer`.

- `overlay` set to `false` returns the face layer.
- `overlay` set to `true` returns the hat layer. It is drawn over the face layer.

Returns `null` when:

- `uuid` is not a valid ID (32 hex digits, with or without dashes).
- You are not in a world, or the player list is not available.
- The player is not in the list, or has no skin.
- `overlay` is `true` and the skin has no hat layer.
- The game is already holding pictures for 512 players, or 1024 pictures are still in use.

The picture follows the player's skin. Calling again for the same player returns a handle to the same picture while the skin does not change. After a skin change, a new call returns the new picture. Handles you already hold keep the old picture.

Keep a `Texture@` for as long as you need it. Check for `null` before you use it. How to draw it is covered on [Textures and HTML UI](textures-and-html-ui.md) and [Immediate UI](immediate-ui.md).

## Active effects

### `bool forEachLocalEffect(localEffectCallback@ callback)`

Calls `callback` once for each active effect on the local player, before it returns. It skips effects with ID `0` and effects with a duration of `0`.

Returns `false` when the local player could not be found, or when you are not in a world. Returns `true` when the local player was found, even if it has no effects.

### `funcdef void localEffectCallback(int id, int duration, int amplifier, bool infinite)`

| Argument | Meaning |
| --- | --- |
| `id` | The game's numeric effect ID. The source does not list the names. The built-in potion display accepts IDs 1 to 36. |
| `duration` | Time left in ticks (20 ticks is one second). `-1` means no time limit. |
| `amplifier` | The level minus one. `0` is level I, `1` is level II, and so on. |
| `infinite` | `true` when the effect has no time limit. This is the same as `duration == -1`. |

```angelscript
forEachLocalEffect(localEffectCallback(this.collectEffect));
```

## Example

This module prints the local player's movement state and health about once a second. It also prints when the number of online players changes.

```angelscript
[module "Players Status Example"]
[description "Prints the local player's state and the online player count"]
[category "Misc"]
class PlayersStatusExample {
    uint ticks = 0;
    int lastCount = -1;
    int playerCount = 0;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (!inWorld()) return;
        if (++ticks % 20 != 0) return;

        const PlayerStatusSnapshot status = getLocalPlayerStatus();
        if (status.valid) {
            string state = "standing";
            if (status.sprinting) state = "sprinting";
            else if (status.sneaking) state = "sneaking";
            else if (status.gliding) state = "gliding";
            print("State: " + state);
        }

        const PlayerAttributesSnapshot attributes = getLocalPlayerAttributes();
        if (attributes.valid && attributes.hasHealth) print("Health: " + attributes.health);

        playerCount = 0;
        if (forEachOnlinePlayer(onlinePlayerCallback(this.countPlayer)) && playerCount != lastCount) {
            lastCount = playerCount;
            print("Online players: " + playerCount);
        }
    }

    void countPlayer(string uuid, string name) {
        ++playerCount;
    }
}
```

```angelscript
[module "Players Heads Example"]
[description "Looks up the head picture of each online player"]
[category "Misc"]
class PlayersHeadsExample {
    array<string> uuids;
    array<Texture@> faces;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (!inWorld()) {
            uuids.resize(0);
            faces.resize(0);
            return;
        }
        uuids.resize(0);
        if (!forEachOnlinePlayer(onlinePlayerCallback(this.collectPlayer))) return;

        faces.resize(0);
        for (uint i = 0; i < uuids.length(); ++i) {
            Texture@ face = playerHeadTexture(uuids[i], false);
            faces.insertLast(face);
        }
    }

    void collectPlayer(string uuid, string name) {
        uuids.insertLast(uuid);
    }
}
```
