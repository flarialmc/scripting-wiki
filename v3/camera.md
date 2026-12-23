# Camera

This page covers how a script changes the field of view, the turn input, the perspective, the walking bob, the local player's rotation, and the Dynamic FOV option. Each event is sent to your listener while the game is running, so keep handlers short.

## Field of view

### `CameraGetFovEvent`

Tells you the field of view the game is about to use for a view, and lets you change it.

**When it fires.** The game asks for the field of view when it draws a view. The event fires once for each such query, and the game makes these queries often, so keep the handler cheap. Two passes exist:

- `FovPass::World` is the field of view of the world camera. It fires only when the game has a value to give.
- `FovPass::Hand` is the field of view used for the first-person hand. It fires for the call that does not include the player's field of view setting.

**What you can read**

| Property or method | Type | Meaning |
|---|---|---|
| `pass` | `FovPass` | Which view this query is for. |
| `fov` | `float` | The game's field of view for this query, in **radians**. |
| `baseFovDegrees` | `float` | Degrees after the base layer is applied. Without base-layer requests this equals the game's value. |
| `fovDegrees` | `float` | Final degrees, after every layer and the mirror total. |
| `fovDegreesBelow(int layer)` | `float` | Degrees after all layers below `layer`. Layer 0 returns the game's value. Layers 1 to 3 include the layers below them but not the layer itself. A value of 4 or more returns the final value. Negative values act as 0. |

`baseFovDegrees`, `fovDegrees` and `pass` are read-only. `fovDegreesBelow` returns degrees, but `fov` is in radians. Convert with `radians()` and `degrees()` from the [math page](math.md) if you write `fov` directly.

**What you can change**

- `fov` (radians): the value the layers start from. Your write lasts only for this query. The game does not range-check it, so keep it finite and in a sensible range.
- `requestFovDegrees(int layer, float degrees)`: sets this module's value on one layer for this view pass. The value stays in effect until you clear it (see below).
- `clearFovRequest(int layer)`: removes this module's request on that layer for this view pass.

Requests are ignored when:

- `layer` is not 0 to 3,
- `degrees` is not a finite number,
- the event is no longer valid (you kept it after your handler returned),
- the call is not made from a module's script code.

Ranges:

- Base, Sprint and Zoom layers: 1 to 359 degrees. Values outside the range are clamped.
- Mirror layer: a total of 2 to 718 degrees. Values outside the range are clamped.

**Layers.** Each layer holds one value per module. The game's value is the starting point, and layers replace it in this order, lowest first:

1. `CameraFovLayerBase`
2. `CameraFovLayerSprint`
3. `CameraFovLayerZoom`

The highest layer that has a request sets the value. The mirror layer is applied last. It stores a total, and the final value becomes that total minus the field of view before the mirror layer. A mirror request has no effect on `baseFovDegrees`.

When several modules request the same layer, the most recent request wins. If that module clears its request, the next most recent one applies.

**Lifetime of requests.** A request stays in effect until your module clears it. Requests are removed when:

- your module is disabled,
- the player leaves the game,
- the plugins are reloaded.

Call `requestFovDegrees` again each time you want it kept, or clear it when you stop.

**Example of use.** The built-in Zoom module reads `fovDegreesBelow(CameraFovLayerZoom)` to find the field of view before zoom. It requests the zoom layer while zooming and clears its request when the zoom animation ends.

### `FovPass`

The view pass an event is for.

| Value | Meaning |
|---|---|
| `FovPass::World` | The world camera. |
| `FovPass::Hand` | The first-person hand. |

### `CameraFovLayerBase`

The base layer, value 0. It is the first layer applied to the game's field of view. Requests here replace the game's value.

### `CameraFovLayerSprint`

The sprint layer, value 1. It overrides the base layer.

### `CameraFovLayerZoom`

The zoom layer, value 2. It overrides the sprint and base layers.

### `CameraFovLayerMirror`

The mirror layer, value 3. It is not a field of view. Its value is a total, and the final field of view is that total minus the field of view before the mirror layer is applied.

**Example**

