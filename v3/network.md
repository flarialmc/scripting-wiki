# Network and server state

This page covers what a script can read about the current server connection, the ping, and the state of other modules, including the limits a server puts on a module. Use it when your module should behave differently on some servers, or show connection details.

Every function here returns a snapshot. Read it when you need the value. Fields are copies. Changing a field does not change the game.

## Connection

### `ConnectionEndpoint`

Returned by `getConnectionEndpoint()`.

| Property | Type | Meaning |
|---|---|---|
| `available` | `bool` | `true` when the current world has a usable server address. It does not show whether the connection is still open. `false` outside a world. |
| `host` | `string` | The server address. This is the address the player joined with, or the resolved address when no other one is known. The text is not trimmed or lower-cased. Empty when `available` is `false`. |
| `resolvedHost` | `string` | The address the server name resolved to. Empty when `available` is `false`. |
| `portValid` | `bool` | `true` when `port` is from 1 to 65535. |
| `port` | `int` | The server port, from 1 to 65535. `0` when `portValid` is `false`. |

An address longer than 255 bytes, or one that contains a zero byte, counts as no address. In that case every field is empty or zero and `available` is `false`.

### `getConnectionEndpoint`

```angelscript
ConnectionEndpoint getConnectionEndpoint()
```

Returns the current server address and port. It takes no parameters. Outside a world it returns the empty value, so check `available` before you use `host`.

### `hasLocalWorldSession`

```angelscript
bool hasLocalWorldSession()
```

Returns `true` when the current world runs on this device, such as a single-player world. Returns `false` in every other case, including when no world is open.

### `isInRealmSession`

```angelscript
bool isInRealmSession()
```

Returns `true` when you are in a world and the game reports that it is a Realm. Returns `false` when no world is open.

## Ping

### `NetworkPingSnapshot`

Returned by `getNetworkPingSnapshot()`.

| Property | Type | Meaning |
|---|---|---|
| `available` | `bool` | `true` when the game reports ping for the server. `false` in single-player worlds and when no server is connected. When `false`, every other field is empty or zero. |
| `currentMs` | `int` | The current ping in milliseconds, from 0 to 600000. `0` when `currentAvailable` is `false`. |
| `currentAvailable` | `bool` | `true` when `currentMs` holds a valid value. |
| `averageMs` | `int` | The average ping in milliseconds, from 0 to 600000. `0` when `averageAvailable` is `false`. |
| `averageAvailable` | `bool` | `true` when `averageMs` holds a valid value. |

`available` can be `true` while `currentAvailable` or `averageAvailable` is `false`. Check each flag before you read its value.

### `getNetworkPingSnapshot`

```angelscript
NetworkPingSnapshot getNetworkPingSnapshot()
```

Returns the ping for the server you are on. It takes no parameters. It reads the game's values at the time of the call.

## Module state

### `ModuleStateSnapshot`

Returned by `getModuleState()`.

| Property | Type | Meaning |
|---|---|---|
| `found` | `bool` | `true` when a module with that exact name exists. |
| `enabled` | `bool` | The module's on or off state. |
| `alwaysEnabled` | `bool` | `true` for a module the player cannot turn off. |
| `active` | `bool` | For a module with a keybind, `true` while the keybind has made it active. For a module without a keybind, `true` whenever it is enabled. |

