# Screens

This page covers the game's screens as scripts see them: closing a screen, the crafting layout, container screens, and server forms (button forms). Use it to see when each event fires, what you can change, and how to answer a form.

Screen names are the game's own names. The names used on this page are `hud_screen`, `chat_screen`, `start_screen` and `unknown_screen`. `hud_screen` is the gameplay HUD. `unknown_screen` is what the game reports when it has no name for the top screen.

## Events

### `ScreenClosingEvent`

Fires when the game starts to close the top screen.

**When it fires:** each time the game asks the top screen to close. It fires only while at least one script listens for it. It does not fire again for a close that a listener starts while the event is being handled (for example a `closeTopScreen` call inside the listener). A close that a listener cancels does not happen, and the screen stays open.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `screenName` | `string` (read-only) | The name of the top screen when the close started. Empty if the name cannot be read or is longer than 128 bytes. |

**What you can change**

| Member | Type | Effect |
|---|---|---|
| `cancel` | `bool` | Set to `true` to keep the screen open. Defaults to `false`. |

Warnings:
- Read `screenName` in the listener. The name is taken when the event fires, so it is always the screen that was on top at that moment.
- Do not keep the event object after the listener returns.

```angelscript
[module "Screens Close Guard Example"]
[description "Keeps the chat screen open when the game tries to close it"]
[category "Misc"]
class ScreensCloseGuardExample {
    [setting "Keep chat open"]
    [description "Stop the chat screen from closing"]
    bool keepChatOpen = true;

    [onEvent]
    void onScreenClosing(ScreenClosingEvent@ event) {
        if (keepChatOpen && event.screenName == "chat_screen") event.cancel = true;
    }
}
```

### `CraftingLayoutEvent`

Fires for the crafting screen. It has two kinds of call: when the screen opens, and when the player's inventory layout changes while the screen is open. Use it to force the standard layout or the recipe-book layout, or to set whether the recipe book is shown.

**When it fires:**
- **Opening:** once, after the crafting screen is created. `opening` is `true`. The three layout fields all hold the layout the screen was created with.
- **Layout change:** each time the game is about to change the layout while the screen is open. `opening` is `false`. `requestedLayout` is the layout being switched to, and `currentLayout` is the layout now in use.

Layout values are plain integers:

| Value | Layout |
|---|---|
| `1` | Standard layout (no recipe book) |
| `2` | Recipe book layout |

Any other value written to `layout` is ignored. There is no built-in enum. Define your own constants, as the built-in Disable Default Recipe module does.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `opening` | `bool` (read-only) | `true` on the opening call, `false` on a layout change. |
| `requestedLayout` | `int` (read-only) | The layout the game is switching to. On the opening call, the created layout. |
| `currentLayout` | `int` (read-only) | The layout the screen is using now. |
| `entered` | `bool` (read-only) | The game's entered flag for the crafting screen. |

**What you can change**

| Property | Type | Effect |
|---|---|---|
| `layout` | `int` | `1` or `2` sets the layout. On opening, the screen is created with that layout. On a change, the change goes to that layout. Other values are ignored. |
| `recipeBookShown` | `bool` | Whether the recipe book panel is shown. On opening, it is always applied. On a layout change, it is applied only when you changed it from the value it had before your listener ran. |

Warnings:
- The built-in Disable Default Recipe module compares `requestedLayout`, `currentLayout` and `entered` before it changes `layout`. Do the same, so a change is made only when you mean it.

```angelscript
const int ScreensCraftingStandardLayout = 1;
const int ScreensCraftingRecipeBookLayout = 2;

[module "Screens Crafting Layout Example"]
[description "Opens the crafting screen without the recipe book"]
[category "Misc"]
class ScreensCraftingLayoutExample {
    [setting "Hide recipe book"]
    [description "Use the standard layout and hide the recipe book"]
    bool hideRecipeBook = true;

    [onEvent]
    void onCraftingLayout(CraftingLayoutEvent@ event) {
        if (!hideRecipeBook) return;
        if (event.opening) {
            if (event.currentLayout != ScreensCraftingRecipeBookLayout) return;
            event.layout = ScreensCraftingStandardLayout;
            event.recipeBookShown = false;
            return;
        }
        if (event.requestedLayout == ScreensCraftingRecipeBookLayout)
            event.layout = ScreensCraftingStandardLayout;
    }
}
```

### `ContainerScreenTickEvent`

Fires once for each tick of an open container screen while in a world. Container screens include the player inventory, chests, furnaces and shulker boxes. The rate of the ticks is set by the game.

**When it fires:** every tick, in a world, for any container screen. It fires after `ContainerInventoryTickEvent`, which is documented in [inventory.md](inventory.md). It fires only while at least one script listens for it.

**What you can read** (all read-only)

| Property | Type | Meaning |
|---|---|---|
| `collectionName` | `string` | The name of the collection under the mouse, for example `container_items` or `hotbar_items`. Empty when no slot is hovered, or when the name is longer than 128 bytes. |
| `hoveredIndex` | `int` | The index of the hovered slot in that collection. `-1` when no slot is hovered. |
| `sceneName` | `string` | The name of the top screen. |

