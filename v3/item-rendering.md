# Item rendering

This page covers how scripts change the way the game draws items. Use it to move, hide or cancel held and dropped
items, to move or hide the selected hotbar slot highlight, and to change text the game draws.

Three events are covered:

- `ItemRenderEvent`: the bare hand, held items and dropped items.
- `DrawHotbarSelectedImage`: the highlight on the selected hotbar slot.
- `GameDrawTextEvent`: text the game draws.

## `ItemRenderEvent`

Tells you that the game is about to draw the player's bare hand, an item in the player's hand, or a dropped item. You
can move the draw, change its swing angle, or cancel it.

**When it fires:** each time the game draws one of these, while the 3D world is drawn. It does not fire for items
drawn without the world, such as in menus. It fires once per draw, so with a held item it runs once for that item, and
it can run several times a frame when several dropped items are in view.

**When it does not fire:** for items held by other players. Only the local player's held items, the bare hand, and
dropped items reach scripts.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `context` | `ItemRenderContext` | What is being drawn. See the table below. |
| `hasItem` | `bool` | `true` when the draw has an item with a count above zero. `false` for the bare hand. |
| `identifier` | `string` | The item's identifier as the game stores it. Empty when `hasItem` is `false`. |
| `isBlockItem` | `bool` | `true` when the item is a block. |
| `isOffhand` | `bool` | `true` when the item is in the offhand slot. Always `false` for dropped items. |
| `hasActor` | `bool` | `true` for dropped items. |
| `actor` | `Actor@` | The dropped item entity. `null` unless `hasActor` is `true`. |
| `hasSwingProgress` | `bool` | `true` when the swing animation belongs to this draw. `false` for dropped items. |
| `swingProgress` | `float` | Swing progress from 0 to 1. Returns 0 when `hasSwingProgress` is `false`. |
| `cameraRight` | `Vec3` | The camera's right direction. |
| `renderOrigin` | `Vec3` | The camera's target position in the world. Always `(0, 0, 0)` for the bare hand. |

**What you can change**

| Member | Type | What the player sees |
|---|---|---|
| `matrix` | `Matrix` | Moves, rotates or scales this one draw. It starts as the game's transform for the draw. A matrix with `NaN` or infinite values is ignored and the item draws normally. |
| `swingAngle` | `float` | The tilt of the bare hand at the peak of its swing, in degrees around the hand's X axis. Used only for the bare hand. Other contexts ignore it. A non-finite value is ignored. |
| `cancel` | `bool` | Set to `true` to skip this draw. The bare hand, the item, or the dropped item is not drawn. |

### `ItemRenderContext`

| Value | Meaning |
|---|---|
| `FirstPersonHand` | The first-person view. With `hasItem` `false`, it is the bare hand. With `hasItem` `true`, it is the item in the player's hand. |
| `ThirdPersonHeld` | An item held by the local player as others see it. |
| `DroppedItem` | An item lying on the ground. `hasActor` is `true`. |

**Warnings**

- The event runs for every visible item draw, so keep the handler cheap.
- Do not keep the event after the function returns.
- If the handler raises an error, the game logs it and draws the item. Changes made before the error stay in effect.
- Edits from several modules add up. Each module sees the changes made by the modules before it.
- The game can also hide the bare hand with the render overrides. See [Render events](render-event.md).

**Example**

```angelscript
[module "Item Rendering Held Example"]
[description "Moves held items down and hides dropped blocks"]
[category "Visual"]
class ItemRenderingHeldExample {
    [setting "Hide dropped blocks"]
    [description "Hides dropped block items"]
    bool hideDroppedBlocks = false;

    [setting "Held item down"]
    [description "How far to move held items down"]
    [min 0.0f] [max 1.0f] [step 0.01f]
    float lowerAmount = 0.0f;

    [onEvent]
    void onItemRender(ItemRenderEvent@ event) {
        if (event.context == ItemRenderContext::DroppedItem) {
            if (hideDroppedBlocks && event.isBlockItem) event.cancel = true;
            return;
        }
        if (event.context == ItemRenderContext::ThirdPersonHeld && lowerAmount != 0.0f)
            event.matrix = translate(event.matrix, Vec3(0.0f, -lowerAmount, 0.0f));
    }
}
```

