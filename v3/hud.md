# HUD, crosshair and overlays

This page covers how a script works with the HUD: when its HUD modules may draw, how the HUD editor moves them, the
game's crosshair, block outline, fire overlay and coordinates, the GUI scale, and the chat and scoreboard backgrounds.
Drawing the HUD itself is covered in [Immediate UI](immediate-ui.md).

## Events

### `ModuleHudVisibilityEvent`

Asks whether a HUD module may draw right now. A listener can hide the HUD, but it cannot show a hidden HUD.

**When it fires:** on each call to `moduleHudVisible()`, when the gameplay HUD is visible (see `gameplayHudVisible()`)
and at least one script listens to this event. It does not fire when the gameplay HUD is hidden, because
`moduleHudVisible()` returns `false` before it asks. It runs synchronously, so the answer is ready when the call returns.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `hidden` | `bool` | `true` when an earlier listener, or your own `requestHide()` in this call, has hidden the HUD. |

**What you can change**

| Member | Effect |
|---|---|
| `bool requestHide()` | Asks to hide the HUD for this query. Returns `true` while the event is valid. |

The request is kept only when your listener returns without an error. If the listener throws, its request is dropped.
A hide request does not stop the game from drawing anything. Only HUD code that calls `moduleHudVisible()` follows it.

Keep the listener cheap: it runs on every HUD query. Do not keep the event after the listener returns.

**Example**

```angelscript
[module "HUD Visibility Example"]
[description "Hides the HUD modules that follow moduleHudVisible() while its setting is on"]
[category "Misc"]
class HudVisibilityExample {
    [setting "Hide HUD modules"]
    [description "Hides every HUD module that checks moduleHudVisible()."]
    bool hideHud = true;

    [onEvent]
    void onHudVisibility(ModuleHudVisibilityEvent@ event) {
        if (hideHud) event.requestHide();
    }
}
```

### `FireOverlayHeightEvent`

Lets a script move the fire overlay: the flames the game draws at the edge of the view.

**When it fires:** once per draw of the fire overlay, before the game draws it. It fires every time the game draws
the overlay, so keep the listener cheap.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `originalHeight` | `float` | The height the game would use for this draw. Read-only. |

**What you can change**

| Property | Type | Meaning |
|---|---|---|
| `height` | `float` | The height to use for this draw. Lower values raise the fire, higher values lower it. Valid values are from `-0.1` to `1.0`. |

If you set `height` to a value that is not finite or is outside `-0.1` to `1.0`, the game uses `originalHeight`.
If you leave it alone, `height` already equals `originalHeight`. The change lasts for this draw only. The next draw
starts again from the game's height.

**Example**

```angelscript
[module "Fire Overlay Example"]
[description "Moves the fire overlay down by a set amount"]
[category "Visual"]
class FireOverlayExample {
    [setting "Lower by"]
    [description "How far to move the fire overlay down from the game's position."]
    [min 0.0f] [max 1.0f] [step 0.01f]
    float lowerBy = 0.1f;

    [onEvent]
    void onFireOverlay(FireOverlayHeightEvent@ event) {
        event.height = clamp(event.originalHeight + lowerBy, -0.1f, 1.0f);
    }
}
```

### `ShouldDisplayVanillaCoordinatesEvent`

Lets a script hide the game's own coordinates display.

**When it fires:** each time the game asks whether to show its coordinates. The event only fires when the game would
show them: the game's coordinates setting is on and the player is in the world. The game asks this while it draws the
HUD, so keep the listener cheap. The event does not fire again while one of its listeners is running.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `display` | `bool` | `true` when the game would show its coordinates. |

**What you can change**

| Property | Type | Meaning |
|---|---|---|
| `display` | `bool` | Set to `false` to hide the coordinates for this check. Setting it to `true` changes nothing, because the event only fires when the game already shows them. |

**Example**

```angelscript
[module "Coordinates Example"]
[description "Hides the game's coordinates while enabled"]
[category "Visual"]
class CoordinatesExample {
    [onEvent]
    void onCoordinates(ShouldDisplayVanillaCoordinatesEvent@ event) {
        event.display = false;
    }
}
```

### `RenderCrosshairEvent`

Lets a script hide the game's crosshair, the cursor in the centre of the screen.

**When it fires:** each time the game draws its crosshair, before the draw. Every enabled module that listens gets the
event. Each one can request suppression, and no module can undo another module's request.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `pass` | `int` | An integer the game passes with each draw. The game's own crosshair does not use it, and its meaning is not documented. |
| `suppressed` | `bool` | `true` when the draw is already suppressed, by an earlier listener or by your `requestSuppression()` in this call. |

**What you can change**

