# Media, sound and notifications

This page covers three things a script can use: the sounds the game plays, the Windows media keys (play/pause, next and previous track), and the notification cards shown in the corner of the screen.

## Sound events

### `SoundEnginePlayEvent`

Tells you that the game is about to play a sound. It is the only way to see the sound names the game uses.

**When it fires:** each time the game asks its sound engine to play a sound while the player is in a world. It fires once per sound, so busy moments (walking, combat, mobs nearby) fire it many times per second. It does not fire in menus or outside a world.

Sounds do not reach your listener when:

- the name is empty, longer than 512 bytes, or contains a zero byte;
- the position has a value that is not a finite number.

**What you can read**

| Property | Type | Meaning |
|---|---|---|
| `name` | `string` (read-only) | The game's name for the sound. Between 1 and 512 bytes. |
| `position` | `Vec3` (read-only) | The position the game gives for the sound, in world coordinates. Always finite. |

**What you can change**

Nothing. The sound is not cancelled and cannot be changed. The event has no `cancel` property.

**Warnings**

- The event object is only valid while your listener runs. Copy `name` into your own `string` if you need it later. Do not keep the event handle.
- Keep the listener cheap. It runs for every sound the game plays.

```angelscript
[module "Sound Log Example"]
[description "Prints the name of each sound the game plays in a world"]
[category "Misc"]
class SoundLogExample {
    [onEvent]
    void onSound(SoundEnginePlayEvent@ event) {
        string name = event.name;
        if (name.length() > 0) print("Sound: " + name);
    }
}
```

## Media keys

Media functions send the Windows media keys. The key goes to whichever app Windows treats as the current media player, such as a music app. It is not limited to Minecraft, and it does not check whether the player is in a world or a menu. Check that yourself, as the built-in Audio Controller does with `gameplayInputActive()`.

A script sends media keys through a session. Start a session with `beginMediaSession()` and end it with `endMediaSession()`. Use the session token for every other media call.

### Session lifecycle

1. Call `beginMediaSession()` from a method of your module, such as `onEnable()`. It returns the token, or `0` if no session could be started.
2. Call `queueMediaAction()` to send keys, and `takeMediaActionFeedback()` to read what happened.
3. Call `endMediaSession()` in `onDisable()`.

Rules:

- A session belongs to the module object that started it. Other modules cannot use its token.
- A call to `beginMediaSession()` from the same module object ends that module's earlier session. Its token stops working.
- At most 4 sessions can exist at once across all modules. `beginMediaSession()` returns `0` when all 4 are in use.
- `beginMediaSession()` returns `0` when called outside a module method, and while the game is shutting down.
- Reloading scripts ends all sessions. Their tokens stop working.
- Ending a session discards its pending actions and unread feedback.

### `beginMediaSession`

```angelscript
uint64 beginMediaSession()
```

Starts a session for the calling module object. Returns a token that is never `0` for a valid session, or `0` when a session cannot be started (see the rules above).

### `endMediaSession`

```angelscript
void endMediaSession(uint64 token)
```

Ends the session with this token. Does nothing for `0`, an unknown token, or a token owned by another module object.

### `queueMediaAction`

```angelscript
bool queueMediaAction(MediaAction action, uint64 token)
```

Adds one media key press to the queue for this session. The press is sent in the background, so this call returns straight away.

| Parameter | Meaning |
|---|---|
| `action` | The key to press. See `MediaAction`. |
| `token` | The token from `beginMediaSession()`. |

Returns `true` when the press was queued. Returns `false` when the token is not a live session of yours, or when 16 actions are already waiting across all sessions. A `true` result does not mean the key reached Windows. Read the result in `takeMediaActionFeedback()` for that.

### `takeMediaActionFeedback`

```angelscript
MediaActionFeedback takeMediaActionFeedback(uint64 token)
```

Returns the next result for this session, and removes it from the list. Results come in the same order as the presses were queued. Each call returns one result. Call it in a loop until `valid` is `false`.

Returns a `MediaActionFeedback` with `valid` set to `false` when no result is waiting, or when the token is not a live session of yours. A session keeps up to 16 unread results. When more arrive, the oldest one is dropped.

Results appear after a short delay, not in the same call as `queueMediaAction()`. Poll once per frame (for example in a `RenderEvent` listener).

### `mediaMetadataSupported`

```angelscript
bool mediaMetadataSupported()
```

Returns `false` in release builds. Metadata about the playing track is not offered to scripts in those builds, so do not build features on it.

