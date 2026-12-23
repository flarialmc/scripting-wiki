# Game controls

This page covers reading the keyboard, controller and mouse bindings the player set in the game, reading the video options that affect the camera, and reading or changing the movement keys of the local player. Use [keyboard and mouse](keyboard-mouse.md) for the `Key` and `MouseButton` values and for the key and mouse events.

None of the functions on this page change a game setting. The setting functions are in the [camera](camera.md) page.

## Keyboard bindings

Action names are the game's control names, such as `key.forward`, `key.jump` or `key.attack`. Names must start with `key.` and be 5 to 64 characters long. They may contain letters, digits, `.` and `_`. Any other text gives a result with `found` set to `false`.

### `keyboardActionBinding`

```angelscript
ActionBindingSnapshot keyboardActionBinding(const string &in action, int index)
```

Returns one keyboard or mouse binding of an action. `index` starts at 0. Use `count` in the result to loop over all bindings.

- If the action does not exist or the name is invalid, `found` is `false` and `count` is 0.
- If `index` is below 0 or at or above `count`, the result has `found` set to `true`, `count` set, `code` set to 0 and `keyName` set to an empty string.

### `ActionBindingSnapshot`

A copy of one binding. Changing its fields does nothing to the game.

| Property | Type | Meaning |
|---|---|---|
| `found` | `bool` | `true` when the game has the action. |
| `count` | `int` | Number of bindings the action has, from 0 to 16. Bindings after the 16th are not reported. |
| `code` | `int` | The binding code. For a keyboard key, this is the Windows virtual-key code. A mouse button has a negative code: `-99` left, `-98` right, `-97` middle, `-96` mouse button 4, `-95` mouse button 5. |
| `keyName` | `string` | The name of the `Key` value for the code, such as `"W"` or `"Space"`. Pass it to `keyFromName` to get the `Key`. Empty when the index is out of range. |

`keyName` is `"None"` when the code has no `Key` value. That happens for mouse buttons and for keys that the `Key` list does not have, such as Insert, Page Up, Page Down, Print Screen, Pause, Right Shift, Right Ctrl and Right Alt. `keyboardActionDown` still detects these keys, because it uses `code`.

### `keyboardActionDown`

```angelscript
bool keyboardActionDown(const string &in action)
```

Returns `true` when a keyboard key bound to a movement action is held down at the moment of the call. It returns `false` outside a world.

Only these seven actions work: `key.forward`, `key.back`, `key.left`, `key.right`, `key.jump`, `key.sneak` and `key.sprint`. Any other name returns `false`. Mouse buttons bound to these actions are not checked. The function reads the keyboard state directly, so it does not check whether a screen is open or whether the game has focus.

### `currentInputSceneName`

```angelscript
string currentInputSceneName()
```

Returns the name of the screen on top of the game's screen stack. With no menu open, this is `"hud_screen"`. Outside a world, the result is an empty string. The result is also an empty string when the name is longer than 128 bytes or contains a zero byte.

Screen names that the built-in modules check for include `"chat_screen"`, `"pause_screen"`, `"debug_screen"`, `"toast_screen"`, and names that contain `inventory`, `chest`, `furnace`, `crafting`, `container` or `shulker`. Test the name with `==` for an exact screen, or with `findFirst` for a group.

## Controller bindings

### `controllerActions`

```angelscript
ControllerActionsSnapshot controllerActions()
```

Reads the controller state for the attack and use actions at the moment of the call. It does not check whether a world is open, so it also works in menus. Call it from an event that runs every tick or frame, such as `ClientTickEvent` or `RenderEvent`.

### `ControllerActionsSnapshot`

| Property | Type | Meaning |
|---|---|---|
| `valid` | `bool` | `true` when a controller reading was available. When `false`, every other field is 0 or `false`. |
| `attackDown` | `bool` | `true` when `attackStrength` is at least 0.5. |
| `useDown` | `bool` | `true` when `useStrength` is at least 0.5. |
| `leftStickX` | `float` | Left stick, horizontal. -1 is full left, 1 is full right. |
| `leftStickY` | `float` | Left stick, vertical. -1 is full up, 1 is full down. |
| `attackStrength` | `float` | Strength of the attack action, from 0 to 1. |
| `useStrength` | `float` | Strength of the use action, from 0 to 1. |