| Member | Effect |
|---|---|
| `void requestSuppression()` | Hides the game's crosshair for this draw. |

The request is kept only when your listener returns without an error. If the listener throws, the crosshair stays
visible unless another listener requested suppression.

**Example**

```angelscript
[module "Crosshair Example"]
[description "Hides the game's crosshair while enabled"]
[category "Visual"]
class CrosshairExample {
    [onEvent]
    void onCrosshair(RenderCrosshairEvent@ event) {
        event.requestSuppression();
    }
}
```

### `RenderOutlineSelectionEvent`

Lets a script replace the game's outline around the block the player is looking at. The outline is the selection box
drawn around that block.

**When it fires:** each time the game draws the block outline. It is not fired when no script listens to it, so it
costs nothing when no script uses it.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `blockPosition` | `IVec3` | The block position of the outlined block. Read-only. It is `(0, 0, 0)` if the event is read after its listener has returned. |
| `renderReady()` | `bool` | `true` when `drawGeometry()` and `projectWorld()` can draw for this outline right now. |

**What you can change**

| Member | Effect |
|---|---|
| `bool cancel` | `true` hides the game's outline for this draw. The value is kept even if your listener throws later. |
| `bool drawGeometry(const array<WorldVertex> &in vertices, const array<uint> &in indices, const WorldDrawStyle &in style)` | Draws your mesh in the world for this frame. Returns `false` when `renderReady()` is `false` or the mesh could not be drawn. See [World geometry](world-geometry.md). |
| `WorldProjection projectWorld(const Vec3 &in position) const` | Converts a world position to a screen position. Returns an empty projection when `renderReady()` is `false`. See [World geometry](world-geometry.md). |

Set `cancel` only after `drawGeometry()` returns `true`. Otherwise the outline disappears and nothing replaces it.
Do not keep the event after the listener returns.

**Example**

```angelscript
[module "Outline Example"]
[description "Hides the game's block outline while enabled"]
[category "Visual"]
class OutlineExample {
    [onEvent]
    void onOutline(RenderOutlineSelectionEvent@ event) {
        event.cancel = true;
    }
}
```

## Functions

### Visibility and editor state

#### `bool moduleHudVisible()`

Returns `true` when a HUD module may draw now. It returns `false` when the gameplay HUD is hidden (see
`gameplayHudVisible()`), and when a listener of `ModuleHudVisibilityEvent` hid the HUD. It returns `false` when no world
is open, because the gameplay HUD is hidden then. It never fails.

#### `bool gameplayHudVisible()`

Returns `true` when a world is open, no menu is open, and the game's option to hide the HUD is off. Otherwise it returns
`false`. It takes no parameters and never fails.

#### `bool settingsPreview()`

Returns `true` only while code from the module whose settings page is open in the click GUI runs. Helper objects that
module calls count too. Returns `false` for every other module, and when no settings page is open.

Use it to draw sample content while the user is looking at your settings:

```angelscript
const bool preview = settingsPreview();
```

#### `bool hudEditing()`

Returns `true` while the HUD editor is open. A narrower second case also returns `true` while the editor records the
boxes of a module that a replay is driving. Ordinary HUD code does not need that case.

Draw sample content when `hudEditing()` is `true` and there is no world, so the user has something to move.

### Game GUI scale

#### `float gameGuiScale()`

Returns the GUI scale the game is using now. Returns `0` when no world is open, or when the game's GUI data is not ready.
A positive value is always finite.

#### `bool setGameGuiScale(float scale)`

Asks the game to use `scale` as its GUI scale. The game recalculates its layout when the value changes.

| Parameter | Range | Default |
|---|---|---|
| `scale` | `1` to `128`, finite | none |

Returns `true` when the value is accepted, including when it equals the current request. Returns `false` when `scale` is
not finite or is outside `1` to `128`, or when the game's GUI is not ready (for example, before the game has started).

Only one scale override exists at a time. A new value from any script replaces the previous one. The override stays set
until `clearGameGuiScale()` is called, or until the scripts reload or unload. Calling this every frame with the same
value costs almost nothing, so an `onRender` listener can keep it applied.

#### `void clearGameGuiScale()`

Removes the scale override, so the game uses its own scale again. It does nothing when no override is set. It clears the
override from any script, not only the one that set it.

### Chat and scoreboard backgrounds

#### `bool setChatBackgroundOpacity(float opacity)`

Sets the opacity of the chat background in the in-world HUD. `opacity` is clamped to `0` (invisible) to `1` (the game's
full opacity). Returns `false` when `opacity` is not finite, and `true` otherwise. The value stays set while the HUD is
not showing, and it applies again when the in-world HUD shows.

#### `void clearChatBackgroundOpacity()`

Restores the game's chat background opacity. Does nothing when no override is set.

