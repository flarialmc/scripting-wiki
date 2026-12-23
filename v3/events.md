# Events

Events are how a script reacts to the game and to Flarial. A module listens for an event by declaring a listener method. The game calls the method when the event happens, and the listener can read the event and, for some events, change what happens next. This page explains how listening works and lists every event a script can listen to. Each event's details are on the page linked in the table.

## Listening

Declare a method with the `[onEvent]` tag and exactly one parameter. The parameter type is the event:

```angelscript
[onEvent]
void onTick(ClientTickEvent@ event)
```

The parameter may be unnamed (`ClientTickEvent@`). Rules:

- A listener takes exactly one parameter. A listener with more fails to load, and the error names the declaration.
- The parameter type must be one of the events in the table below. Any other type fails to load with the message "is not a valid event which can be listened for".
- A module may have any number of listeners, and several listeners may use the same event.
- Listeners run only while their module is enabled. Add `[alwaysEnabled]` to keep a listener running while the module is off. See the modules page for the other module tags.
- Listeners run in priority order. Flarial's own high-priority listeners (for example, the keybind system) run first, then scripts, which run at normal priority. Two scripts listening to the same event at the same priority run in an order you cannot rely on.

## Cancelling and changing events

Events that have a `cancel` field are cancellable. Setting `cancel = true` asks the game not to do the thing the event is about. For most cancellable events, once one listener sets `cancel`, no later listener runs for that event. The table says what cancelling does for each event.

Some events have writable fields. The table names them. Every other field is read only, and a script that assigns one does not load.

## Event objects

- An event object exists only while your listener runs. Copy the values you need into your own variables before the listener returns.
- Keep no reference to the event. Reading a field after the listener returns raises the error "Attempted to access a proxied property outside of its lifetime, if you need these members please store them".
- Methods such as `requestSuppression()` and `requestHide()` are used during the listener call only.

## Errors

