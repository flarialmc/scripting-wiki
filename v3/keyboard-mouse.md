# Keyboard and mouse

This page covers what a script sees for key presses, mouse buttons and the mouse wheel. It also covers the checks for whether gameplay is active and whether a key chord such as `Ctrl+Shift+K` is held.

## Which event to use

| You want | Use | Fires |
|---|---|---|
| A key going down or up | `KeyInputEvent` | Once per press and once per release of a key in the `Key` enum |
| A mouse button going down or up | `MouseButtonEvent` | Once per press and once per release of a mouse button |
| The mouse wheel moving | `MouseWheelEvent` | Once per wheel report |
| Held keys being forgotten | `KeyInputResetEvent` | When the game window loses focus |

Events work as described in [Events](events.md). Each listener takes one handle parameter, for example `KeyInputEvent@ event`.

## Gameplay state

Two functions tell you what the player is doing. Use them before you act on a key or click.

- `gameplayInputActive()` is true only in a world, with no game menu screen open and no Flarial click GUI open.
- `flarialMenuOpen()` is true while the Flarial click GUI is open. It is also true while a built-in feature has taken over menu input.

Events do not check these for you. `KeyInputEvent` and `MouseButtonEvent` fire in menus, in chat and in text boxes. Check `gameplayInputActive()` yourself when you only want gameplay keys.

## KeyInputEvent

Tells you that a mapped key went down or came up.

**When it fires:** on every press and release of a key that Flarial maps to a `Key` value. It fires once per physical press. Holding a key down does not fire it again (auto-repeat is ignored). It fires for every screen, including chat, menus and text boxes. Keys with no `Key` value, such as Insert, Page Up, Pause or the Windows key, never fire it.

It runs for every key press and release, so return early when the event is not for you.

### What you can read

| Property | Type | Meaning |
|---|---|---|
| `key` | `Key` | The key that changed. |
| `down` | `bool` | `true` for a press, `false` for a release. |
| `cancel` | `bool` | `true` if the event is already cancelled, by Flarial or by an earlier listener. |

### Methods

| Method | Returns | Meaning |
|---|---|---|
| `matchesChord(const string &in chord)` | `bool` | `true` only for a press that is not cancelled, when every key in the chord is held and this key is one of the chord's keys. See [Chord strings](#chord-strings). |

`matchesChord` does not check whether gameplay is active. It returns `false` for a chord that has no keyboard key, such as `"LMB"`.

### What you can change

- `cancel = true` stops the game from receiving the press. The game also gets no repeats of that key until it is released. The release still reaches the game.
- Cancelling a release does nothing if the game already got the press.
- A cancelled press is still counted as held by `chordHeld`.

`key` and `down` are read only.

Do not keep the event after your function returns. Reading it later raises a script error.

```angelscript
[module "Keyboard Mouse Key Example"]
[description "Blocks the F key during gameplay and prints Shift+F3."]
[category "Input"]
class KeyboardMouseKeyExample {
    [onEvent]
    void onKey(KeyInputEvent@ event) {
        if (!gameplayInputActive() || !event.down) return;
        if (event.key == Key::F) {
            event.cancel = true;
            return;
        }
        if (event.matchesChord("Shift+F3")) print("Shift+F3 pressed");
    }
}
```

## KeyInputResetEvent

Tells you that the game window lost focus, for example after Alt+Tab. Every key is treated as released at that point.

**When it fires:** once, when the game window loses focus. It does not fire on cursor release.

It has no properties and no methods. It cannot be cancelled.

After this event, `chordHeld` and `matchesChord` treat keys that were down as up until they are pressed again. Do not wait for a key-up to clear your own held-key state. This event already cleared the keyboard state. It does not clear mouse button state.

```angelscript
[module "Keyboard Mouse Reset Example"]
[description "Clears a panel's state when the window loses focus."]
[category "Input"]
class KeyboardMouseResetExample {
    bool panelOpen = false;

    [onEvent]
    void onKeyReset(KeyInputResetEvent@) {
        panelOpen = false;
    }
}
```

## MouseButtonEvent

Tells you that a mouse button went down or came up.