No dead zone is applied to the stick values. Add your own dead zone if you need one.

The strength is the highest value among the inputs bound to the action. A button gives 0 or 1. A stick direction gives 1 when the stick is pushed past half way, and 0 otherwise. A trigger gives its pull, from 0 to 1.

### `controllerActionBinding`

```angelscript
ActionBindingSnapshot controllerActionBinding(const string &in action, int index)
```

Works like `keyboardActionBinding`, but for the controller bindings. The action name rules are the same. `keyName` is always empty, and `code` is one of the controller codes below.

| Code | Input |
|---|---|
| 1, 2, 3, 4 | A, B, X, Y |
| 5, 6, 7, 8 | D-pad up, down, left, right |
| 9, 10 | Left stick press, right stick press |
| 11, 12 | Left shoulder, right shoulder |
| 13, 14 | View, Menu |
| 16, 17, 18, 19 | Left stick down, right, left, up. A code counts as pressed when the stick is pushed past half way. |
| -99 | Right trigger (analog) |
| -100 | Left trigger (analog) |

### Example

```angelscript
[module "Game Controls Stick Example"]
[description "Prints when the left stick is pushed to the right"]
[category "Input"]
class GameControlsStickExample {
    bool pushed = false;

    [onEvent]
    void onTick(ClientTickEvent@) {
        const ControllerActionsSnapshot controller = controllerActions();
        if (!controller.valid) {
            pushed = false;
            return;
        }
        const bool right = controller.leftStickX >= 0.5f;
        if (right && !pushed) print("Left stick pushed right");
        pushed = right;
    }
}
```

## Mouse clicks

### `AcceptedMouseButtonEvent`

Tells you that a left or right mouse button press or release has reached the game. Use it to count clicks.

**When it fires:** once for each press and once for each release of the left or right button, after the [mouse button event](keyboard-mouse.md) listeners have run. Middle and side buttons do not fire it. A press that a listener cancelled never reaches the game, so it does not fire this event. A release still fires when its press reached the game, even if a listener cancelled the release. It also fires on screens other than gameplay. Call `gameplayInputActive()` to check.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `left` | `bool` | `true` for the left button. |
| `right` | `bool` | `true` for the right button. Exactly one of `left` and `right` is `true`. |
| `down` | `bool` | `true` for a press, `false` for a release. |
| `source` | `InputType` | The input that produced the click. Mouse clicks use `InputType::Mouse`. |

**What you can change:** nothing. The fields are read only, because the game has already handled the click. The event cannot be cancelled.

Keep no reference to the event after your function returns.

### Example

```angelscript
[module "Game Controls Click Example"]
[description "Prints each left click made during gameplay"]
[category "Input"]
class GameControlsClickExample {
    [onEvent]
    void onClick(AcceptedMouseButtonEvent@ event) {
        if (!event.left || !event.down || !gameplayInputActive()) return;
        print("Left click");
    }
}
```

## Video options

### `getVideoOptions`

```angelscript
VideoOptionsSnapshot getVideoOptions()
```

Returns a copy of two video settings and the current camera perspective. It works in menus too.

### `VideoOptionsSnapshot`

| Property | Type | Meaning |
|---|---|---|
| `valid` | `bool` | `false` when the game's options are not available or the perspective is not known. In that case the other fields are 0 or `false`. |
| `dynamicFov` | `bool` | The Dynamic FOV video option. |
| `perspective` | `int` | The camera perspective. `0` is first person, `1` is third person from the back and `2` is third person from the front. |

Outside a world, `perspective` is the game's own setting. In a world, it includes changes that other modules make through the perspective event. See [camera](camera.md) for that event. Inside a perspective event listener, `perspective` is the value before any listener changed it.