### `MediaAction`

| Value | Meaning |
|---|---|
| `PlayPause` | Toggles playback: plays if paused or stopped, pauses if playing. |
| `Next` | Skips to the next track. |
| `Previous` | Goes back to the previous track. |

### `MediaPlaybackState`

Describes the playback state that Windows reports for the current media app.

| Value | Meaning |
|---|---|
| `Unknown` | No current media app, or the state could not be read. |
| `Playing` | Playing. |
| `Paused` | Paused. |
| `Stopped` | Stopped. |
| `Other` | Any other state Windows reports. |

### `MediaActionFeedback`

The result of one queued press, returned by `takeMediaActionFeedback()`. It is a value type, so you can copy it freely.

| Property | Type | Meaning |
|---|---|---|
| `valid` | `bool` | `true` for a real result. `false` means there was nothing to read. |
| `sequence` | `uint64` | A number that is unique for each queued press. Use it to match a result to the press you queued. Numbers increase in queue order. |
| `action` | `MediaAction` | The key that was queued. |
| `priorState` | `MediaPlaybackState` | The playback state just before the key was sent. Only read for `PlayPause`. For `Next` and `Previous` it is always `Unknown`. |
| `delivered` | `bool` | `true` when Windows accepted the key press. `false` when it did not. |

Note: `priorState` can be `Unknown` for `PlayPause` too, when the state could not be read in time.

```angelscript
[module "Media Keys Example"]
[description "Skips the current track with a key and reports whether Windows accepted it"]
[category "Utility"]
class MediaKeysExample {
    [setting "Skip Keybind"]
    [keybind] string skipKey = "O";

    uint64 sessionToken = 0;

    void onEnable() {
        sessionToken = beginMediaSession();
        if (sessionToken == 0) print("No media session is available");
    }

    void onDisable() {
        if (sessionToken != 0) endMediaSession(sessionToken);
        sessionToken = 0;
    }

    [onEvent]
    void onKey(KeyInputEvent@ event) {
        if (sessionToken == 0 || !gameplayInputActive()) return;
        if (event.down && event.matchesChord(skipKey)) queueMediaAction(MediaAction::Next, sessionToken);
    }

    [onEvent]
    void onRender(RenderEvent@) {
        if (sessionToken == 0) return;
        for (uint i = 0; i < 16; ++i) {
            MediaActionFeedback feedback = takeMediaActionFeedback(sessionToken);
            if (!feedback.valid) break;
            if (feedback.delivered) print("Skipped to the next track");
            else print("Windows did not accept the media key");
        }
    }
}
```

## Notifications

Notifications are the cards that slide in at the edge of the screen. Each card has a title, a description, a close control, and a bar that shows the time left.

### `notify`

```angelscript
void notify(const string &in title, const string &in description)
void notify(const string &in title, const string &in description, NotificationType type, float seconds)
```

Shows a notification card. No world is needed.

| Parameter | Meaning |
|---|---|
| `title` | The card title. |
| `description` | The card text. |
| `type` | `Timed` (the default in the two-parameter form) or `Sticky`. See `NotificationType`. |
| `seconds` | How long a `Timed` card stays open, in seconds. Zero, negative, and NaN values use 5 seconds. Use a finite value. A `Sticky` card does not close by itself, so the time has no effect on it. |

The two-parameter form shows a `Timed` card for 5 seconds.

Behaviour the player sees:

- A `Timed` card closes by itself when its time runs out. The timer stops while the mouse is over the card.
- A `Sticky` card stays open until the player closes it.
- The player can close any card with its close control.
- At most 5 cards are open at once. When a new card arrives and all 5 are open, the oldest open `Timed` card closes to make room. If all 5 are `Sticky`, the new card waits.
- Up to 5 cards can wait in a queue. A card that arrives when the queue is full is dropped without a message. Likewise, if more than 5 notifications are sent in the same frame, the extra ones are dropped.

### `NotificationType`

| Value | Meaning |
|---|---|
| `Timed` | Closes after the given number of seconds, unless the mouse is over it. |
| `Sticky` | Stays open until the player closes it. |

```angelscript
[module "Notification Example"]
[description "Shows a card when the module is enabled and a sticky card when it is disabled"]
[category "Misc"]
class NotificationExample {
    void onEnable() {
        notify("Notification Example", "Enabled.");
    }

    void onDisable() {
        notify("Notification Example", "Disabled. Close this card when you are done.", NotificationType::Sticky, 0.0f);
    }
}
```