#### `bool setScoreboardBackgroundOpacity(float opacity)`

Sets the opacity of the sidebar scoreboard background: the panel behind the scoreboard and the background behind its
title. `opacity` is clamped to `0` to `1`. It follows the same rules as `setChatBackgroundOpacity()`: `false` for a
non-finite value, and the value applies while the in-world HUD shows.

#### `void clearScoreboardBackgroundOpacity()`

Restores the game's sidebar scoreboard background opacity. Does nothing when no override is set.

When a script reloads or unloads, Flarial clears the GUI scale override and both background opacity overrides.

**Example: GUI scale**

```angelscript
[module "GUI Scale Example"]
[description "Sets the game's GUI scale while enabled"]
[category "Visual"]
class GuiScaleExample {
    [setting "GUI scale"]
    [description "The GUI scale to request from the game."]
    [min 1.0f] [max 128.0f] [step 0.1f]
    float scale = 2.0f;

    void onEnable() {
        if (!setGameGuiScale(scale)) print("The game's GUI is not ready yet");
    }

    void onDisable() {
        clearGameGuiScale();
    }

    [onEvent]
    void onRender(RenderEvent@) {
        setGameGuiScale(scale);
    }
}
```

**Example: chat background**

```angelscript
[module "Chat Background Example"]
[description "Sets the chat background opacity while enabled"]
[category "Visual"]
class ChatBackgroundExample {
    [setting "Opacity"]
    [description "Opacity of the chat background, from 0 (invisible) to 1 (the game's full opacity)."]
    [min 0.0f] [max 1.0f] [step 0.05f]
    float opacity = 0.4f;

    void onDisable() {
        clearChatBackgroundOpacity();
    }

    [onEvent]
    void onRender(RenderEvent@) {
        setChatBackgroundOpacity(opacity);
    }
}
```

## HUD editor and your HUD module

The HUD editor lets the player drag and resize HUD modules. The player opens it with the Edit button in the click GUI.
While it is open, the game's menus hide, every HUD module with a box keeps drawing, and each box gets an outline with the
module's name.

Using the editor:

- Drag a box to move it. Hold `CTRL` while dragging to move it without snapping.
- Snapping lines up a box with the screen edges, the screen centre, the other boxes and a grid. A magenta line marks an
  alignment and a cyan line marks a grid line.
- Drag a box's edges, or scroll over it, to change its size. This needs the `uiScale` setting described below.
- Right-click a box to open a compact settings panel for that module.
- `CTRL+Z` undoes a change and `CTRL+Y` redoes it. `ESC` leaves the editor.

Changes are ordinary setting values. Dragging writes the offsets as you move, and the final values are saved when the
drag ends. Config save and load include them.

### What makes a module movable

A module gets a box in the editor when it has two `float` settings with one of these pairs of names:

| x setting | y setting | Unit |
|---|---|---|
| `horizontalOffset` | `verticalOffset` | Pixels from the module's anchor. |
| `percentageX` | `percentageY` | Fraction of the screen size. |

The editor keeps each value inside the setting's `[min]` and `[max]`. Give both settings a range.

A float setting named `uiScale` (shown as "Size") makes the box resizable. The editor changes it when the player resizes
the box or scrolls over it.

A box exists only while the module draws. Draw the HUD with `uiPanel(...)`, as described in [Immediate UI](immediate-ui.md):
the editor follows panels drawn that way. Parts drawn some other way are not tracked, so they do not change the box.
A module that draws only on an event, such as a toast, has a box only while it draws.

The example below declares the settings. Draw your HUD where the comment says.

```angelscript
[module "HUD Placement Example"]
[description "Declares the settings the HUD editor moves and resizes"]
[category "Misc"]
class HudPlacementExample {
    [section "Position"]
    [setting "Horizontal Offset"]
    [description "Pixels from the HUD screen anchor."]
    [min -4096.0f] [max 4096.0f] [step 1.0f]
    float horizontalOffset = 0.0f;

    [setting "Vertical Offset"]
    [description "Pixels from the HUD screen anchor."]
    [min -4096.0f] [max 4096.0f] [step 1.0f]
    float verticalOffset = 0.0f;

    [setting "Size"]
    [description "Scale of the HUD element."]
    [min 0.1f] [max 5.0f] [step 0.05f]
    float uiScale = 1.0f;

    [onEvent]
    void onRender(RenderEvent@) {
        if (!moduleHudVisible() && !hudEditing()) return;
        // Draw the HUD here with uiPanel(...). See the Immediate UI page.
    }
}
```

The gate in `onRender` is the usual check for a HUD module. It lets the module draw when the gameplay HUD is visible,
and also while the editor is open, so the player can see and move the box.
