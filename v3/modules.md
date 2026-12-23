# Modules

A module is a script class that Flarial shows in the Click GUI. The player turns it on or off, sets its key and edits its settings. This page covers the module class, its tags, its callbacks, when it runs, and how its key and saved state behave. Settings are in [settings.md](settings.md), and events are in [events.md](events.md).

## A minimal module

```angelscript
[module "Modules Hold Example"]
[description "Prints a message while the key is held."]
[category "Utility"]
[icon "Scripting"]
[defaultKey V]
[toggleType Hold]
[defaultEnabled]
class ModulesHoldExample {
    bool announced = false;

    void onEnable() {
        print("Hold example is running");
    }

    void onDisable() {
        announced = false;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (!announced && inWorld()) {
            print("Hold example is running in a world");
            announced = true;
        }
    }
}
```

The class is a module because of the `[module]` tag. The tags go on the lines above `class`. Flarial reads them before the class is built.

## Class tags

| Tag | Required | Meaning |
|---|---|---|
| `[module "Name"]` | Yes | Makes the class a module. The name is shown in the Click GUI. It must not be empty. |
| `[description "Text"]` | No | The text shown on the module's settings page. |
| `[category "Name"]` | No | The Click GUI group. Default: `"Utility"`. An empty string keeps the default. |
| `[icon "Name"]` | No | The icon for the module. Default: `"Modules"`. |
| `[defaultKey Key]` | No | The key the module starts with. Default: no key. |
| `[defaultEnabled]` | No | The module starts enabled the first time it loads. |
| `[toggleType Type]` | No | How the key switches the module. Default: `Toggle`. |

Quote the name, description, category and icon. Write the key and the toggle type without quotes. Write `[defaultEnabled]` with nothing after it. Do not put a space before the closing `]` of `[toggleType]`, because the game rejects it.

A class with none of these tags is not a module. Its listeners and settings are ignored. If a class has a `[description]`, `[category]`, `[icon]`, `[defaultKey]`, `[defaultEnabled]` or `[toggleType]` tag but no `[module]` tag with a name, the whole plugin fails to load. The error is written to the log.

### `[module]`

