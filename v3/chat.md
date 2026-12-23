# Chat

This page covers chat in scripts: reading and changing incoming messages and titles, reacting to chat you send, sending chat, showing a line only you can see, working with the HUD chat lines, the clipboard, and the chat log file.

Events and names on this page are global to plugin scripts. Read [events](events.md) first for how listeners work and how to cancel an event.

## Events

### `IncomingTextEvent`

Tells you that a chat or system message arrived from the server. The game shows the line after your listeners run.

**When it fires:** once for each incoming text message, before the game shows it. It does not fire for a message over 4096 bytes, a sender name over 256 bytes, or a message that contains a zero byte. Those messages are shown normally and no script sees them.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `message` | `string` | The text of the message. For a message that the game builds from a translation key, this is the key, and the parameters are not included. |
| `sender` | `string` | The player name for a message that has an author. Empty for other messages. |
| `type` | `int` | The number the game uses for the kind of message. Flarial does not list the values. |

**What you can change**

- `cancel`: set to `true` to stop the game showing the line. The line is then not in the HUD chat either.
- `message`, `sender` and `type` are read only. Only `cancel` can be changed. To show different text, cancel the line and call `displayLocalChatMessage` with the new text.

**Useful warnings**

- Keep the handler short. It runs for every chat line.
- Do not keep the event object after the handler returns.

**Example**

```angelscript
[module "Chat Filter Example"]
[description "Hides incoming chat lines that contain a word, and shows a local notice instead."]
[category "Utility"]
class ChatFilterExample {
    [setting "Hidden word"]
    [description "Incoming chat lines containing this text are hidden."]
    string hiddenWord = "spoiler";

    [onEvent]
    void onIncomingText(IncomingTextEvent@ event) {
        if (hiddenWord.length() == 0 || event.message.findFirst(hiddenWord) < 0) return;
        event.cancel = true;
        displayLocalChatMessage("A chat line was hidden.");
    }
}
```

### `IncomingTitleEvent`

Tells you that the server showed a title on screen, the large text in the middle of the screen.

**When it fires:** once for each title the server sends, before the game shows it. It does not fire for a title over 4096 bytes.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `text` | `string` | The title text. Colour codes such as `§c` are included. |
| `type` | `int` | The number the game uses for the kind of title. Flarial does not list the values. |

**What you can change**

Nothing. `text` and `type` are read only. There is no `cancel`, so a title cannot be hidden.

**Example**

```angelscript
[module "Chat Title Example"]
[description "Prints server titles that contain a word."]
[category "Utility"]
class ChatTitleExample {
    [setting "Word"]
    [description "Titles containing this text are printed."]
    string word = "won";

    [onEvent]
    void onIncomingTitle(IncomingTitleEvent@ event) {
        if (event.text.findFirst(word) >= 0) print("Title: " + event.text);
    }
}
```

### `ClientMessageEvent`

Tells you that a line is about to be added to the chat. This covers lines from the game, lines from `displayLocalChatMessage`, and lines moved by `restackChatRow`.

**When it fires:** each time the game adds a chat line. It also fires for the line that `restackChatRow` moves, and that line keeps the text your script passed to `restackChatRow`. A line that a listener adds while this event is running does not fire it again.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `message` | `string` | The line text, up to 4096 bytes. A longer line is cut at a whole UTF-8 character. Text after a zero byte is removed. |
| `fromFlarial` | `bool` | `true` for lines from `displayLocalChatMessage` and from Flarial itself. `false` for lines from the game and from `restackChatRow`. |

**What you can change**

- `cancel`: set to `true` to stop the line being added. The line is not shown and not kept in the HUD chat. For a line from `restackChatRow`, the row is not moved.

**Useful warnings**

- `displayLocalChatMessage` still returns `true` when a listener cancels its line.
- A cancelled line from `restackChatRow` makes that function return `false`.

**Example**

