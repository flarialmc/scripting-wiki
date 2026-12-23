# Actors

This page covers the entities in the world: how to find them, what you can read from them, and the few things you can change. It also covers primed TNT, the local nickname and the local block-breaking progress.

## Finding actors

### `getLocalPlayer`

```angelscript
Actor getLocalPlayer()
```

Returns the local player as an `Actor`. Outside a world, the returned value is empty and `isValid()` returns `false`.

### `actorByRuntimeId`

```angelscript
Actor actorByRuntimeId(uint64 runtimeId)
```

Returns the actor with that runtime ID (the ID the game sends in network events such as `ActorHurtEvent` and `AttackEvent`, see [combat.md](combat.md)). Removed actors are not returned. If no actor matches, or no world is open, the result is empty. Check `isValid()` before you use it.

### `forEachActor`

```angelscript
void forEachActor(forEachActorCallback@ callback)
void forEachActor(forEachActorCallback@ callback, ActorQueryKind kind, float maxDistance, bool requireGeometry)
```

Calls `callback` once for each actor in the world. Use the second form to call it only for some actors.

- `callback`: a `forEachActorCallback` created from a function or method. Each call passes one `Actor`. The callback has this shape:

```angelscript
void forEachActorCallback(Actor actor)
```

- `kind`: which actors are passed. See [`ActorQueryKind`](#actorquerykind).
- `maxDistance`: the largest distance, in blocks, from the local player. Values above `128` are treated as `128`. A value that is zero, negative, NaN or infinite makes no calls at all.
- `requireGeometry`: when `true`, only actors with a hitbox are passed. See `hasHitboxGeometry()` under [Position and hitbox](#position-and-hitbox).

The distance is measured from the local player's draw position to the middle of each actor's box. The local player is passed like any other actor if it matches. With the second form, nothing is passed when there is no local player or no world.

The order of the calls is not defined. The callback runs right away, once per matching actor, so keep it short. Every call scans all actors in the world, so do not call it more often than you need.

Example: [Count nearby mobs](#example-count-nearby-mobs).

### `runtimeActorCount`

```angelscript
int runtimeActorCount()
```

Returns how many actors the game tracks by runtime ID. Returns `-1` when no world is open.

### `ActorQueryKind`

| Value | Meaning |
| --- | --- |
| `ActorQueryKind::All` | Every actor. |
| `ActorQueryKind::Mobs` | Mobs only. |
| `ActorQueryKind::Items` | Dropped items only. |
| `ActorQueryKind::MobsOrItems` | Mobs and dropped items. |

## `Actor`

`Actor` is a value. A copy refers to the same actor, and it is not a snapshot. You can store it in a variable or a class member. Each method reads the live actor.

An actor stops being valid when it leaves the world or is removed. After that:

- `isValid()`, `sameActor()`, `isOnSameTeamAs()` and `setHurtTime()` do not raise an error. They return `false`.
- Every other method stops the running script call with the error `Attempted to access data on a removed actor`. Call `isValid()` first.

Some methods need a piece of the actor's data. When that data is missing, the method stops the script call with the error `Actor does not have the requested component`. The tables below say which methods need it. Call `hasHitboxGeometry()` before the hitbox methods.

A default `Actor()` is never valid.

### Validity and identity

| Method | Returns | Meaning |
| --- | --- | --- |
| `isValid()` | `bool` | `true` while the actor is still in the current world. |
| `sameActor(Actor other)` | `bool` | `true` when both are valid and are the same actor. `false` if either is not valid. |

### Kind

| Method | Returns | Meaning |
| --- | --- | --- |
| `isPlayer()` | `bool` | `true` for player actors, including the local player. |
| `isMob()` | `bool` | `true` for mobs. |
| `isItem()` | `bool` | `true` for dropped items. |
| `isLocalPlayer()` | `bool` | `true` only for your own player. |
| `isInvisible()` | `bool` | `true` when the game marks the actor as invisible. |

### Position and hitbox

| Method | Returns | Meaning |
| --- | --- | --- |
| `position()` | `Vec3` | The actor's position in blocks, as the game stores it for movement. Needs the actor's position data. |
| `renderPos()` | `Vec3` | The position in blocks the game draws the actor at. Needs the draw position data. |
| `feetPos()` | `Vec3` | The X and Z of `position()`, with Y set to the bottom of the hitbox. Needs position and hitbox data. |
| `feetRenderPos()` | `Vec3` | The draw position moved down to the feet by the game's height adjustment for the actor. Without one, this is the same as `renderPos()`. Needs the draw position data. |
| `aabb()` | `AABB` | The hitbox in blocks, as min and max corners. Needs hitbox data. See [math.md](math.md). |
| `hitboxSize()` | `Vec2` | The hitbox size in blocks. X is the width and Y is the height. Needs hitbox data. |
| `hasHitboxGeometry()` | `bool` | `true` when the actor has both the draw position and the hitbox. |

### Rotation and movement

| Method | Returns | Meaning |
| --- | --- | --- |
| `rotation()` | `Vec2` | The body rotation in degrees. X is the pitch and Y is the yaw. Needs rotation data. |
| `lookRotation()` | `Vec2` | Like `rotation()`, but Y is the head yaw when the game has one for the actor. |
| `previousRotation()` | `Vec2` | The value of `rotation()` on the previous game tick. Needs rotation data. |
| `velocity()` | `Vec3` | The movement the game applied on its last tick, in blocks per tick. Needs position data. If a value is not a finite number, the call stops with `Actor velocity is not finite` and returns zero. |
| `isOnGround()` | `bool` | `true` while the game has the actor standing on the ground. |

### Name, team and ID

| Method | Returns | Meaning |
| --- | --- | --- |
| `nameTag()` | `string` | The name tag text. If the game has a redacted version of it, that version is returned. |
| `runtimeId()` | `uint64` | The runtime ID. Returns `0` when the actor has none. |
| `isOnSameTeamAs(Actor other)` | `bool` | `true` when both actors have the same team. |

A team comes from the colour code at the start of the name tag. The first colour code is used, and codes for style (`k`, `l`, `o`, `r`) are skipped. Letter case does not matter. An actor with no colour code has no team, so `isOnSameTeamAs()` returns `false` for it.

### Status

| Method | Returns | Meaning |
| --- | --- | --- |
| `hurtTime()` | `int` | Ticks left on the actor's hurt flash. `0` when it has none. |
| `setHurtTime(int ticks)` | `bool` | Sets the hurt flash to `ticks`, clamped to `0` to `32767`. Returns `true` when it changed the value. Returns `false` when the actor is not valid or has no hurt data. |
| `hasEffect(int id)` | `bool` | `true` when the actor has the status effect with that numeric ID. Always `false` for `id` `0` or below. See [players.md](players.md) for effect IDs. |
| `isAimedAt()` | `bool` | `true` when the crosshair is on this actor. See [world.md](world.md) for the crosshair hit. |
| `armorItem(int slot)` | `ItemStackSnapshot` | A copy of the armor in the slot. `0` is head, `1` is chest, `2` is legs and `3` is feet. An empty snapshot (`present` is `false`) is returned for an empty slot, a slot outside `0` to `3`, or an actor with no equipment. See [inventory.md](inventory.md). |

The only value you can change on an `Actor` is the hurt flash, with `setHurtTime()`.

### Example: count nearby mobs

```angelscript
[module "Actors Nearby Mobs Example"]
[description "Counts the mobs near you and prints the count when it changes"]
[category "Misc"]
class ActorsNearbyMobsExample {
    [setting "Radius"]
    [description "How far from you a mob can be, in blocks"]
    [min 1] [max 128] [step 1]
    float radius = 24.0f;

    int mobCount = 0;
    int shownCount = -1;

    void countMob(Actor mob) {
        if (mob.isValid()) ++mobCount;
    }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        mobCount = 0;
        forEachActor(forEachActorCallback(this.countMob), ActorQueryKind::Mobs, radius, true);
        if (mobCount != shownCount) {
            shownCount = mobCount;
            print("Mobs nearby: " + formatInt(mobCount));
        }
    }
}
```

## Primed TNT

A primed TNT is a lit TNT block in the world. You get them only from `forEachPrimedTnt`. The `PrimedTnt` values follow the same rules as `Actor`: they stay valid until the TNT explodes or leaves the world.

### `forEachPrimedTnt`

```angelscript
void forEachPrimedTnt(forEachPrimedTntCallback@ callback)
```

Calls `callback` once for each primed TNT in the world that has a fuse. The callback has this shape:

```angelscript
void forEachPrimedTntCallback(PrimedTnt tnt)
```

The order of the calls is not defined.

### `PrimedTnt` methods

| Method | Returns | Meaning |
| --- | --- | --- |
| `isValid()` | `bool` | `true` while the TNT is still in the world and has a fuse. |
| `fuseTicks()` | `int` | Ticks left until the explosion, at 20 ticks per second. Returns `0` when the TNT is not valid. |
| `sameActor(PrimedTnt other)` | `bool` | `true` when both values refer to the same TNT. |
| `setLabel(string text, bool showWhenNotLooking)` | `bool` | Replaces the TNT's name tag with `text`. Returns `true` when it worked. Returns `false` when the TNT is not valid or cannot show a name tag. |
| `restoreLabel()` | `void` | Puts back the name tag and name tag settings the TNT had before the first successful `setLabel()`. Does nothing if `setLabel()` never worked. |

What `setLabel()` changes for the player:

- The name tag shows `text` above the TNT. `text` may be at most `512` bytes and must not contain a NUL character. Otherwise the call stops with an error and returns `false`.
- With `showWhenNotLooking` set to `true`, the name tag is always shown. With `false`, it is shown only when the player looks at the TNT.

The original name tag comes back when the TNT is removed, when you call `restoreLabel()`, or when the last copy of the value is released. A copy made before the first successful `setLabel()` does not share this restore. Keep the value in a variable or array for as long as the label should stay.

### Example: label primed TNT with its fuse time

```angelscript
[module "Actors TNT Label Example"]
[description "Shows the fuse time of primed TNT in its name tag"]
[category "HUD"]
class ActorsTntLabelExample {
    array<PrimedTnt> labelled;

    void labelTnt(PrimedTnt tnt) {
        if (!tnt.isValid()) return;
        const string text = formatFloat(float(tnt.fuseTicks()) / 20.0f, "", 0, uint(1)) + " s";
        for (uint i = 0; i < labelled.length(); ++i) {
            if (!labelled[i].sameActor(tnt)) continue;
            labelled[i].setLabel(text, true);
            return;
        }
        if (tnt.setLabel(text, true)) labelled.insertLast(tnt);
    }

    void clearLabels() {
        for (uint i = 0; i < labelled.length(); ++i) labelled[i].restoreLabel();
        labelled.resize(0);
    }

    void onDisable() { clearLabels(); }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            clearLabels();
            return;
        }
        forEachPrimedTnt(forEachPrimedTntCallback(this.labelTnt));
        for (int i = int(labelled.length()) - 1; i >= 0; --i) {
            if (!labelled[uint(i)].isValid()) labelled.removeAt(uint(i));
        }
    }
}
```

## Local nickname

`localNickname()` changes the name of the local player. The change is shown to you. It is held by a handle, and the original name comes back when the handle is released.

### `localNickname`

```angelscript
LocalNickname@ localNickname()
```

Returns a new `LocalNickname` handle for the local player. Returns `null` when no world is open, when there is no local player, or when the player's name is empty, longer than `256` bytes or contains a NUL character. Test the result with `is null`.

### `LocalNickname` methods

| Method | Returns | Meaning |
| --- | --- | --- |
| `isValid()` | `bool` | `true` while the handle still refers to the current local player in the current world. |
| `originalName()` | `string` | The name the player had before the first successful `apply()`. Before any `apply()`, the current name. Returns an empty string when the handle is not valid. |
| `apply(string text)` | `bool` | Sets the local player's name tag and name to `text`. The first successful call saves the original name and name tag. Returns `true` when it worked. |
| `restore()` | `void` | Puts back the saved name tag and name. Works after the world has changed, as long as the same player still exists. Does nothing if `apply()` never worked. |

`apply()` stops the call with an error and returns `false` when `text` is longer than `512` bytes or contains a NUL character.

Each handle has its own saved name. When the last handle to a nickname is released, the original name comes back. Keep one handle at a time. If you call `apply()` on a second handle while the first has changed the name, the changed name is saved as the second handle's original.

### Example: change your name while the handle is held

```angelscript
[module "Actors Local Name Example"]
[description "Shows a different name for you on screen"]
[category "Utility"]
class ActorsLocalNameExample {
    [setting "Name"]
    [description "The name shown for you"]
    string name = "Ghost";

    LocalNickname@ identity;

    void onDisable() {
        if (identity !is null) identity.restore();
        @identity = null;
    }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            @identity = null;
            return;
        }
        if (identity is null || !identity.isValid()) @identity = localNickname();
        if (identity !is null) identity.apply(name);
    }
}
```

## Block breaking

### `localBlockBreakProgress`

```angelscript
float localBlockBreakProgress()
```

Returns how far the local player has got in breaking the block they are mining, from `0` to `1`. Returns `0` when no world is open or no block is being broken. The value is read live, so check it on each tick or frame.

## Warnings

- `forEachActor` and `forEachPrimedTnt` run your callback for every matching actor on every call. Keep the callbacks short, and use the filtered `forEachActor` form when you can.
- Methods that raise an error stop the script call that made them. Check `isValid()` and `hasHitboxGeometry()` first.
