# Textures, materials, resource packs and injected UI

This page covers the game's own textures, the built-in materials that change how an image is drawn, the list of active resource packs, and the injected UI layer. Injected UI lets a module add its own markup to the HUD layer and show values that update from script.

## Game textures

A `GameTexture` is a handle to a texture the game has loaded. A `Texture` is a texture your script can draw. Get a `Texture` by passing a `GameTexture` to `importGameTexture`.

You cannot create a `Texture`, `GameTexture` or `Material` with `new`. You only get them from the functions on this page, or from functions on other pages that return a `Texture`, such as `playerHeadTexture` on the [players](players.md) page.

### `gameTexture`

```angelscript
GameTexture@ gameTexture(const string &in path)
```

Returns a `GameTexture` for a texture in the game's resources, or `null`.

| Parameter | Rules |
|---|---|
| `path` | Must start with `textures/` and be longer than that prefix. At most 256 bytes. Must not contain `..`, `\`, `:` or control characters. |

- Returns `null` when the path breaks a rule above, when the game has not loaded the texture yet, or when no game client is running.
- The first call can start the game loading the texture. Keep calling on later ticks or renders until it returns an object.
- Call it from an event handler, such as a tick or render event.

### `GameTexture`

| Method | Returns | Meaning |
|---|---|---|
| `isValid()` | `bool` | Always `true` for an object that `gameTexture` returned. It does not tell you whether the texture can be imported right now. Check the result of `importGameTexture` for that. |

### `importGameTexture`

```angelscript
Texture@ importGameTexture(GameTexture@ source)
```

Returns a `Texture` you can draw, or `null`.

- Returns `null` when `source` is `null` or invalid, or when the game no longer has the texture loaded.
- Pass the same `GameTexture` again on a later call if the first call returned `null`.

### `Texture`

| Method | Returns | Meaning |
|---|---|---|
| `isValid()` | `bool` | `true` when the texture can be drawn. |
| `width()` | `uint` | Width in pixels. `0` when there is no texture. |
| `height()` | `uint` | Height in pixels. `0` when there is no texture. |

Check `isValid()` before you draw with a stored `Texture`. The built-in scripts do this, and get the texture again when it is not valid.

## Materials

A `Material` decides how an image or mesh is drawn: the filtering, and whether it fills a colour, draws the texture, or inverts what is behind it.

### `getMaterial`

```angelscript
Material@ getMaterial(const string &in name)
```

Returns the built-in material with the given name, or `null` when there is no material with that name. Names are case sensitive.

| Name | Texture needed | Effect |
|---|---|---|
| `FillColor` | No | Draws a solid fill in the draw's tint colour. |
| `Textured` | Yes | Draws the texture with linear filtering. |
| `TexturedNearest` | Yes | Draws the texture with point filtering. Use it for pixel art such as the game's GUI sprites. |
| `ColourInvert` | Yes | Inverts what is behind the texture, using the texture's alpha as a mask. Opaque white areas invert the background. Transparent areas leave it unchanged. The texture's own colours are not inverted. |
| `ColourInvertNearest` | Yes | The same as `ColourInvert`, with point filtering. |

### `Material`

| Method | Returns | Meaning |
|---|---|---|
| `isValid()` | `bool` | `true` for any material that `getMaterial` returned. |

Materials have no other properties or methods.

### Using a material with a texture

Materials are used in two places:

- **Immediate UI images.** Pass the material as the fourth argument of an image call on a `Rect`, `Row` or `Col`. The image needs a valid `Texture`. The call returns `false` and draws nothing when the texture or material is not valid. See [immediate UI](immediate-ui.md).

  ```angelscript
  bool image(Texture@ texture, UIConfig config, UIImageConfig options, Material@ material)
  ```

  An image without a material uses `image(Texture@, UIConfig)` or `image(Texture@, UIConfig, UIImageConfig)`. These also return `bool`.

- **Mesh draws.** Pass the material to `draw` on a render transaction, with a mesh and a texture. See [drawing](drawing.md). A material that needs a texture returns `false` when the texture is `null` or not valid. `FillColor` accepts a `null` texture.

## Resource packs

### `getActiveResourcePacks`

```angelscript
array<ResourcePack@>@ getActiveResourcePacks()
```

Returns the packs the game is using, as a new array on each call.

- The array is empty when no pack is active or the game has no pack stack yet.
- Packs from the world stack come before packs from the global stack. The exact order between the two stacks has not been confirmed in game.
- The game's built-in vanilla content is not listed. A game that uses only vanilla content returns an empty array.
- Each call builds a new array. Call it on a timer, not every frame.

### `ResourcePack`

| Method | Returns | Meaning |
|---|---|---|
| `name()` | `string` | The pack's name. It may contain `§` colour codes. |
| `description()` | `string` | The pack's description. It may be empty and may contain `§` colour codes. |
| `uuid()` | `string` | The pack's identifier, in the form `8-4-4-4-12` hex digits. |
| `version()` | `string` | The pack's version, such as `1.0.0`. It may be empty. |
| `icon()` | `Texture@` | The pack's icon as a `Texture`, or `null` when the pack has no icon or it is not loaded yet. Ask again later if it is `null`. |

The icon is kept for as long as the pack stays active. A later call for the same pack returns the same texture.

## Injected UI

Injected UI lets a module add markup to the HUD layer. The markup is laid out over the whole screen. Block elements such as `div` take mouse input, so keep them small.

The module's markup is shown only while the module is on (enabled and turned on). It is hidden when the module is off.

### `injectUI`

```angelscript
void injectUI(InjectedUIManager@ ui)
```

Declare this method in your module class to set up the module's injected UI. The game calls it once for each module, when the plugin loads or reloads. This happens before the module is enabled for the first time.

Use the `ui` handle only inside this method. Do not store it. A stored handle raises an error when you use it later.

### `InjectedUIManager`

| Method | Meaning |
|---|---|
| `addRml(const string &in rml)` | Sets the markup for this module. Calling it again replaces the earlier markup. |
| `addCss(const string &in css)` | Sets a stylesheet for this module's markup. It is ignored unless you also call `addRml` with non-empty markup. |
| `bindUIData<T>(T &inout obj, const string &in name)` | Makes the members of `obj` available to the markup under `name`. See [binding data](#binding-data). |

Notes:

- Set the markup once, in `injectUI`. Changes to the markup made after `injectUI` may not appear.
- The stylesheet is added to one document that all modules share. Use specific class names so that your rules do not change other modules' elements.
- The markup uses RML. The stylesheet uses RCSS, a CSS-like language. Show a bound member with <code v-pre>{{ name.member }}</code>, where `name` is the name given to `bindUIData`.

### Binding data

`bindUIData` connects a script object to the markup, so the markup shows its current values.

```angelscript
void bindUIData<T>(T &inout obj, const string &in name)
```

- Pass a value of a script-defined class, not a handle.
- Allowed members are `bool`, `int8`, `int16`, `int`, `int64`, `uint8`, `uint16`, `uint`, `uint64`, `float`, `double` and `string`.
- Any other member type (a handle, a nested script class, or an array) stops the binding. An error is logged and the object is not bound.
- Bind one object per module. A second `bindUIData` call in the same module replaces the first binding.

Changing a member does not update the screen. Call `dirtyUIData` after you change bound members.

### `dirtyUIData`

```angelscript
void dirtyUIData<T>(T &inout obj)
```

Tells the markup to read the bound members of `obj` again.

- `obj` must be a value of a script-defined class that was bound with `bindUIData`. Otherwise an error is logged and nothing happens.
- Call it once after you change one or more bound members, not once per change.

## Example: game texture with a material

This module draws a game icon in the top-left corner while the player is in a world. The icon is loaded on ticks until the game provides it. It is drawn with the pixel-sharp material.

```angelscript
[module "Textures HUD Example"]
[description "Draws a game icon with a pixel-sharp material."]
[category "HUD"]
class TexturesHudExample {
    GameTexture@ source;
    Texture@ icon;
    Material@ material;
    double nextAttempt = 0.0;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (icon !is null && icon.isValid()) return;
        const double now = monotonicSeconds();
        if (now < nextAttempt) return;
        nextAttempt = now + 0.5;
        if (source is null) @source = gameTexture("textures/gui/icons");
        if (source is null) return;
        @icon = importGameTexture(source);
    }

    [onEvent]
    void onRender(RenderEvent@) {
        if (!inWorld() || icon is null || !icon.isValid()) return;
        if (material is null) @material = getMaterial("TexturedNearest");
        if (material is null || !material.isValid()) return;
        uiPanel(uiRectCallback(this.drawIcon), ScreenAttach::leftTop, UIConfig().absolutePosition(20.0f, 20.0f));
    }

    void drawIcon(Rect@ panel) {
        panel.image(icon, UIConfig().sizingExact(32.0f, 32.0f), UIImageConfig(), material);
    }
}
```

## Example: injected UI with bound data

This module shows a tick counter in the module layer. The counter increases on every game tick.

```angelscript
class InjectedUiExampleState {
    int ticks = 0;
}