If a listener raises an error, Flarial writes it to the [script output](getting-started.md#seeing-output-and-errors) with the function, module, section, line, and column. The listener stops at that point. Other listeners for the same event still run. Changes the listener made before the error stay in effect. The game then continues.

Keep listeners cheap. Several events fire every frame or every tick. Start a listener with an early return when your module has nothing to do, for example `if (!inWorld()) return;`.

## Example

```angelscript
[module "Events Example"]
[description "Hides chat lines that contain a word"]
[category "Misc"]
class EventsExample {
    [setting "Hidden word"]
    [description "Chat lines containing this word are hidden"]
    string hiddenWord = "spam";

    [onEvent]
    void onClientMessage(ClientMessageEvent@ event) {
        if (event.fromFlarial) return;
        if (event.message.findFirst(hiddenWord) >= 0) event.cancel = true;
    }
}
```

## Event list

Each row names an event you can listen to. "Fires when" describes the trigger. "What you can change" lists the fields and methods that alter the game, and what `cancel` does. "Read only" means the event fields are for reading.

| Event | Fires when | What you can change | Page |
| --- | --- | --- | --- |
| `CameraGetFovEvent` | The game works out the field of view, for the world view and for the first-person hand. | `fov` (radians). Use `requestFovDegrees` and `clearFovRequest` for FOV changes that combine with other modules. | [camera.md](camera.md) |
| `GammaEvent` | The game reads the gamma (brightness) option. | `gamma`. | [render-event.md](render-event.md) |
| `RenderEvent` | Once per frame, while the game UI can draw. | Nothing. Use it to draw or update per frame. | [render-event.md](render-event.md) |
| `DecideIfSprint` | Each tick for the local player, asking whether sprint should be on. | `shouldSprint`. Changing it changes the sprint input. | [combat.md](combat.md) |
| `PerspectiveEvent` | Each time the game reads the camera perspective in a world. This can happen often. | `perspective`: 0 first person, 1 third person back, 2 third person front. Other values are ignored. | [camera.md](camera.md) |
| `TurnDeltaComposeEvent` | Before a look turn is applied to the local player. Runs before `TurnDeltaEvent`. | `delta` (x is pitch, y is yaw, in degrees). | [camera.md](camera.md) |
| `TurnDeltaEvent` | After `TurnDeltaComposeEvent`, before the look turn is applied. | `delta` (x is pitch, y is yaw, in degrees). | [camera.md](camera.md) |
| `CameraMovementBobEvent` | Each camera bob update. | `requestSuppression()` stops the camera bob for that update. | [camera.md](camera.md) |
| `HandMovementBobEvent` | Each first-person hand walk-bob update. | `requestSuppression()` stops the hand bob for that update. | [camera.md](camera.md) |
| `IncomingTextEvent` | A chat message arrives from the server. Messages over 4096 bytes are not sent to scripts. | `cancel` hides the message. `message`, `sender` and `type` are read only. Cancelling does not stop other listeners from running. | [chat.md](chat.md) |
| `IncomingTitleEvent` | A title packet arrives from the server. | Read only. Not cancellable. | [chat.md](chat.md) |
| `ClientMessageEvent` | A line is about to be added to the chat log, from the game or from Flarial. | `cancel` keeps the line out of the chat log. `message` and `fromFlarial` are read only. | [chat.md](chat.md) |
| `ChatSendStartedEvent` | The player sends a chat line, before it is sent. | Read only (`hasText`). | [chat.md](chat.md) |
| `ChatSendFinishedEvent` | The player's chat line has been handed to the game. | Read only (`hasText`). | [chat.md](chat.md) |
| `KeyInputEvent` | A key is pressed or released. Holding a key down does not fire it again. | `cancel` stops the game getting the press or release. A release is still passed on if the game already received the press. `key` and `down` are read only. | [keyboard-mouse.md](keyboard-mouse.md) |
| `KeyInputResetEvent` | The window loses focus and the game drops its held keys. | Read only. Not cancellable. | [keyboard-mouse.md](keyboard-mouse.md) |
| `MouseWheelEvent` | The mouse wheel moves. | `cancel` stops the wheel reaching the game. `delta` is read only. | [keyboard-mouse.md](keyboard-mouse.md) |
| `MouseButtonEvent` | A mouse button, touch or extra button changes state. | `cancel` blocks the press or release. `button`, `down` and `source` are read only. | [keyboard-mouse.md](keyboard-mouse.md) |
| `AcceptedMouseButtonEvent` | A left or right button change is accepted for the game, after cancellation has been applied. | Read only. | [game-controls.md](game-controls.md) |
| `ActorHurtEvent` | The server reports that an actor was hurt. | `cancel` skips the game's hurt handling for that report. Other fields are read only. | [combat.md](combat.md) |
| `SwingDurationEvent` | The game asks how long an actor's swing takes, in game ticks. | `duration`. A value of 0 or less keeps the game's value. `isLocalPlayer` is read only. | [combat.md](combat.md) |
| `AttackEvent` | The local player attacks, before the game's attack runs. | `requestRemoveEndCrystal()` removes an end crystal target after the attack. Other fields are read only. | [combat.md](combat.md) |
| `RenderCrosshairEvent` | Each draw of the vanilla crosshair. | `requestSuppression()` hides the vanilla crosshair for that draw. `pass` is read only. | [hud.md](hud.md) |
| `RenderOutlineSelectionEvent` | Each draw of the block selection outline. | `cancel` skips the outline for that draw. | [hud.md](hud.md) |
| `DrawHotbarSelectedImage` | The game draws the highlight behind the selected hotbar slot. | The `x`, `y`, `width`, `height` and UV properties move or resize it. `requestSuppression()` hides it. The texture is read only. | [item-rendering.md](item-rendering.md) |
| `GameDrawTextEvent` | The game draws a text string in its UI. Strings over 16384 bytes, or containing a NUL character, are not sent to scripts. | `text` replaces the drawn text. Setting a string over 16384 bytes or containing a NUL character raises an error. | [item-rendering.md](item-rendering.md) |
| `FireOverlayHeightEvent` | The game draws the fire overlay in the first-person view. | `height`. Values that are not usable numbers are ignored. `originalHeight` is read only. | [hud.md](hud.md) |
| `ShouldDisplayVanillaCoordinatesEvent` | The game asks whether to show its own player position text. | `display`: set to false to hide it. | [hud.md](hud.md) |
| `LocalItemDroppedEvent` | The local player drops an item stack. | Read only (`identifier`, `count`). | [inventory.md](inventory.md) |
| `LocalItemPickupEvent` | The local player picks up an item. | Read only (`identifier`). | [inventory.md](inventory.md) |
| `ContainerInventoryTickEvent` | Each tick while an inventory container is open. | Read only (`playerSlot`). | [inventory.md](inventory.md) |
| `ContainerScreenTickEvent` | Each tick while a container screen is open, after `ContainerInventoryTickEvent`. | Read only (`collectionName`, `hoveredIndex`, `sceneName`). | [screens.md](screens.md) |
| `ItemRenderEvent` | Before an item is drawn in the first-person hand, held by an actor, or as a dropped item. | `cancel` skips the draw. `matrix` changes where the item is drawn. `swingAngle` changes the swing, in the first-person hand only. | [item-rendering.md](item-rendering.md) |
| `ModuleHudVisibilityEvent` | Flarial asks whether a module's HUD element should be drawn. Only asked while the game HUD is visible. | `requestHide()` hides the element for that draw. `hidden` is read only. | [hud.md](hud.md) |
| `ModalFormEvent` | The server sends a form with buttons. | Read only (`token`, `title`, `buttonCount()`, `buttonLabel()`). Use `token` with `respondToModalForm`. | [screens.md](screens.md) |
| `ScreenClosingEvent` | The game is about to close a screen. | `cancel` keeps the screen open. `screenName` is read only. | [screens.md](screens.md) |
| `CraftingLayoutEvent` | The crafting screen opens, and when the inventory layout changes. | `layout` (1 standard, 2 recipe book) and `recipeBookShown` change the layout. `opening`, `requestedLayout`, `currentLayout` and `entered` are read only. | [screens.md](screens.md) |
| `SoundEnginePlayEvent` | The game is about to play a sound in a world. Names over 512 bytes, empty names, or names containing a NUL character are not sent to scripts. | Read only (`name`, `position`). | [media-sound-notifications.md](media-sound-notifications.md) |
| `ClientTickEvent` | Once per game tick, before the game processes that tick. | Read only. Not cancellable. | [world.md](world.md) |
| `GetTimeEvent` | The game asks for the time of day on the client. | `requestedTime` changes the time the client shows. This does not change game rules. `worldTime` is read only. | [world.md](world.md) |