**When it fires:** on every press and release of `Left`, `Right`, `Middle`, `MouseButton4` or `MouseButton5`. The event passes through the same filter as the game's own clicks, so a press that Flarial or a script cancels never reaches the game. `source` is `InputType.Mouse` for every click the event carries.

### What you can read

| Property | Type | Meaning |
|---|---|---|
| `button` | `MouseButton` | The button that changed. |
| `down` | `bool` | `true` for a press, `false` for a release. |
| `source` | `InputType` | Where the click came from. Check for `InputType.Mouse` if you only want mouse clicks, as the built-in modules do. |
| `cancel` | `bool` | `true` if the event is already cancelled. |

### Methods

| Method | Returns | Meaning |
|---|---|---|
| `matchesChord(const string &in chord)` | `bool` | `true` only for a press that is not cancelled, from the mouse, when the chord contains this button and every other key in the chord is held. |

### What you can change

- `cancel = true` on a press stops the game from receiving the click. The game sees neither the press nor its release.
- A release can only be cancelled if the game never got the press. Otherwise the release goes through.

`button`, `down` and `source` are read only.

```angelscript
[module "Keyboard Mouse Click Example"]
[description "Prints Ctrl+right click and ignores the wheel while right mouse is held."]
[category "Input"]
class KeyboardMouseClickExample {
    [onEvent]
    void onMouse(MouseButtonEvent@ event) {
        if (event.source != InputType::Mouse || !event.down) return;
        if (event.matchesChord("Ctrl+RMB")) print("Ctrl+right click");
    }

    [onEvent]
    void onWheel(MouseWheelEvent@ event) {
        if (mouseButtonHeld(MouseButton::Right)) event.cancel = true;
    }
}
```

## MouseWheelEvent

Tells you that the mouse wheel moved.

**When it fires:** on each wheel report, with the change since the last report. It does not fire for the buttons.

### What you can read

| Property | Type | Meaning |
|---|---|---|
| `delta` | `int16` | How far the wheel moved since the last report. Positive and negative values are the two directions. `0` never fires. |
| `cancel` | `bool` | `true` if the event is already cancelled. |

### What you can change

- `cancel = true` stops that scroll from reaching the game.

The size of one wheel notch is not given here. Read only the sign if you need the direction.

## Keys in the game

`Key` names the keys that Flarial reports. Left and right Ctrl both report `Key.Ctrl`. Left and right Alt both report `Key.Alt`. Left Shift reports `Key.Shift`, and right Shift reports `Key.RShift`.

`Key.NumPadEnter` never arrives from the keyboard. Use `Key.Enter`.

`Key.None` and `Key.Count` are not keys. Do not compare against them for input.

## Chord strings

A chord is one or more names joined with `+`, such as `"Ctrl+Shift+K"` or `"LMB+Q"`. It is used by `matchesChord` and `chordHeld`.

- Each name is a `Key` name, ignoring case, such as `F3`, `Num1` or `Escape`. Use `Shift` for either Shift key, and `Ctrl` or `Alt` for either key of that pair.
- Mouse buttons use these names: `MB_LEFT` or `LMB`, `MB_RIGHT` or `RMB`, `MB_MIDDLE` or `MMB`, `MB_5` or `MB4`, `MB_6` or `MB5`.
- Spaces around a name are ignored. The order of names does not matter. A name that appears twice counts once.
- An empty chord never matches. A chord with an unknown name never matches. No error is reported, so check your spelling.
- `chordHeld` reads keys as the physical keyboard state. It reads mouse buttons as what the game sees. A cancelled press therefore counts as held for keys, and does not count for mouse buttons.

```angelscript
[module "Keyboard Mouse Hold Example"]
[description "Prints once when Ctrl and Shift are held together in gameplay."]
[category "Input"]
class KeyboardMouseHoldExample {
    bool wasHeld = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        const bool held = chordHeld("Ctrl+Shift");
        if (held && !wasHeld) print("Ctrl+Shift held");
        wasHeld = held;
    }
}
```

## Functions

### `chordHeld`

```angelscript
bool chordHeld(const string &in chord)
```

Returns `true` when every name in `chord` is held right now. It is meant to be polled, for example from a tick handler.