`active` and `enabled` do not show a server block. A module that a server blocks can still show `enabled` as `true`. See [Server rules](#server-rules-that-affect-modules).

### `getModuleState`

```angelscript
ModuleStateSnapshot getModuleState(const string &in name)
```

- `name`: the module name as the player sees it in the module list, for example `"Tab List"`. The match is exact and case-sensitive. Built-in and script modules both match.
- Returns a snapshot. When the name is empty, longer than 128 characters, or does not match a module, `found` is `false` and every other field is `false`.

### `ModuleSettingSnapshot`

Returned by `getModuleSetting()`.

| Property | Type | Meaning |
|---|---|---|
| `found` | `bool` | `true` when the module has a setting with that key and its value is a bool, number or string. |
| `isBool` | `bool` | `true` when the setting is a yes or no value. |
| `isNumber` | `bool` | `true` when the setting is a whole number or a decimal. |
| `isString` | `bool` | `true` when the setting is text. |
| `boolValue` | `bool` | The value when `isBool` is `true`. Otherwise `false`. |
| `numberValue` | `float` | The value when `isNumber` is `true`. Whole numbers are converted to `float`. Otherwise `0`. |
| `stringValue` | `string` | The value when `isString` is `true`. Otherwise an empty string. |

Only one of `isBool`, `isNumber` and `isString` is `true` when `found` is `true`.

### `getModuleSetting`

```angelscript
ModuleSettingSnapshot getModuleSetting(const string &in module, const string &in key)
```

- `module`: the module name, matched exactly and case-sensitively, up to 128 characters.
- `key`: the setting's key. For a setting at the top of a module, the key is the property name, such as `"fovValue"`. A setting inside a settings group has the group prefix in front, for example `"hud.scale"`. See [Settings](settings.md).
- Returns the current value. A change made on the settings screen shows up at once.
- When the module or the key does not exist, or the key is empty, `found` is `false`.

### `ServerLimitSnapshot`

Returned by `getModuleServerLimit()`.

| Property | Type | Meaning |
|---|---|---|
| `found` | `bool` | `true` when the current server limits this setting. |
| `maximum` | `float` | The highest value the server allows, in the setting's own units. `0` when `found` is `false`. |

### `getModuleServerLimit`

```angelscript
ServerLimitSnapshot getModuleServerLimit(const string &in module, const string &in key)
```

- `module` and `key`: the same meaning as in `getModuleSetting`.
- Returns `found` as `true` only while you are in a world on a server that sets a limit for that setting.
- Flarial does not change the setting for you. If the setting is above `maximum` while the module is running, the player sees a "Module Limited" notice. Your module must apply the limit itself. Read `maximum`, then use the smaller of your value and the limit.

## Server rules that affect modules

Flarial blocks or limits some modules on some servers. The rules are built in. Scripts cannot add to them.

A server matches a rule when one of these is true. The check uses the address you joined and the address it resolved to, in lower case, with any scheme, port and path removed:

- The address is one of the listed domains, or a subdomain of one.
- The address contains one of the listed words.
- The address is one of the listed IP addresses.
- The name of the world is one of the listed level names.

A blocked module does not run while you are on a matching server. The player sees a "Module Blocked" notice. The block applies to any module with that name, script modules included. It ends when you leave the server.

| Module | Effect | Servers |
|---|---|---|
| `Fullbright` | Blocked | `play.inpvp.net`, or an address containing `mineville` or `megasmp` |
| `Crystal Optimizer` | Blocked | Same as `Fullbright` |
| `FreeLook` | Blocked | Domains `hivebedrock.network`, `hivebedrock.cloud`, `play.galaxite.net`, `galaxite.net`, `venity.net`, `venitymc.com`, `play.inpvp.net`, and IP `51.79.82.89`; an address containing `galaxite`, `venity`, `mineville` or `megasmp`; or the world name `Hive Games` |
| `Gyro` | Blocked | Domains `play.cubecraft.net`, `mco.cubecraft.net`, `play.cubecraftgames.net` and `cubecraft.net`; IP addresses `217.145.237.225`, `217.145.237.227`, `217.145.237.229`, `217.145.237.231`, `217.145.237.233` and `217.145.237.239` |
| `No Hurt Cam` | Blocked | `hivebedrock.network`, `hivebedrock.cloud`, or the world name `Hive Games` |
| `Faster Inventory` | Blocked | Same as `No Hurt Cam` |
| `Particle Multiplier` | Blocked | Same as `No Hurt Cam` |
| `Skin Stealer` | Blocked | Same as `No Hurt Cam` |
| `FOV Changer`, setting `fovValue` | Limited to `150` | An address containing `world` |

Gyro's Flick Stick feature is also turned off on Galaxite. This blocks one feature, not the module, and no function reports it.

Server checks run on every game tick while you are in a world. The first tick after a join can still show the answer from before the join.

## Examples

This module prints a line when the player joins a different server or a single-player world.

```angelscript
[module "Network Status Example"]
[description "Prints the server or world the player is in when it changes"]
[category "Utility"]
class NetworkStatusExample {
    [setting "Show messages"]
    [description "Whether to print a message when the server changes"]
    bool showMessages = true;

    string mLastState;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            mLastState = "";
            return;
        }

        string state;
        if (hasLocalWorldSession()) {
            state = "Single-player world";
        } else if (isInRealmSession()) {
            state = "Realm";
        } else {
            const ConnectionEndpoint endpoint = getConnectionEndpoint();
            state = endpoint.available ? endpoint.host + ":" + int64(endpoint.port) : "Unknown server";
        }

        if (state == mLastState) return;
        mLastState = state;
        if (!showMessages) return;

        const NetworkPingSnapshot ping = getNetworkPingSnapshot();
        string text = "Connected to " + state;
        if (ping.currentAvailable) text += ", ping " + int64(ping.currentMs) + " ms";
        print(text);
    }
}
```

This module watches another module and a server limit, and prints when either changes.

```angelscript
[module "Module State Example"]
[description "Prints the state of Swing Animations and the FOV limit on this server"]
[category "Utility"]
class ModuleStateExample {
    [setting "Show messages"]
    [description "Whether to print when the watched values change"]
    bool showMessages = true;

    bool mLastEnabled = false;
    bool mLastLimited = false;
    float mLastMaximum = 0.0f;

    [onEvent]
    void onTick(ClientTickEvent@) {
        const ModuleStateSnapshot swing = getModuleState("Swing Animations");
        const ServerLimitSnapshot limit = getModuleServerLimit("FOV Changer", "fovValue");

        if (!showMessages) return;

        if (swing.found && swing.enabled != mLastEnabled) {
            mLastEnabled = swing.enabled;
            print("Swing Animations is " + (swing.enabled ? "on" : "off"));
        }

        if (limit.found != mLastLimited || limit.maximum != mLastMaximum) {
            mLastLimited = limit.found;
            mLastMaximum = limit.maximum;
            if (limit.found) print("FOV Changer is limited to " + limit.maximum + " on this server");
        }
    }
}
```

## Related pages

- [Modules](modules.md): module names, enabling, keybinds and when listeners run.
- [Settings](settings.md): setting keys and groups.
- [World](world.md): `inWorld` and `ClientTickEvent`.