[module "Injected UI Example"]
[description "Shows a tick counter in the module layer."]
[category "HUD"]
class InjectedUiExample {
    InjectedUiExampleState state;

    void injectUI(InjectedUIManager@ ui) {
        ui.addRml('<div class="injected-ui-example">Ticks: {{ injected_ui_example.ticks }}</div>');
        ui.addCss('.injected-ui-example { color: #ffffff; font-size: 20dp; }');
        ui.bindUIData<InjectedUiExampleState>(state, "injected_ui_example");
    }

    [onEvent]
    void onTick(ClientTickEvent@) {
        state.ticks++;
        dirtyUIData<InjectedUiExampleState>(state);
    }
}
```

## Example: listing resource packs

This module prints the active resource packs every five seconds while the player is in a world.

```angelscript
[module "Resource Pack Example"]
[description "Prints the active resource packs every few seconds."]
[category "Misc"]
class ResourcePackExample {
    double nextPrint = 0.0;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        const double now = monotonicSeconds();
        if (now < nextPrint) return;
        nextPrint = now + 5.0;

        array<ResourcePack@>@ packs = getActiveResourcePacks();
        for (uint i = 0; i < packs.length(); ++i) {
            if (packs[i] is null) continue;
            print("Resource pack: " + packs[i].name());
        }
    }
}
```

## Signatures

```angelscript
GameTexture@ gameTexture(const string &in path)
Texture@ importGameTexture(GameTexture@ source)
Material@ getMaterial(const string &in name)
array<ResourcePack@>@ getActiveResourcePacks()
void injectUI(InjectedUIManager@ ui)
void dirtyUIData<T>(T &inout obj)
```

## Finding problems in your HTML UI

These keys work while at least one of your scripts is enabled. They cover HTML UI that comes from modules. They do not show or reload Flarial's own menus. While they work, the game does not receive them.

| Key | What it does |
| --- | --- |
| **F8** | Opens or closes the debugger. It shows the elements, their styles, the data models and an event log. Open the Flarial menu when you need the mouse pointer. |
| **F9** | Reloads the module documents. |
| **F10** | Reloads the module styles. |
