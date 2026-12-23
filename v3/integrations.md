# Integrations

Scripts can show a Discord status, send your position to a Mumble-style voice tool, and turn on the in-world resource pack changer. This page lists the functions for each one.

Discord and Mumble each allow one session at a time. The sessions are shared by all scripts, so a second script that tries to begin one gets `0` back. The built-in **Discord RPC** and **Mumble Link** modules use these same sessions, so turn them off before you start your own.

## Discord presence

Shows a status on the player's Discord profile while Discord is running on the same computer. Flarial connects to Discord in the background. If Discord starts later, the status appears once the connection succeeds.

### `beginDiscordPresenceSession`

```angelscript
uint64 beginDiscordPresenceSession()
```

Starts a presence session and returns its token. Call it from a method of your module, for example in `onEnable`. The elapsed-time counter on Discord starts at this moment.

Returns `0` when no session starts. This happens when:

- another script or the built-in Discord RPC module already has a session,
- the call comes from a global function instead of a module method,
- Flarial is shutting down.

### `setDiscordPresence`

```angelscript
bool setDiscordPresence(uint64 token, const string &in details, const string &in state, const string &in largeImage, bool inGame)
```

Sets the text and image of the status. Send it whenever the text should change, for example from `ClientTickEvent`. Sending the same values again does nothing.

| Parameter | Meaning |
|-----------|---------|
| `token` | The token from `beginDiscordPresenceSession`. |
| `details` | First line of text. 1 to 128 bytes. Must not be empty and must not contain a zero byte. |
| `state` | Second line of text. 0 to 128 bytes. Empty, or a single character, hides the line. Must not contain a zero byte. |
| `largeImage` | The large image key. Must be one of `flarialbig`, `hivemc`, `ccmc` or `zeqamc`. Any other value is refused. |
| `inGame` | `true` adds a small Minecraft Bedrock icon with the text "Minecraft Bedrock". `false` leaves the icon out. |

Returns `true` when Flarial accepts the new status. This does not mean Discord has shown it yet. Flarial sends the status to Discord as soon as Discord is connected.

Returns `false` and keeps the previous status when:

- `token` is not the current session, or the call comes from a different module,
- `details` is empty or too long, or `state` is too long,
- `details` or `state` contains a zero byte,
- `largeImage` is not one of the four keys.

Flarial sets these fields itself and scripts cannot change them: the large text "Flarial Client", and two buttons, "Website" (`https://flarial.xyz`) and "Discord Server" (`https://flarial.xyz/discord`).

### `endDiscordPresenceSession`

```angelscript
void endDiscordPresenceSession(uint64 token)
```

Ends the session and clears the status if Discord is connected. A token that is not the current session does nothing. Flarial does not end the session when your module turns off, so call this in `onDisable`.

### Discord example

```angelscript
[module "Integrations Discord Example"]
[description "Shows a Discord status while the module is on"]
[category "Utility"]
class IntegrationsDiscordExample {
    [setting "Second line"]
    [description "Text shown under the first line of the status"]
    string secondLine = "Testing Flarial scripts";

    uint64 sessionToken = 0;

    void onEnable() {
        sessionToken = beginDiscordPresenceSession();
        if (sessionToken == 0) print("Discord presence is already in use");
    }

    void onDisable() {
        if (sessionToken != 0) endDiscordPresenceSession(sessionToken);
        sessionToken = 0;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (sessionToken == 0) return;
        setDiscordPresence(sessionToken, "Playing Bedrock", secondLine, "flarialbig", inWorld());
    }
}
```

## Mumble link

Sends your position, look direction and name to a program that listens on this computer at TCP port 5080. Mumble-style voice tools use this to place you in a voice room. Flarial only connects to that port. It does not start a listener, so a companion program must be running first.

Flarial keeps trying to connect about every 5 seconds. Each attempt waits up to 1.5 seconds. If sending stalls for 1 second, Flarial closes the connection and reconnects. While a sample is set, Flarial sends it about every 20 milliseconds.

Each sample holds these values in this order:

- position x, y and z (`Vec3`), in the same units as `Actor.position()`,
- yaw and pitch, as passed by the script,
- the player name,
- the context, a text label that the script chooses.

Numbers are 32-bit floats in little-endian order. Text is UTF-8 and has a 32-bit length before it.

### `beginMumbleLinkSession`

```angelscript
uint64 beginMumbleLinkSession()
```

Starts a session and returns its token. Call it from a method of your module, for example in `onEnable`. Returns `0` when no session starts, for the same reasons as `beginDiscordPresenceSession`.

### `updateMumbleLinkSession`

```angelscript
bool updateMumbleLinkSession(uint64 token, const Vec3 &in position, float yaw, float pitch, const string &in playerName, const string &in context)
```

Replaces the current sample. Only the latest sample is sent. Call it every tick or every render frame, and keep the call cheap.

- `yaw` and `pitch` are in degrees. The built-in module passes the player's rotation as `x` for yaw and `y` for pitch.
- `playerName` and `context` must each be 1 to 256 bytes and must not contain a zero byte.
- All numbers must be finite. `NaN` and infinite values are refused.

Returns `true` when Flarial accepts the sample. Returns `false` when the token is not the current session, the call comes from a different module, or any value is invalid. A refused call leaves the previous sample in place.

### `clearMumbleLinkSession`

```angelscript
void clearMumbleLinkSession(uint64 token)
```

Stops sending samples. The connection stays open, and the next `updateMumbleLinkSession` call starts sending again. Use this when the player is not in a world or has no name.

### `endMumbleLinkSession`

```angelscript
void endMumbleLinkSession(uint64 token)
```

Ends the session and closes the connection. A token that is not the current session does nothing. Call it in `onDisable`.

### Mumble example

```angelscript
[module "Integrations Mumble Example"]
[description "Sends your position and look direction to a local Mumble link listener"]
[category "Utility"]
class IntegrationsMumbleExample {
    [setting "Context"]
    [description "Label sent with your position, such as a voice room name"]
    string context = "main";

    uint64 sessionToken = 0;

    void onEnable() {
        sessionToken = beginMumbleLinkSession();
    }

    void onDisable() {
        if (sessionToken != 0) endMumbleLinkSession(sessionToken);
        sessionToken = 0;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (sessionToken == 0) return;
        if (!inWorld()) {
            clearMumbleLinkSession(sessionToken);
            return;
        }
        Actor player = getLocalPlayer();
        if (!player.isValid() || localPlayerName().length() == 0) {
            clearMumbleLinkSession(sessionToken);
            return;
        }
        const Vec2 rotation = player.rotation();
        updateMumbleLinkSession(sessionToken, player.position(), rotation.x, rotation.y,
            localPlayerName(), context);
    }
}
```

## Pack changer

Lets the player change resource packs while in a world. The switch is shared by all scripts. Calling `setPackChangerEnabled` changes it for everyone, so the last call wins.

### `setPackChangerEnabled`

```angelscript
void setPackChangerEnabled(bool enabled)
```

- `true` turns the in-world pack changes on. In the settings menu, the resource pack tabs can then be used during a world.
- `false` turns them off.

When the player leaves the pack settings with a change made, the game reloads its textures and actors, then rebuilds its block graphics and marks the world's chunks for rebuilding. If the reload does not finish within 3600 rendered frames, the refresh is abandoned.

The built-in **Pack Changer** module is on by default. It calls `setPackChangerEnabled(true)` when it turns on and `setPackChangerEnabled(false)` when it turns off. A script that calls `false` also turns off the built-in behaviour until that module turns on again. The function has no return value and does not report failures.

Flarial turns the switch off when the scripts unload.

### Pack changer example

```angelscript
[module "Integrations Pack Changer Example"]
[description "Lets the player change resource packs during a world"]
[category "Utility"]
class IntegrationsPackChangerExample {
    void onEnable() {
        setPackChangerEnabled(true);
    }

    void onDisable() {
        setPackChangerEnabled(false);
    }
}
```