```angelscript
[module "Camera Fov Example"]
[description "Adds a fixed number of degrees to the first-person field of view"]
[category "Visual"]
class CameraFovExample {
    [setting "Extra degrees"]
    [description "Degrees added to the field of view"]
    [min 0.0f]
    [max 60.0f]
    [step 1.0f]
    float extraDegrees = 10.0f;

    [onEvent]
    void onGetFov(CameraGetFovEvent@ event) {
        if (event.pass != FovPass::World || !inWorld()) return;
        event.requestFovDegrees(CameraFovLayerBase, event.fovDegreesBelow(CameraFovLayerBase) + extraDegrees);
    }
}
```

## Turning

Turning is the look input the game applies to the local player. Both events carry the turn as a `Vec2`: `x` is pitch and `y` is yaw, both in degrees.

### `TurnDeltaComposeEvent`

Lets you change the raw turn before any smoothing or filtering.

**When it fires.** Each time the game applies look input to the local player while you are in a world. It does not fire for other players or entities.

**What you can read and change**

| Property | Type | Meaning |
|---|---|---|
| `delta` | `Vec2` | The turn in degrees. `x` is pitch, `y` is yaw. Writable. |

If you write a value that is not finite, the game uses the turn it had before your handler ran.

**Order.** `TurnDeltaComposeEvent` fires first. `TurnDeltaEvent` fires right after it with the result. The game turns the player by the final `delta`.

### `TurnDeltaEvent`

Lets you filter the turn, for example to change sensitivity or to smooth it.

**When it fires.** Right after `TurnDeltaComposeEvent`, in the same turn.

**What you can read and change**

| Property | Type | Meaning |
|---|---|---|
| `delta` | `Vec2` | The turn in degrees, after composition. Writable. |

If you write a value that is not finite, the game uses the value from `TurnDeltaComposeEvent`.

**Example**

```angelscript
[module "Turn Sensitivity Example"]
[description "Scales look input for the local player"]
[category "Input"]
class TurnSensitivityExample {
    [setting "Sensitivity"]
    [description "Multiplier applied to look input"]
    [min 0.1f]
    [max 3.0f]
    [step 0.05f]
    float sensitivity = 1.0f;

    [onEvent]
    void onTurnDelta(TurnDeltaEvent@ event) {
        event.delta = Vec2(event.delta.x * sensitivity, event.delta.y * sensitivity);
    }
}
```

## Perspective

### `PerspectiveEvent`

Lets you change which camera view the game uses for one read of the perspective option.

**When it fires.** Each time the game reads the perspective option while you are in a world. The game reads this option often, so keep the handler cheap.

**Values.** Perspective is an integer:

| Value | View |
|---|---|
| `0` | First person. |
| `1` | Third person, back. |
| `2` | Third person, front. |

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `originalPerspective` | `int` | The perspective the game has set, 0 to 2. Read-only. |
| `perspective` | `int` | The perspective the game will use for this read. Starts equal to `originalPerspective`. |

**What you can change**

- `perspective`: set it to 0, 1 or 2. Any other value is ignored, and the game uses its own value for this read.

Changing `perspective` does not change the player's saved option. It only affects this read. A read made from inside your handler, for example with `getVideoOptions()` from the [game controls page](game-controls.md), returns the value from before any change.

**Example**

```angelscript
const int ThirdPersonBackPerspective = 1;

[module "Camera Perspective Example"]
[description "Shows the back third-person view while in a world"]
[category "Visual"]
class CameraPerspectiveExample {
    [setting "Force back view"]
    [description "Use the third-person back view while in a world"]
    bool forceBack = true;

    [onEvent]
    void onPerspective(PerspectiveEvent@ event) {
        if (!forceBack || !inWorld()) return;
        event.perspective = ThirdPersonBackPerspective;
    }
}
```

## Walking bob

The walking bob moves the camera and the first-person hand as the player walks. Hurt shake and item motion are separate and are not affected by these events.

### `CameraMovementBobEvent`

Lets you turn off the camera's walking bob.