```angelscript
[module "Chat Line Hider Example"]
[description "Hides game chat lines that contain a word. Lines from Flarial are never hidden."]
[category "Utility"]
class ChatLineHiderExample {
    [setting "Hidden word"]
    [description "Game chat lines containing this text are not added."]
    string hiddenWord = "lag";

    [onEvent]
    void onClientMessage(ClientMessageEvent@ event) {
        if (event.fromFlarial || hiddenWord.length() == 0) return;
        if (event.message.findFirst(hiddenWord) >= 0) event.cancel = true;
    }
}
```

### `ChatSendStartedEvent`

Tells you that you pressed Enter in the chat screen to send a message, before the game sends it.

**When it fires:** each time the chat screen sends, including when the input box is empty. It does not fire for `sendChatMessage`.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `hasText` | `bool` | `true` if the chat input had text when you pressed Enter. |

**What you can change**

Nothing. The event cannot stop the send.

### `ChatSendFinishedEvent`

Tells you that the chat screen finished handling a send.

**When it fires:** after the game has handled the send, once for each send from the chat screen. It does not fire for `sendChatMessage`.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `hasText` | `bool` | `true` if the chat input had text when you pressed Enter. The value is taken before the send, so it matches `ChatSendStartedEvent`. |

**What you can change**

Nothing.

**Example**

This module sends a greeting when a key is pressed, and prints a line when you send a chat message from the chat screen.

```angelscript
[module "Chat Send Example"]
[description "Prints when you send a chat message, and sends a greeting from a key."]
[category "Utility"]
class ChatSendExample {
    [section "General"]
    [setting "Greeting key"]
    [description "Key that sends the greeting. Empty disables it."]
    [keybind] string greetKey = "G";

    [setting "Greeting"]
    [description "Text sent when the greeting key is pressed."]
    string greeting = "hello";

    bool sentText = false;

    [onEvent]
    void onSendStarted(ChatSendStartedEvent@ event) {
        sentText = event.hasText;
    }

    [onEvent]
    void onSendFinished(ChatSendFinishedEvent@ event) {
        if (sentText) print("A chat message was sent.");
        sentText = false;
    }

    [onEvent]
    void onKey(KeyInputEvent@ event) {
        if (!gameplayInputActive() || !event.down || !event.matchesChord(greetKey)) return;
        if (!sendChatMessage(greeting)) print("The greeting was not sent.");
    }
}
```

## Functions

### `localPlayerName`

```angelscript
string localPlayerName()
```

Returns the name of the local player. Returns an empty string when no world is open, the player has no name, or the name is longer than 256 bytes or contains a zero byte.

### `sendChatMessage`

```angelscript
bool sendChatMessage(const string &in message)
```

Sends `message` as chat from the local player, as if you had typed it and pressed Enter.

- `message`: 1 to 2048 bytes. It cannot contain a zero byte, a carriage return or a line feed.
- Returns `true` when the message was handed to the game's sender. It does not mean the server accepted it.
- Returns `false` when no world is open, the text is not valid, or the local player has no name.

This function does not fire `ChatSendStartedEvent` or `ChatSendFinishedEvent`.

### `displayLocalChatMessage`

```angelscript
bool displayLocalChatMessage(const string &in message)
```

Adds a line to the chat that only you see. Nothing is sent to the server.

- `message`: 1 to 2048 bytes, with no zero byte, carriage return or line feed.
- Returns `true` when the line was sent to the chat. It stays `true` when a `ClientMessageEvent` listener cancels the line.
- Returns `false` when no world is open, the text is not valid, or there is no local player.

### `chatRowExists`

```angelscript
bool chatRowExists(const string &in message)
```

Returns `true` when a line in the HUD chat has the raw text `message`. Use the `message` value from `IncomingTextEvent` or `ClientMessageEvent`, not the text on screen.

- Returns `false` when `message` is empty or longer than 4096 bytes, no world is open, or no line matches.

### `chatRowFullText`

```angelscript
string chatRowFullText(const string &in message)
```

Returns the text on screen for the most recent HUD chat line whose raw text is `message`. Returns an empty string when no line matches, the input is empty or longer than 4096 bytes, or no world is open.

### `restackChatRow`

```angelscript
bool restackChatRow(const string &in message, const string &in formattedText)
```