Returns `false` when `gameplayInputActive()` is `false`, when Flarial is waiting for a new keybind, when the chord is empty, or when the chord has an unknown name.

### `mouseButtonHeld`

```angelscript
bool mouseButtonHeld(MouseButton button)
```

Returns `true` while the game sees `button` as down. A press that was cancelled does not count. This function does not check gameplay state, so it still answers while a menu is open.

### `keyFromName`

```angelscript
Key keyFromName(const string &in name)
```

Returns the `Key` with that name, ignoring case. Returns `Key.None` when no key has that name.

It accepts one key name only. It does not accept chords such as `"Ctrl+A"`, mouse names such as `"LMB"`, or names with spaces.

### `requestGameplayOverlay`

```angelscript
void requestGameplayOverlay(bool active)
```

Tells Flarial that your module is showing its own screen over the game. Pass `true` to request it and `false` to release it. The request only counts while your module is running. It does nothing when no module is calling it.

The request is released when your module is disabled, when plugins reload, and when the player leaves the game.

### `gameplayOverlayActive`

```angelscript
bool gameplayOverlayActive()
```

Returns `true` in a world while any running module has an overlay request. It does not check menus. The built-in CPS counter shows its panel when `gameplayInputActive()` or `gameplayOverlayActive()` is `true`.

### `flarialMenuOpen`

```angelscript
bool flarialMenuOpen()
```

Returns `true` while the Flarial click GUI is open, or while a built-in feature has taken over menu input.

## Enums

### `Key`

Names are the exact script names. Only the values in the first column can be sent by the keyboard.

| Values | Meaning |
|---|---|
| `None` | Not a key. Returned by `keyFromName` when no name matches. |
| `A`, `B`, `C`, ... `Z` | The letter keys. |
| `Num0`, `Num1`, ... `Num9` | The number keys on the top row. |
| `F1`, `F2`, ... `F12` | The function keys. |
| `Up`, `Down`, `Left`, `Right` | The arrow keys. |
| `Enter` | The Enter key. |
| `Escape` | The Escape key. |
| `Backspace` | The Backspace key. |
| `Tab` | The Tab key. |
| `Space` | The space bar. |
| `Shift` | The left Shift key. |
| `RShift` | The right Shift key. |
| `Ctrl` | The Ctrl key. Either side. |
| `Alt` | The Alt key. Either side. |
| `CapsLock` | The Caps Lock key. |
| `Minus`, `Equal` | The `-` and `=` keys. |
| `LBracket`, `RBracket` | The `[` and `]` keys. |
| `Backslash` | The `\` key. |
| `Semicolon`, `Apostrophe` | The `;` and `'` keys. |
| `Grave` | The `` ` `` key. |
| `Comma`, `Period`, `Slash` | The `,`, `.` and `/` keys. |
| `NumPad0`, `NumPad1`, ... `NumPad9` | The number pad digits. |
| `NumPadDecimal` | The number pad decimal point. |
| `NumPadPlus`, `NumPadMinus`, `NumPadMultiply`, `NumPadDivide` | The number pad operators. |
| `NumPadEnter` | Never sent by the keyboard. Use `Enter`. |
| `Home`, `End`, `Delete` | The Home, End and Delete keys. |
| `Count` | Not a key. Never sent. |

### `MouseButton`

| Value | Meaning |
|---|---|
| `Left` | The left mouse button. |
| `Right` | The right mouse button. |
| `Middle` | The middle mouse button or wheel click. |
| `MouseButton4` | The first side button. |
| `MouseButton5` | The second side button. |

### `InputType`

These values are bit flags. A click or key carries one value.

| Value | Meaning |
|---|---|
| `None` | No input source. |
| `Key` | The keyboard. |
| `Mouse` | The mouse. This is the source of every `MouseButtonEvent`. |
| `Touch` | Touch input. |
| `Controller` | A game controller. |
| `DeviceGyro` | The gyro sensor of the device. |
| `ControllerGyro` | The gyro sensor of a game controller. |

For the controller and movement-action side of input, see [Game controls](game-controls.md). For keybind settings, see [Settings](settings.md).