**What you can change:** nothing. The event is read-only.

Warnings:
- The event runs every tick. Keep the listener cheap, and store only what you need.
- To read the item in the hovered slot, call `containerSlotItem` inside the listener. It is valid only during a container tick. See [inventory.md](inventory.md).

```angelscript
[module "Screens Container Hover Example"]
[description "Prints the container slot under the mouse when it changes"]
[category "Misc"]
class ScreensContainerHoverExample {
    string lastCollection;
    int lastIndex = -2;

    [onEvent]
    void onContainerScreenTick(ContainerScreenTickEvent@ event) {
        if (event.collectionName == lastCollection && event.hoveredIndex == lastIndex) return;
        lastCollection = event.collectionName;
        lastIndex = event.hoveredIndex;
        if (lastIndex >= 0)
            print("Hovering " + lastCollection + " slot " + formatInt(lastIndex));
    }
}
```

### `ModalFormEvent`

Fires when the server opens a button form (a form with a title and a list of buttons) and the form is shown. You can answer the form for the player with `respondToModalForm`.

**When it fires:** once for each button form the server sends and that the game shows as a new screen. It does not fire for forms that are not button forms, for forms that do not match the limits below, or for a form that the game does not show as a new screen. The form is already on screen when the event fires. You cannot stop it from showing.

A form is accepted when all of these hold:
- The form JSON is a `form` with a string `title`, and a `buttons` list of 1 to 64 buttons, each with a string `text`.
- The whole form is at most 64 KB. The title is at most 256 bytes. Each button label is at most 256 bytes.
- The text has no zero bytes.

**What you can read**

| Member | Type | Meaning |
|---|---|---|
| `token` | `uint64` (read-only) | The identifier to pass to `respondToModalForm`. Never `0`. |
| `title` | `string` (read-only) | The form title. It may contain colour codes. |
| `buttonCount()` | `int` | The number of buttons. |
| `buttonLabel(int index)` | `string` | The text of a button, by index starting at `0`. Returns an empty string for an index out of range. |

Button labels can contain colour codes and line breaks. Strip them before you compare labels. The built-in Zeqa Utils and Hive Utils modules do this.

**What you can change:** nothing on the event. You answer the form with `respondToModalForm`.

Warnings:
- The token stays valid only while the form stays open and no newer form has arrived. A newer form, the form closing, or any answer ends the token.
- The answer closes the form. Check the title and the button labels before you answer.

```angelscript
[module "Screens Modal Form Example"]
[description "Picks the Accept button on server forms that have it"]
[category "Misc"]
class ScreensModalFormExample {
    [setting "Auto accept"]
    [description "Answer forms that have an Accept button"]
    bool autoAccept = true;

    [onEvent]
    void onModalForm(ModalFormEvent@ event) {
        if (!autoAccept) return;
        for (int button = 0; button < event.buttonCount(); ++button) {
            if (event.buttonLabel(button) != "Accept") continue;
            respondToModalForm(event.token, button);
            return;
        }
    }
}
```

## Functions

### `closeTopScreen`

```angelscript
bool closeTopScreen(const string &in screenName)
```

Asks the game to close the top screen, if that screen is `chat_screen` and its name equals `screenName`.

| Parameter | Type | Meaning |
|---|---|---|
| `screenName` | `string` | The exact name of the screen to close. Must not be empty and must be at most 128 bytes. |

Returns `true` when the close was started. Returns `false` when:
- `screenName` is empty or longer than 128 bytes;
- the top screen is not `screenName`;
- the top screen is not `chat_screen`. Only the chat screen can be closed this way;
- a `ScreenClosingEvent` listener cancelled the close.

A close started by this function fires `ScreenClosingEvent` like a close started by the player, unless it runs inside that event's listener.

```angelscript
[module "Screens Close Chat Example"]
[description "Closes the chat screen from a script"]
[category "Misc"]
class ScreensCloseChatExample {
    [setting "Close chat after send"]
    [description "Close the chat screen after a message is sent"]
    bool closeOnSend = true;

    [onEvent]
    void onSendFinished(ChatSendFinishedEvent@ event) {
        if (closeOnSend) closeTopScreen("chat_screen");
    }
}
```

### `respondToModalForm`

```angelscript
bool respondToModalForm(uint64 token, int buttonIndex)
```

Answers the server button form that `token` belongs to, by pressing the button at `buttonIndex`. The form closes after the answer.

| Parameter | Type | Meaning |
|---|---|---|
| `token` | `uint64` | The `token` from a `ModalFormEvent`. |
| `buttonIndex` | `int` | The index of the button to press, from `0` to `buttonCount() - 1`. |

Returns `true` when the answer was sent. Returns `false` when:
- `token` is `0` or is not the token of the open form;
- `buttonIndex` is negative or past the last button;
- the form is no longer the top screen;
- the form has already been answered or is closing;
- there is no open form.

A form can be answered only once. A second call with the same token returns `false`.

## Notes

- Keep listeners short. `ContainerScreenTickEvent` runs every tick.
- For how listeners run and how cancelling works, see [events.md](events.md). For writing modules, see [modules.md](modules.md).
