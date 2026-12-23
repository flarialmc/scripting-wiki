# Combat

This page covers the events and the one request for hits and hurt flashes: `AttackEvent`, `ActorHurtEvent`, `SwingDurationEvent`, `DecideIfSprint` and `requestHurtEchoCancel`. Write listeners as described in [Events](events.md). The actor functions used in the examples are on [Actors](actors.md).

## Events

### `AttackEvent`

Tells you that the local player is attacking an entity, and which one.

**When it fires:** each time the game applies the local player's attack to an entity. It runs just before the game carries out the attack. It does not fire for swings that hit nothing, or for attacks by other players. You cannot cancel the attack from this event.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `hitDistance` | `float` | Distance in blocks from the start of the game's hit ray to the point it hit. Valid only when `hasHitDistance` is true. |
| `hasHitDistance` | `bool` | False when the game gave no hit distance for this attack. |
| `targetRuntimeId` | `uint64` | Runtime id of the entity hit. It matches `ActorHurtEvent.runtimeId` and `Actor.runtimeId`. Valid only when `hasTargetRuntimeId` is true. |
| `hasTargetRuntimeId` | `bool` | False when the target's hitbox is smaller than 0.1 blocks in width or height. |
| `targetIsEndCrystal` | `bool` (read-only) | True when the target is an end crystal that is still in the world. |

**What you can change**

| Member | Effect |
| --- | --- |
| `requestRemoveEndCrystal()` | Returns `bool`. Returns `true` when the target is an end crystal and the request is recorded. The crystal is then removed after the game finishes the attack. The removal happens only on your client. Returns `false` when the target is not an end crystal. A failed removal is not reported. |

Reading any property, or calling the method, after your listener has returned raises a script error.

```angelscript
[module "Combat Crystal Clear Example"]
[description "Removes end crystals you hit on your client"]
[category "Combat"]
class CombatCrystalClearExample {
    [onEvent]
    void onAttack(AttackEvent@ event) {
        if (event.targetIsEndCrystal) event.requestRemoveEndCrystal();
    }
}
```

### `ActorHurtEvent`

Tells you that the game received a hurt message for an entity. This is the message that makes the entity flash red.

**When it fires:** each time you receive a hurt message from the server for an entity while you are in a world. The entity can be you, another player or a mob. Other entity messages do not fire it.

The event is read-only. A script cannot stop the hurt message. The game may still skip a second flash for a hit you already flashed yourself. See [`requestHurtEchoCancel`](#requesthurtechocancel). Your listener still runs for those messages.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `runtimeId` | `uint64` | Runtime id of the entity that was hurt. |
| `localPlayerHurt` | `bool` | True when the entity hurt is you. |

```angelscript
[module "Combat Hit Counter Example"]
[description "Counts hurt messages for other entities"]
[category "Combat"]
class CombatHitCounterExample {
    int hurtCount = 0;

    [onEvent]
    void onHurt(ActorHurtEvent@ event) {
        if (!event.localPlayerHurt) hurtCount++;
    }
}
```

### `SwingDurationEvent`

Lets you change how many ticks a mob's swing lasts. Swing animations use this value.

**When it fires:** each time the game asks for the swing duration of a mob. The event fires for every mob the game asks about, not only for you. Check `isLocalPlayer` before you change anything for your own swing.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `isLocalPlayer` | `bool` (read-only) | True when the mob is you. |
| `duration` | `int` | Swing duration in game ticks. It starts at the game's value. |

**What you can change**

| Member | Effect |
| --- | --- |
| `duration` | Set a value above 0 to use it. A value of 0 or less is ignored, and the game's value is used. A shorter or longer value changes how long the first-person swing takes. |

```angelscript
[module "Combat Swing Speed Example"]
[description "Makes your own swing twice as fast"]
[category "Combat"]
class CombatSwingSpeedExample {
    [onEvent]
    void onSwingDuration(SwingDurationEvent@ event) {
        if (event.isLocalPlayer && event.duration > 1) event.duration = event.duration / 2;
    }
}
```

### `DecideIfSprint`

Lets you decide whether the local player sprints.

**When it fires:** on each run of the game's entity update while you are in a world. The value it starts with is whether the player is holding the sprint key.

**What you can read and change**

| Property | Type | Meaning |
| --- | --- | --- |
| `shouldSprint` | `bool` | True to sprint, false to stop. It starts as the player's sprint key state. |

Setting `shouldSprint` to a different value changes the sprint input the game uses for that run. The player sprints or stops sprinting even without pressing the key. The event fires again on the next run, so keep setting the value for as long as you want it.

```angelscript
[module "Combat Sprint Example"]
[description "Stops sprinting while the setting is off"]
[category "Combat"]
class CombatSprintExample {
    [setting "Allow Sprint"]
    [description "When off, the player never sprints"]
    bool allowSprint = true;

    [onEvent]
    void onDecideSprint(DecideIfSprint@ event) {
        if (!allowSprint) event.shouldSprint = false;
    }
}
```

## Functions

### `requestHurtEchoCancel`

```angelscript
void requestHurtEchoCancel(bool requested)
```

Asks the game to skip the server's hurt message for an entity you just hit, while that entity's flash is still running. Use it when your script starts the flash itself with `setHurtTime` (see [Actors](actors.md)). The game then does not play a second hurt effect that would restart the flash.

- `requested`: `true` asks for the effect. `false` removes your request.
- The effect applies only to entities you hit in the last 0.5 seconds, and only while their hurt flash is running. The game never skips the hurt message for you.
- Your own hurt messages (`localPlayerHurt` is true) are never skipped.
- The request counts only while your module is running. Calling with `true` from a module that is not running has no effect.
- Several modules can ask for it. The effect stays on while at least one of them has asked.
- Nothing clears the request when your module is turned off. Call `requestHurtEchoCancel(false)` in `onDisable()`.
- Called outside a module, it does nothing.

```angelscript
[module "Combat Hit Flash Example"]
[description "Starts the hurt flash on every mob you hit, at once"]
[category "Combat"]
class CombatHitFlashExample {
    void onEnable() {
        requestHurtEchoCancel(true);
    }

    void onDisable() {
        requestHurtEchoCancel(false);
    }

    [onEvent]
    void onAttack(AttackEvent@ event) {
        if (!event.hasTargetRuntimeId) return;
        Actor target = actorByRuntimeId(event.targetRuntimeId);
        if (target.isValid() && target.isMob()) target.setHurtTime(10);
    }
}
```

## Notes

- `AttackEvent` and `ActorHurtEvent` fire on every hit. Keep their listeners short.
- `SwingDurationEvent` can fire often. Keep its listener to a single check.
- `DecideIfSprint` fires on every run of the game's entity update. Keep its listener cheap.
- Read event fields during the listener call only. Do not keep the event object for later.
