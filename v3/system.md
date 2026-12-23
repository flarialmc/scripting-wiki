# System information, time and random numbers

This page lists the functions that read the PC, the game and the Flarial client, and the functions for the clock, memory and random numbers. Each function is a global function, so no import is needed.

Call these on a timer rather than every frame. The built-in debug menu reads memory and uptime once a second.

## Time

### `monotonicSeconds`

```angelscript
double monotonicSeconds()
```

Returns the seconds elapsed since the first call to this function made by any script. The first call returns about `0.0`. The value never goes backwards and is not affected by changes to the PC clock. Use it to time animations and intervals.

### `localDateTime`

```angelscript
LocalDateTime localDateTime()
```

Returns the PC's local date and time at the moment of the call. The value does not update afterwards. Call it again to get a new time.

### `LocalDateTime`

A value type returned by `localDateTime`. Its fields are plain values. Changing them changes only your copy, not the PC clock.

| Field | Type | Meaning |
|---|---|---|
| `year` | `uint` | Four-digit year, for example 2026 |
| `month` | `uint` | Month, 1 to 12 |
| `day` | `uint` | Day of the month, 1 to 31 |
| `hour` | `uint` | Hour, 0 to 23 |
| `minute` | `uint` | Minute, 0 to 59 |
| `second` | `uint` | Second, 0 to 59 |

### `unitRandom`

```angelscript
double unitRandom()
```

Returns a random number from `0.0` up to, but not including, `1.0`. The sequence is seeded from the operating system, so it differs between runs. It is not suitable for anything that needs security.

## Memory

### `PhysicalMemoryInfo`

A value type returned by `physicalMemoryInfo`. It is a snapshot taken at the time of the call.

| Field | Type | Meaning |
|---|---|---|
| `available` | `bool` | `true` when the PC reported its memory. `false` when the query failed. |
| `totalBytes` | `uint64` | Total physical memory, in bytes. `0` when `available` is `false`. |
| `availableBytes` | `uint64` | Physical memory the PC reports as free now, in bytes. `0` when `available` is `false`. |

Its fields are plain values. Changing them does not change the PC.

### `physicalMemoryInfo`

```angelscript
PhysicalMemoryInfo physicalMemoryInfo()
```

Returns the PC's physical memory figures. Check `available` before you use the other fields.

### `physicalMemoryUsagePercent`

```angelscript
int physicalMemoryUsagePercent()
```

Returns the share of physical memory in use, from `0` to `100`. The value is rounded down. Returns `-1` when the PC does not report its memory.

## Processor and graphics

### `cpuName`

```angelscript
string cpuName()
```

Returns the processor's name as the processor reports it, with leading and trailing spaces removed. Returns an empty string when the name cannot be read.

### `physicalCoreCount`

```angelscript
uint physicalCoreCount()
```

Returns the number of physical processor cores. Returns `0` when the count cannot be read.

### `logicalProcessorCount`

```angelscript
uint logicalProcessorCount()
```

Returns the number of logical processors (threads) the operating system can use, across all processor groups.

### `gpuName`

```angelscript
string gpuName()
```

Returns the name of the graphics adapter that the game draws with. Returns an empty string until Flarial can draw its interface, and when the name cannot be read.

### `rendererName`

```angelscript
string rendererName()
```

Returns the graphics API the game draws with. The possible values are `"Direct3D 11"` and `"Direct3D 12"`. Returns an empty string until Flarial can draw its interface, and for any other API.

## Uptime

### `systemUptimeSeconds`

```angelscript
double systemUptimeSeconds()
```

Returns the seconds since the PC started.

### `gameUptimeSeconds`

```angelscript
double gameUptimeSeconds()
```

Returns the seconds since the game process started. Returns `-1.0` when the start time cannot be read. Returns `0.0` when the PC clock is behind the start time.

## Versions

### `clientVersion`

```angelscript
string clientVersion()
```

Returns the version of the running Flarial client, for example `"0.10"`.

### `gameVersion`

```angelscript
string gameVersion()
```

Returns the version of the installed Minecraft package in the form `a.b.c.d`, with four numbers separated by dots. Returns an empty string when the package version cannot be read.

## Flarial users

These functions use the list of players in your current world and the Flarial status the service reports for them. They send no requests of their own. Outside a world the roster is empty, so the player checks return `false`.

Names are compared without regard to letter case and ignore spaces at the start and end. Empty names and names longer than 96 characters never match.

The roster excludes your own name and your nickname, so these functions never report you.

Results lag behind the world by a few seconds. A player who joins or leaves can take a few seconds to appear or disappear. A change in a player's Flarial status can take up to about 90 seconds to show.

### `onlineUserCount`

```angelscript
int onlineUserCount()
```

Returns the number of Flarial clients the service counts as online. In a world, the value refreshes about every 45 seconds. In menus, it refreshes about once a minute. A value older than about 100 seconds is treated as unknown.

Returns `-1` when the count is unknown. Each game process counts separately, so one account running Flarial in two game processes counts twice.

### `isFlarialUser`

```angelscript
bool isFlarialUser(const string &in name)
```

Returns `true` when `name` is a player in your current world who uses Flarial. Returns `false` for everyone else, including when you are not in a world or the service has not answered.

| Parameter | Meaning |
|---|---|
| `name` | The player's name, as shown in the game. |

### `hasFlarialRole`

```angelscript
bool hasFlarialRole(const string &in name, const string &in role)
```

Returns `true` when `name` is a player in your current world and the service lists that player with `role`. Returns `false` otherwise. Role names are matched without regard to letter case.

| Parameter | Meaning |
|---|---|
| `name` | The player's name, as shown in the game. |
| `role` | The role name the service uses. |

A role is a label from the service. It does not prove who a player is, and it grants no permissions in the game or in Flarial. Do not use it for access control.

## Example

This module prints the PC's processor, graphics and memory details every ten seconds while you are in a world.

```angelscript
[module "System Info Example"]
[description "Prints processor, graphics and memory details every ten seconds in a world"]
[category "Misc"]
class SystemInfoExample {
    double nextReport = 0.0;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) return;
        const double now = monotonicSeconds();
        if (now < nextReport) return;
        nextReport = now + 10.0;

        const PhysicalMemoryInfo memory = physicalMemoryInfo();
        print("CPU: " + cpuName() + " (" + formatUInt(physicalCoreCount()) + " cores)");
        print("GPU: " + gpuName() + " using " + rendererName());
        if (memory.available) {
            print("Memory in use: " + formatInt(physicalMemoryUsagePercent()) + "%");
        }
    }
}
```