### Example

```angelscript
[module "Game Controls Video Example"]
[description "Prints the camera perspective when a world opens"]
[category "Utility"]
class GameControlsVideoExample {
    bool printed = false;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            printed = false;
            return;
        }
        if (printed) return;
        printed = true;
        const VideoOptionsSnapshot options = getVideoOptions();
        if (!options.valid) {
            print("Video options are not available");
            return;
        }
        if (options.perspective == 0) print("First person");
        else print("Third person");
    }
}
```

## Movement input

These functions read and change the movement keys of the local player: forward, back, left, right, jump, sneak and sprint.

### `getClientInputState`

```angelscript
ClientInputState getClientInputState()
```

Returns a copy of the local player's movement keys at this moment. Outside a world, or when there is no local player, every field is `false`.

### `ClientInputState`

| Property | Type | Meaning |
|---|---|---|
| `isForwardDown` | `bool` | Forward is held. |
| `isBackwardDown` | `bool` | Back is held. |
| `isLeftDown` | `bool` | Left is held. |
| `isRightDown` | `bool` | Right is held. |
| `isJumpDown` | `bool` | Jump is held. |
| `isSneakDown` | `bool` | Sneak is held. |
| `isSprintDown` | `bool` | Sprint is held. |
| `valid` | `bool` | `true` when the local player's movement was read. `applyClientInputState` ignores this field. |

You can create your own `ClientInputState` and change its fields. The game only uses it when you pass it to `applyClientInputState`.

### `applyClientInputState`

```angelscript
void applyClientInputState(ClientInputState &in state)
```

Sets the seven movement keys of the local player to the values in `state`. The player moves as if those keys were held. The call does nothing outside a world or when there is no local player. It does not check whether a screen is open.

Each call sets the keys once. The built-in Modern Handling module calls it from `ClientTickEvent`. Do the same if you want the keys held over several ticks.

### `setLocalSneakingInput`, `setLocalSprintingInput`, `setLocalJumpingInput`

```angelscript
bool setLocalSneakingInput(bool down)
bool setLocalSprintingInput(bool down)
bool setLocalJumpingInput(bool down)
```

Set the sneak, sprint or jump request of the local player. `down` is `true` to request the action and `false` to release it.

- Passing `false` works on any screen while a world is open, so you can release an action from a menu.
- Passing `true` works only when [gameplay input is active](keyboard-mouse.md). When it is not, nothing changes and the result is `false`.
- The result is `true` when the request was applied to the local player.
- The result is `false` outside a world, when there is no local player, or when `true` was refused.

### `clearLocalMovementInput`

```angelscript
bool clearLocalMovementInput()
```

Releases all movement keys of the local player. It releases forward, back, left, right, jump, sneak and sprint, and it stops the player's movement. It works on any screen, so it is useful for keeping the player still while a menu is open. The result is `true` when the local player was found and cleared, and `false` outside a world or when there is no local player.

### Example

```angelscript
[module "Game Controls Movement Example"]
[description "Stops the player from moving while the chat screen is open"]
[category "Input"]
class GameControlsMovementExample {
    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld() || currentInputSceneName() != "chat_screen") return;
        clearLocalMovementInput();
    }
}
```

### Binding example

This module prints the keys bound to forward movement once for each world.

```angelscript
[module "Game Controls Binding Example"]
[description "Prints the keys bound to forward movement once per world"]
[category "Input"]
class GameControlsBindingExample {
    bool printed = false;

    void onDisable() { printed = false; }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            printed = false;
            return;
        }
        if (printed) return;
        printed = true;
        const ActionBindingSnapshot first = keyboardActionBinding("key.forward", 0);
        if (!first.found) {
            print("Forward is not bound");
            return;
        }
        for (int i = 0; i < first.count; ++i) {
            const ActionBindingSnapshot binding = keyboardActionBinding("key.forward", i);
            print("Forward key: " + binding.keyName);
        }
    }
}
```