**When it fires.** Each time the game runs the walking bob for the camera.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `frameInterpolation` | `float` | The game's frame interpolation value for this update. Read-only. |
| `suppressed` | `bool` | `true` when this event or an earlier handler has asked to suppress the bob. Read-only. |

**What you can change**

- `requestSuppression()`: turns off the walking bob for this update. The request cannot be undone by a later handler. If your handler fails partway, its request is dropped.

The camera's hurt shake still applies.

### `HandMovementBobEvent`

Lets you turn off the walking bob of the first-person hand.

**When it fires.** Each time the game runs the walking bob for the first-person hand.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `frameInterpolation` | `float` | The game's frame interpolation value for this update. Read-only. |
| `suppressed` | `bool` | `true` when this event or an earlier handler has asked to suppress the bob. Read-only. |

**What you can change**

- `requestSuppression()`: removes the walking offset from the hand for this update. Item swing and equip motion still run. The same failure rule as above applies.

**Example**

```angelscript
[module "Camera Bob Example"]
[description "Turns off the walking bob of the camera and the first-person hand"]
[category "Visual"]
class CameraBobExample {
    [setting "Hide camera bob"]
    [description "Stops the camera from bobbing while walking"]
    bool hideCameraBob = true;

    [setting "Hide hand bob"]
    [description "Stops the first-person hand from bobbing while walking"]
    bool hideHandBob = true;

    [onEvent]
    void onMovementBob(CameraMovementBobEvent@ event) {
        if (hideCameraBob) event.requestSuppression();
    }

    [onEvent]
    void onHandMovementBob(HandMovementBobEvent@ event) {
        if (hideHandBob) event.requestSuppression();
    }
}
```

## Holding the local rotation

### `LocalRotationLock`

A value you get from `beginLocalRotationLock()`. While the lock is valid, the local player's body and head rotation stay at the values they had when the lock began. Look input that would change them is undone.

**How to get one.** Call `beginLocalRotationLock()`. It returns an invalid lock when:

- you are not in a world,
- the player's rotation cannot be read,
- another lock is already valid. Only one lock can be active at a time.

Check the result with `isValid()`.

**Methods**

| Method | Returns | What it does |
|---|---|---|
| `isValid()` | `bool` | `true` while the lock is active. It becomes `false` when you leave the world, the player entity changes, or the lock is released. |
| `restore()` | `void` | Sets the body and head rotation back to the held values now. The game already re-applies them on each turn and each camera update, so you do not need to call this every tick. |
| `release()` | `void` | Sets the held values once more and ends the lock. |

**Lifetime.** Copies of a lock share one state. Releasing one copy ends the lock for all copies. When the last copy goes away, the lock is released the same way `release()` does it. A default `LocalRotationLock()` is invalid.

### `beginLocalRotationLock`

```angelscript
LocalRotationLock beginLocalRotationLock()
```

Starts a lock on the local player's rotation. Returns the lock. Check `isValid()` on the result. See `LocalRotationLock` above for when it returns an invalid lock.

**Example**

```angelscript
[module "Rotation Lock Example"]
[description "Holds the body and head rotation of the local player while in a world"]
[category "Input"]
class RotationLockExample {
    LocalRotationLock rotationLock;

    void onEnable() { beginLock(); }

    void onDisable() { endLock(); }

    void beginLock() {
        if (!rotationLock.isValid()) rotationLock = beginLocalRotationLock();
    }

    void endLock() {
        rotationLock.release();
        rotationLock = LocalRotationLock();
    }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            endLock();
            return;
        }
        beginLock();
    }
}
```

## Dynamic FOV option

### `setDynamicFov`

```angelscript
bool setDynamicFov(bool enabled)
```

Sets the game's Dynamic FOV video option to `enabled`. Returns `true` when the game then reports the option with the value you asked for. Returns `false` when the game's options are not available, or when the option does not take the value.

The option is the game's own setting. The player sees the change in the video settings, and the script does not restore it when it stops. Save the previous value with `getVideoOptions()` (see the [game controls page](game-controls.md)) and set it back yourself.

The built-in Java Dynamic FOV module uses this pattern: it turns the option off while it runs its own sprint field-of-view animation, and restores the saved value when it is disabled.
