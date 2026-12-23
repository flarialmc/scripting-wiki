# Render event and render requests

The render event tells a script that a frame is being drawn. The gamma event lets a script change the gamma value the game reads. The render requests change how the game draws: they hide the empty first-person hand, tilt the camera, set rain and lightning, set the render distance, turn on a skybox fix and hide the mob effect icons.

## Events

### `RenderEvent`

Tells a script that a new frame is ready. It has no values. Use it to make render requests and to draw with the [drawing](drawing.md) and [immediate UI](immediate-ui.md) APIs.

**When it fires:** once per frame, after the game is ready to draw its UI. Frames before that point do not fire it.

**What you can read:** nothing. The event has no properties.

**What you can change:** nothing on the event. Change rendering with the [render requests](#render-requests) below.

Warnings:

- It runs every frame. Keep the handler short.
- Requests end when the player leaves the world. Make them again on every `RenderEvent` if they must stay on.
- Do not keep the event after the handler returns.

```angelscript
[module "Render Event Example"]
[description "Hides the empty first-person hand and tilts the camera"]
[category "Misc"]
class RenderEventExample {
    [setting "Hide empty hand"]
    [description "Hides the first-person hand while it holds nothing"]
    bool hideHand = true;

    [setting "Roll degrees"]
    [description "Camera tilt in degrees, limited to -90 to 90"]
    float rollDegrees = 10.0f;

    [onEvent]
    void onRender(RenderEvent@ event) {
        requestRenderStageHidden(RenderStage::ItemInHand, hideHand);
        requestCameraRollDegrees(rollDegrees);
    }
}
```

### `GammaEvent`

Tells a script that the game is reading its gamma option. Use it to change the value the game uses.

**When it fires:** each time the game reads its gamma option.

**What you can read:**

| Property | Type | Meaning |
| --- | --- | --- |
| `gamma` | `float` | The gamma value from the game's option. |

**What you can change:**

| Property | Type | Effect |
| --- | --- | --- |
| `gamma` | `float` | The value the game uses for this read. The player sees the brightness change. |

Warnings:

- The game may read this option often. Keep the handler short.
- Flarial passes the value on as it is. Keep it a finite number.
- Do not keep the event after the handler returns.

```angelscript
[module "Gamma Event Example"]
[description "Adds a fixed amount to the gamma value the game uses"]
[category "Misc"]
class GammaEventExample {
    [setting "Gamma offset"]
    [description "Added to the gamma value from the game's option"]
    float offset = 0.2f;

    [onEvent]
    void onGamma(GammaEvent@ event) {
        event.gamma = event.gamma + offset;
    }
}
```

## Render requests

A render request changes how the game draws. Each request is made by a module and belongs to that module.

Rules for all requests:

- A request is stored only when a module makes it. Each module holds one request of each kind. Calling the same function again replaces that module's earlier request.
- A call with the off value (`false` for the flag requests) removes that module's request.
- A call from a module that is not running removes that module's request.
- A request ends when the module stops running, when the module calls its clear function, when the player leaves the world and when the plugins reload.
- Each clear function removes only the calling module's request.

How requests from several modules combine:

| Request | Combined rule |
| --- | --- |
| `requestRenderStageHidden` | Hidden while any module hides the stage. |
| `requestCameraRollDegrees` | The most recent call wins. When that module's request ends, the next most recent one applies. |
| `requestWeather` | The most recent call wins, as for the camera roll. |
| `requestViewDistance` | The lowest requested distance wins. |
| `requestRenderFix` | On while any module turns it on. |
| `requestVanillaHudElementHidden` | Hidden while any module hides the element. |

A module that calls a "most recent" request again becomes the most recent one. When several modules call it every frame, the last call in the frame wins.

```angelscript
[module "Render Requests Example"]
[description "Sets the render distance and rain while the module is on"]
[category "Misc"]
class RenderRequestsExample {
    [setting "Render distance"]
    [description "Render distance in chunks. Values outside 2 to 256 are limited."]
    int chunks = 12;

    [setting "Rain"]
    [description "Target rain level from 0 to 1"]
    float rain = 1.0f;

    [onEvent]
    void onRender(RenderEvent@ event) {
        requestViewDistance(chunks);
        requestWeather(rain, 0.0f);
    }
}
```

### `requestRenderStageHidden`

```angelscript
void requestRenderStageHidden(RenderStage stage, bool hidden)
```

Hides or shows a part of the frame. Pass `RenderStage::ItemInHand` to hide the first-person hand while it holds nothing. An item in the hand is drawn separately, and this request does not hide it.

| Parameter | Meaning |
| --- | --- |
| `stage` | The part to hide. See [`RenderStage`](#renderstage). |
| `hidden` | `true` hides the part. `false` removes this module's request. |

Returns nothing.

### `requestCameraRollDegrees`

```angelscript
void requestCameraRollDegrees(float degrees)
```

Tilts the camera view around its forward direction.

| Parameter | Meaning |
| --- | --- |
| `degrees` | Tilt in degrees. Limited to -90 to 90. `0` means no tilt. |

Returns nothing. A `NaN` or infinite value is ignored, and the module's earlier request stays in place.

### `clearCameraRoll`

```angelscript
void clearCameraRoll()
```

Removes this module's camera tilt request. Returns nothing.

### `requestWeather`

```angelscript
void requestWeather(float rain, float lightning)
```

Sets the rain and lightning the game moves toward. Each value is limited to 0 to 1.

| Parameter | Meaning |
| --- | --- |
| `rain` | Target rain level, 0 (none) to 1 (full). |
| `lightning` | Target lightning level, 0 (none) to 1 (full). |

Returns nothing. A `NaN` or infinite value in either parameter is ignored, and the module's earlier request stays in place.

While a request is active, the game's weather changes are kept in the background. When the last request ends, the game's own weather targets come back on the next weather update. To read the current weather, see [world](world.md).

### `clearWeatherRequest`

```angelscript
void clearWeatherRequest()
```

Removes this module's weather request. Returns nothing.

### `requestViewDistance`

```angelscript
void requestViewDistance(int chunks)
```

Sets the render distance in chunks.

| Parameter | Meaning |
| --- | --- |
| `chunks` | Render distance. Limited to `MinViewDistanceChunks` to `MaxViewDistanceChunks`. |

Returns nothing. While any module has a request, every render distance the game asks for is replaced by the lowest active request. When the last request ends, the game's last render distance comes back. If the game has not set a distance yet, the current distance stays as it is.

### `clearViewDistanceRequest`

```angelscript
void clearViewDistanceRequest()
```

Removes this module's render distance request. Returns nothing.

### `requestRenderFix`

```angelscript
void requestRenderFix(RenderFix fix, bool enabled)
```

Turns a rendering fix on or off for this module. A fix stays on while any module turns it on.

| Parameter | Meaning |
| --- | --- |
| `fix` | The fix. See [`RenderFix`](#renderfix). |
| `enabled` | `true` turns the fix on. `false` removes this module's request. |

Returns nothing.

### `requestVanillaHudElementHidden`

```angelscript
void requestVanillaHudElementHidden(VanillaHudElement element, bool hidden)
```

Hides or shows a built-in HUD element. Pass `VanillaHudElement::MobEffects` to hide the game's mob effect icons.

| Parameter | Meaning |
| --- | --- |
| `element` | The HUD element. See [`VanillaHudElement`](#vanillahudelement). |
| `hidden` | `true` hides the element. `false` removes this module's request. |

Returns nothing.

## Enums and constants

### `RenderStage`

| Value | Meaning |
| --- | --- |
| `RenderStage::ItemInHand` | The empty first-person hand. Used with `requestRenderStageHidden`. |

### `RenderFix`

| Value | Meaning |
| --- | --- |
| `RenderFix::LegacyCubemapOffset` | Moves legacy cubemap skyboxes by a small fixed amount to correct their vertical position. The built-in Fix Skybox module turns it on. |

### `VanillaHudElement`

| Value | Meaning |
| --- | --- |
| `VanillaHudElement::MobEffects` | The game's mob effect icons on the HUD. |

### Constants

| Constant | Type | Value | Meaning |
| --- | --- | --- | --- |
| `MinViewDistanceChunks` | `int` | 2 | The lowest render distance `requestViewDistance` accepts. |
| `MaxViewDistanceChunks` | `int` | 256 | The highest render distance `requestViewDistance` accepts. |