Finds the most recent HUD chat line whose raw text is `message`, moves it to the bottom of the HUD chat, and replaces its text on screen with `formattedText`. The line's display timer is reset to 10.0. The change appears on the next HUD refresh.

- `message`: 1 to 4096 bytes. It is the raw text of the line.
- `formattedText`: up to 8192 bytes.
- Returns `true` when the line was moved.
- Returns `false` when the input is not valid, no line matches, or a `ClientMessageEvent` listener cancels the move.

The `ClientMessageEvent` for the move has the same `message` value, and `fromFlarial` is `false`.

### `clearChatRows`

```angelscript
bool clearChatRows()
```

Removes every line from the HUD chat history. Returns `true` when the lines were removed. Returns `false` when no world is open. This function does not fire `ClientMessageEvent`.

### `copyTextToClipboard`

```angelscript
bool copyTextToClipboard(const string &in text)
```

Copies `text` to the Windows clipboard. The old clipboard contents are replaced.

- `text`: 1 to 16384 bytes, with no zero byte. It must be valid UTF-8.
- Works only while the game window is the active window. In any other case it returns `false` and the clipboard does not change.
- Returns `true` when the text was copied.

### `appendMessageLogLine`

```angelscript
bool appendMessageLogLine(const string &in line, bool cleanVersion)
```

Adds `line` and a line break to the end of today's chat log file. Each call opens and closes the file, so call it for real chat lines only.

- `line`: up to 8192 bytes, with no zero byte.
- `cleanVersion`: `false` writes to the raw file, for example `Dec-23-2026.txt`. `true` writes to the clean file, for example `Dec-23-2026_clean.txt`. The month is a three-letter abbreviation and the date is the local date.
- The files are in a `MessageLogger` folder inside Flarial's data folder. A script cannot choose the folder or the file name.
- Returns `false` when `line` is not valid, Flarial's file storage is not ready, or the file cannot be opened or written.

**Example**

```angelscript
[module "Chat Log Example"]
[description "Writes every incoming chat line to today's chat log."]
[category "Utility"]
class ChatLogExample {
    [onEvent]
    void onIncomingText(IncomingTextEvent@ event) {
        appendMessageLogLine(event.message, false);
    }
}
```

**Example: copy a chat line**

This module copies the last incoming chat line, as it appears on screen, when you press a key.

```angelscript
[module "Chat Copy Example"]
[description "Copies the last chat line you received to the clipboard when a key is pressed."]
[category "Utility"]
class ChatCopyExample {
    [section "General"]
    [setting "Copy key"]
    [description "Key that copies the last chat line. Empty disables it."]
    [keybind] string copyKey = "H";

    string lastRaw;

    [onEvent]
    void onIncomingText(IncomingTextEvent@ event) {
        lastRaw = event.message;
    }

    [onEvent]
    void onKey(KeyInputEvent@ event) {
        if (!gameplayInputActive() || !event.down || !event.matchesChord(copyKey)) return;
        const string text = chatRowFullText(lastRaw);
        if (text.length() == 0) return;
        if (copyTextToClipboard(text)) print("Chat line copied.");
    }
}
```

## Limits at a glance

| Input | Limit |
| --- | --- |
| Incoming message text (`IncomingTextEvent`) | Over 4096 bytes is not delivered to scripts |
| Incoming sender name | Over 256 bytes is not delivered to scripts |
| Incoming title text (`IncomingTitleEvent`) | Over 4096 bytes is not delivered to scripts |
| `ClientMessageEvent.message` | Cut at 4096 bytes |
| `sendChatMessage`, `displayLocalChatMessage` | 1 to 2048 bytes, no zero byte, carriage return or line feed |
| `chatRowExists`, `chatRowFullText`, `restackChatRow` (message) | 1 to 4096 bytes |
| `restackChatRow` (formatted text) | Up to 8192 bytes |
| `copyTextToClipboard` | 1 to 16384 bytes, valid UTF-8, no zero byte |
| `appendMessageLogLine` | Up to 8192 bytes, no zero byte |