## `DrawHotbarSelectedImage`

Tells you that the game is drawing the highlight on the selected hotbar slot. You can move, resize, or hide that
highlight for this draw.

**When it fires:** each time the game draws the selected-slot highlight, normally once per frame while the hotbar is
shown. It fires only after the game has loaded the highlight image. It does not fire for other hotbar images.

**When it does not fire:** when the game's own position or size values for the highlight are invalid.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `originalX` | `float` | The game's X position for the highlight. |
| `originalY` | `float` | The game's Y position for the highlight. |
| `texture` | `GameTexture@` | The highlight image. See [Textures and HTML UI](textures-and-html-ui.md). |
| `textureGeneration` | `uint64` | Changes when the game replaces the highlight image, for example after a resource reload. Compare it with the value you saw last time to reset any animation. |
| `suppressed` | `bool` | `true` when the highlight is hidden for this draw, by you or by another module. |

**What you can change**

| Property or method | Type | What the player sees |
|---|---|---|
| `x`, `y` | `float` | The position of the highlight. Starts at the game's value. |
| `width`, `height` | `float` | The size of the highlight. Must be at least 0. |
| `uvX`, `uvY`, `uvWidth`, `uvHeight` | `float` | The part of the image that is shown. |
| `requestSuppression()` | method | Hides the highlight for this draw. |
| `getGameTexture(path)` | `GameTexture@` | Returns a game texture by resource path, for example `textures/gui/icons`. Returns `null` when the game has no texture for that path or after four calls in one callback. Use it inside the function only. |

Each of `x`, `y`, `width`, `height`, `uvX`, `uvY`, `uvWidth` and `uvHeight` must be a finite number between -32768 and
32768. `width` and `height` must not be negative. If you assign a value outside these limits, the script raises an
error at that line, the value is not applied, and the rest of the function does not run.

The position and size use the same coordinates the game uses for the hotbar.

**Warnings**

- The changes you make are kept only when your function finishes without an error. If it raises an error, its changes
  to this highlight are dropped. Changes made by modules that ran earlier stay.
- Do not keep the event after the function returns.
- Call `getGameTexture` only inside the function. After the function returns it gives `null`.

**Example**

```angelscript
[module "Item Rendering Hotbar Example"]
[description "Moves the selected slot highlight up or hides it"]
[category "Visual"]
class ItemRenderingHotbarExample {
    [setting "Hide highlight"]
    [description "Hides the selected slot highlight"]
    bool hideHighlight = false;

    [setting "Lift"]
    [description "How far to move the highlight up"]
    [min 0.0f] [max 64.0f] [step 1.0f]
    float lift = 0.0f;

    [onEvent]
    void onDrawHighlight(DrawHotbarSelectedImage@ event) {
        if (hideHighlight) {
            event.requestSuppression();
            return;
        }
        event.y = event.originalY - lift;
    }
}
```

## `GameDrawTextEvent`

Tells you that the game is about to draw a piece of text. You can change the text. The game draws the changed text.

**When it fires:** each time the game draws text in its interface, including menus outside a world. It can run many
times a frame, so keep the handler cheap.

**When it does not fire:** when the text is longer than 16384 bytes or contains a NUL character. The game draws that
text unchanged and scripts do not see it.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `text` | `string` | The text the game is about to draw. |

**What you can change**

| Property | Type | What the player sees |
|---|---|---|
| `text` | `string` | The text the game draws. A value longer than 16384 bytes, or one that contains a NUL character, is refused: the script raises an error and the text is not changed. |

**Warnings**

- Do not keep the event after the function returns.
- The event cannot be cancelled. To hide text, set `text` to an empty string.

**Example**

```angelscript
[module "Game Draw Text Example"]
[description "Replaces the word Health with HP in game text"]
[category "Misc"]
class GameDrawTextExample {
    [onEvent]
    void onGameDrawText(GameDrawTextEvent@ event) {
        const string text = event.text;
        const int position = text.findFirst("Health");
        if (position < 0) return;
        event.text = text.substr(0, uint(position)) + "HP" + text.substr(uint(position) + 6);
    }
}
```