The name identifies the module. The Click GUI shows it, and the saved enabled state and key are stored under it (see [Saved state](#saved-state)). Use a different name for each module in your plugin.

### `[category]`

The Click GUI groups modules by category. The known categories are shown in this order:

1. `HUD`
2. `Visual`
3. `Render`
4. `Combat`
5. `Input`
6. `Server`
7. `Utility`
8. `Developer`

Any other name is shown after `Developer`, sorted by name. Use one of the known names when one fits.

### `[icon]`

The icon is one of the icons built into Flarial. Letter case and characters other than letters and digits are ignored, so `"AutoSprint"` and `"auto sprint"` both match. Examples: `"Gear"`, `"Speed"`, `"Scripting"`. An unknown name gives the default icon, `"Modules"`, and a warning in the log.

### `[defaultKey]`

The key takes one key name. It does not take a combination: `Ctrl+K` is rejected and the plugin fails to load. Use `None` for no key. Key names are not case sensitive.

Examples: `[defaultKey F]`, `[defaultKey F3]`, `[defaultKey LMB]`, `[defaultKey MB4]`.

The mouse names are `LMB`, `RMB`, `MMB`, `MB4` and `MB5`, and the longer forms `MB_LEFT`, `MB_RIGHT`, `MB_MIDDLE`, `MB_5` and `MB_6`. The full list of key names is in [keyboard-mouse.md](keyboard-mouse.md).

The default key is used until the player changes the key in the Click GUI. After that, the player's choice is kept. See [Saved state](#saved-state).

### `[defaultEnabled]`

The module starts enabled when it has no saved enabled state, which is the first time it loads. After the player turns it on or off, the saved state is used instead. If the saved state cannot be read, the module starts disabled and a warning is logged.

### `[toggleType]`

The toggle type sets what a key press does. The names are case sensitive.

| Type | What a key press does |
|---|---|
| `Toggle` | Each press turns the module on or off. Releasing the key does nothing. This is the default. |
| `Hold` | The module is on while the key is held and off when it is released. |
| `DoubleTap` | Two presses within 300 ms turn the module on or off. A single press does nothing. |
| `TapOrHold` | If the module is off, a press turns it on. If the key is released after 250 ms or more, the module turns off again, so it is on only while the key is held. If the key is released sooner, the module stays on. If the module is on, a press turns it off. |

Keys are used only while gameplay input is active. That means you are in a world with no game screen or Flarial menu open. A key press is ignored when the module is off.

The F3 key with no other keys has a special case. With `Toggle` or `DoubleTap`, the action happens on release, and it is cancelled if another key was pressed while F3 was held. With `Hold` or `TapOrHold`, the action happens on press, and pressing another key while F3 is held undoes it.

## Callbacks

Declare these methods with exactly these signatures. A method with another signature is never called.

```angelscript
void onEnable()
void onDisable()
void injectUI(InjectedUIManager@ ui)
```

| Callback | When it runs |
|---|---|
| `onEnable` | Each time the module starts running. See [When a module runs](#when-a-module-runs). |
| `onDisable` | Each time the module stops running. This includes a reload of the plugin while it runs. |
| `injectUI` | Once, when the plugin loads. Use it to add HTML or RML panels. See [textures-and-html-ui.md](textures-and-html-ui.md). |

Callbacks are called as the module changes. Do not assume that the game is in a world when `onEnable` runs. Check `inWorld()` yourself.

If a callback fails, the error is written to the [script output](getting-started.md#seeing-output-and-errors) and the rest of that callback does not run.

## The object and its state

The module class is created once each time the plugin loads. Field initialisers and the constructor run at that moment. The object is created even when the module is off.

- Field values are kept while the module is turned on and off, and while the player changes worlds.
- Field values are lost when the plugin reloads and when the game restarts.
- Settings values are saved separately. See [settings.md](settings.md).

## When a module runs

A module runs only when all of these are true:

1. It is enabled. The player turned it on, or its saved state or `[defaultEnabled]` turned it on.
2. It is active. A module with a key is active only after the key has turned it on, according to its toggle type. A module with no key is active as soon as it is enabled.
3. A server rule does not block it. See [Blocked by a server or replay](#blocked-by-a-server-or-replay).
4. A replay is not holding it back. See [Blocked by a server or replay](#blocked-by-a-server-or-replay).

`onEnable` runs when the module starts running. `onDisable` runs when it stops. Its listeners run only while it is running, except listeners marked `[alwaysEnabled]`.

Enabling a module with a key does not run it. The key still has to turn it on. Active state is not saved, so after a reload or a restart a module with a key is enabled but waits for its key. A module with no key runs as soon as it is enabled.

## Listeners

A method that takes one event type and carries the `[onEvent]` tag listens for that event. The parameter must be a handle, such as `ClientTickEvent@`. Each method listens to one event type. A method with more than one parameter stops the plugin from loading. A parameter that is not a listenable event type also stops it from loading. The event types and what each one does are in [events.md](events.md).

```angelscript
[onEvent]
void onTick(ClientTickEvent@ event) {
    // runs while the module is running
}
```

### `[alwaysEnabled]` on a listener

Put `[alwaysEnabled]` on the line below `[onEvent]` to make the listener run even when the module is off, blocked or held back by a replay.

```angelscript
[onEvent]
[alwaysEnabled]
void onTick(ClientTickEvent@ event) {
    // runs whether or not the module is on
}
```

Use it only for work that must keep going. The listener is called every time the event fires, even while the module is off.

A module as a whole cannot be always on. The `[alwaysEnabled]` tag is only for listeners.

### Settings preview and the HUD editor

Two places show a module's render output while it is not running.

- When the player opens a module's settings page in the Click GUI, the module's `RenderEvent` listeners run for that module, so it can show a preview.
- While the HUD editor is open, the `RenderEvent` listeners of enabled modules run, so HUD elements can be placed. See [hud.md](hud.md).

Other listeners do not run in these cases unless the module is running.

### Errors in listeners

If a listener fails, the error is written to the script output. The rest of that listener does not run. Other listeners still run.

## Blocked by a server or replay

### Servers

Flarial has a built-in list of server rules. A rule can block a module by name. Scripts cannot add or change these rules.

When a server blocks an enabled module, the player sees a "Module Blocked" notice with the reason. The module stops running and does not run until the block ends. Its enabled state is kept. When the player leaves the game, the blocks are cleared, and the module runs again if it is still enabled and active.

A plugin that reloads while a block is active stays blocked.

Some server rules limit a setting's value instead of blocking the module. Those show a "Module Limited" notice. Read the limit with `getModuleServerLimit` (see [network.md](network.md)).

### Replays

While a replay plays, most modules do not run. A module the replay uses in its layers does run. A fixed list of built-in modules keeps running during replay. A script module is never in that list, so it cannot keep running during replay unless the replay uses it.

## Saved state

Flarial saves three things for each module. The key is stored under the plugin and the module name.

- **Enabled state.** Saved when the player turns the module on or off in the Click GUI. It is used on every load after that. `[defaultEnabled]` is used only when nothing is saved.
- **Key.** Saved when the player changes the key in the Click GUI. The saved key replaces `[defaultKey]` on every load after that.
- **Toggle type.** Saved with the key. The saved type replaces `[toggleType]` on every load after that.

The plugin is identified by its `id` from `meta.json`, or by its name when it has no `id`. Changing the module name or the plugin `id` makes the saved state start again. See [getting-started.md](getting-started.md) for `meta.json`.

A reload does not change the saved enabled state.

## Errors at load time

These problems stop the plugin from loading. The message is shown on the plugin's card on the Scripts page.

- A module with an empty name, or a `[module]` tag that does not have a name.
- A module tag set (such as `[description]`) on a class with no `[module]` tag.
- A `[defaultKey]` value that is not a key name, such as `Ctrl+K`.
- A `[toggleType]` value that is not one of `Toggle`, `Hold`, `DoubleTap` or `TapOrHold`.
- A listener with more than one parameter.
- A listener whose parameter is not an event type that can be listened to.

## Example: a module with a key and a listener

```angelscript
[module "Modules Hold Key Example"]
[description "Prints a message while the key is held."]
[category "Utility"]
[icon "Scripting"]
[defaultKey V]
[toggleType Hold]
[defaultEnabled]
class ModulesHoldKeyExample {
    bool announced = false;

    void onEnable() {
        print("Hold example is running");
    }

    void onDisable() {
        announced = false;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (!announced && inWorld()) {
            print("Hold example is running in a world");
            announced = true;
        }
    }
}
```

With `[defaultEnabled]` and a key, the module is enabled at load but runs only while V is held in a world.

## Example: a listener that runs while the module is off

```angelscript
[module "Modules World Clock Example"]
[description "Counts game ticks in a world. Counting continues while the module is off."]
[category "Developer"]
[icon "Scripting"]
class ModulesWorldClockExample {
    uint worldTicks = 0;

    [onEvent]
    [alwaysEnabled]
    void onTick(ClientTickEvent@ event) {
        if (!inWorld()) return;
        worldTicks++;
        if (worldTicks % 1200 == 0) print("1200 ticks in a world");
    }
}
```
