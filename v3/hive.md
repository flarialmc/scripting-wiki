# Hive statistics and map preferences

This page covers two things for Hive servers: looking up players' Hive statistics and leaderboards, and reading the Bed Wars, SkyWars and other map lists that the player sets in the Map Chooser.

## Statistics

A lookup is three steps. You request it, check it on each tick until it is ready, and then release it. A result is held until you release it, and only a limited number can be held at once.

```angelscript
uint64 requestHiveStatistics(const string &in game, const string &in player, bool monthly, int year, int month, int amount)
HiveStatisticsResult hiveStatisticsResult(uint64 id)
void releaseHiveStatisticsRequest(uint64 id)
```

### `requestHiveStatistics`

Starts a lookup and returns its id. Pass the id to `hiveStatisticsResult` and `releaseHiveStatisticsRequest`.

| Parameter | Meaning |
|---|---|
| `game` | Game code, lowercase, exactly one of `bed`, `sky`, `murder`, `ctf`, `sg`. See the game table below. Any other value is refused. |
| `player` | Player name, up to 64 bytes, with no control characters. Pass `""` for a leaderboard instead of a player. Do not percent-encode the name. Flarial does that. |
| `monthly` | `false` for all-time statistics, `true` for monthly statistics. |
| `year` | `0`, or a year from 2020 to 9999. Must be `0` when `monthly` is `false`. |
| `month` | `0`, or a month from 1 to 12. Must be `0` when `monthly` is `false`. |
| `amount` | Number of leaderboard rows, from 1 to 100. Always checked, even for a player lookup. Sent only for a monthly leaderboard with a year and month. Pass `1` for a player lookup. |

Date rules:

- `monthly` is `false`: `year` and `month` must both be `0`.
- `monthly` is `true` with `year` and `month` both `0`: no date is added to the request.
- `monthly` is `true` with a date: `year` and `month` must both be set, with the ranges above. Setting only one of them is refused.

Returns the id, or `0` when the request is refused. A refused request sends nothing and gives you no result. Refusals happen when:

- `game` is not one of the five codes, or `player` is too long or has a control character.
- The date or `amount` rules above are broken.
- 128 requests are already waiting to be sent.
- 256 results are already held. Release finished results to make room.
- Flarial is shutting down.

```angelscript
uint64 requestHiveStatistics(const string &in game, const string &in player, bool monthly, int year, int month, int amount)
```

### `hiveStatisticsResult`

Returns a copy of the result for an id. Call it again on later ticks until `ready` is `true`.

- An id that is still being fetched returns a result with `ready` false.
- An id that was released, cleared by a script reload, or never issued also returns a result with `ready` false. It never becomes ready. Stop polling an id once you have released it.
- The copy includes every row. Read the fields you need once it is ready, and keep those values instead of the result.

### `releaseHiveStatisticsRequest`

Frees an id. Call it after you have read a ready result, and in your module's `onDisable()`.

- A lookup that is still waiting to be sent is dropped and never sent.
- A lookup that is already being fetched finishes, and its result is thrown away.
- Releasing an id that does not exist does nothing.

### `HiveStatisticsResult`

The result of a lookup. You get it from `hiveStatisticsResult`. You can also create an empty one, which is not ready and has no rows.

| Member | Type | Meaning |
|---|---|---|
| `ready` | `bool` | `true` once the lookup has finished, whether it worked or not. Check this first. |
| `code` | `int` | Outcome. Only meaningful when `ready` is `true`. See the codes below. |
| `count()` | `uint` | Number of rows. A player lookup has 0 or 1 rows. A leaderboard has up to 100. |
| `row(index)` | `HiveStatisticsRow` | Row at `index`, counting from 0. Returns an empty row when `index` is out of range. |

Result codes:

| `code` | Meaning |
|---|---|
| `0` | Success. Rows are filled in. A leaderboard can have no rows. |
| `1` | Not found. Hive reported that there is nothing for that player or period. |
| `2` | Invalid data. Hive replied, but the reply did not match the expected format. There are no rows. |
| `3` | Request failed. This covers network errors, timeouts, rate limits, other error responses, and replies over 512 KB. |

Flarial does not retry a failed lookup. Your script decides whether to try again. The built-in Hive Statistics module tries a player up to three times on code `3`.

Rate limits: when Hive says you have made too many requests, the request that hit the limit returns code `3`. Flarial then holds back the next requests until Hive's wait time has passed. Requests do not run faster than that, so keep the number of lookups low and cache the results you need.

### `HiveStatisticsRow`

One player's statistics, or one leaderboard entry. You get it from `HiveStatisticsResult.row`.

| Member | Type | Meaning |
|---|---|---|
| `username` | `string` | The player's name from Hive. For a player lookup, the name you asked for is used if Hive does not send one. |
| `firstPlayed` | `int64` | First-played time in seconds since 1970 (Unix time). `0` if Hive did not send it. |
| `firstPlayedDate` | `string` | `firstPlayed` as `YYYY-MM-DD` in the PC's local time zone. `"-"` if `firstPlayed` is missing, `0`, or past year 3000. |
| `stat(key)` | `int` | Value for a stat key. Returns `-1` when Hive did not send that stat, or when the key is not one of the names below. |

Values are whole numbers from 0 to 2147483647. A row that has a negative or non-whole value is rejected. For a player lookup that gives code `2`. For a leaderboard the bad row is skipped, so `count()` can be lower than the number of entries Hive sent.

A row that you create yourself has `-1` for every stat and `"-"` as its date.

Stat keys for `stat(key)`:

| Key | Key | Key |
|---|---|---|
| `xp` | `murders` | `teleporters_used` |
| `played` | `murderer_eliminations` | `launchpads_used` |
| `victories` | `flags_captured` | `assists` |
| `kills` | `flags_returned` | `crates` |
| `deaths` | `beds_destroyed` | `deathmatches` |
| `prestige` | `final_kills` | `cows` |
| `index` | `ores_mined` | `coins` |
| `human_index` | `mystery_chests_destroyed` | `spells_used` |

Game codes:

| Code | Game |
|---|---|
| `bed` | Bed Wars |
| `sky` | SkyWars |
| `murder` | Murder Mystery |
| `ctf` | Capture the Flag |
| `sg` | Survival Games |

Only these five codes work for statistics. Lowercase is required.

### Statistics example

```angelscript
[module "Hive Lookup Example"]
[description "Looks up one player's Bed Wars statistics and prints them"]
[category "Server"]
class HiveLookupExample {
    [setting "Player"]
    [description "Name of the player to look up on Hive"]
    string playerName = "";

    uint64 requestId = 0;
    bool finished = false;

    void onDisable() {
        if (requestId != 0) releaseHiveStatisticsRequest(requestId);
        requestId = 0;
        finished = false;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (finished) return;
        if (requestId == 0) {
            if (playerName.length() == 0) return;
            requestId = requestHiveStatistics("bed", playerName, false, 0, 0, 1);
            if (requestId == 0) {
                finished = true;
                print("Hive lookup was refused");
            }
            return;
        }

        const HiveStatisticsResult result = hiveStatisticsResult(requestId);
        if (!result.ready) return;
        releaseHiveStatisticsRequest(requestId);
        requestId = 0;
        finished = true;

        if (result.code == 1) {
            print("No Bed Wars statistics for " + playerName);
            return;
        }
        if (result.code != 0 || result.count() == 0) {
            print("Hive lookup failed with code " + result.code);
            return;
        }
        const HiveStatisticsRow row = result.row(0);
        print(row.username + ": " + row.stat("victories") + " wins, " + row.stat("final_kills") + " final kills");
        print("First played: " + row.firstPlayedDate);
    }
}
```

## Map preferences

The Map Chooser is a setting. The player picks, for each Hive game, a list of maps they prefer and a list of maps they avoid. Your script reads those lists. It cannot change them.

Declare the setting as a member of your module class. See [setting-types.md](setting-types.md) for the setting type and [settings.md](settings.md) for the other setting tags:

```angelscript
[setting "Map Chooser"]
[description "Preferred and avoided maps per Hive game"]
HiveMapPreferences mapChooser;
```

### `HiveMapPreferences`

Reads the player's lists. The member always holds the player's current choices, so you do not need to refresh it.

| Method | Returns | Meaning |
|---|---|---|
| `preferredCount(game)` | `uint` | Number of preferred maps for `game`. `0` if the game has none or is not a supported game code. |
| `preferred(game, index)` | `string` | Preferred map at `index`, counting from 0, in the order the player set. `""` if there is no entry at that index. |
| `avoidedCount(game)` | `uint` | Number of avoided maps for `game`. |
| `avoided(game, index)` | `string` | Avoided map at `index`, same rules as `preferred`. |

- The game code is not case sensitive. `"BED-SOLOS"` and `"bed-solos"` give the same lists.
- Map names are the names the player picked from the Hive map list. Compare them as they are, or lower-case both sides yourself.
- A script cannot add, remove or reorder entries. Only the player does that.

The game codes the Map Chooser accepts are:

| Base code | Variants |
|---|---|
| `bed` | `bed-solos`, `bed-duos`, `bed-squads`, `bed-mega` |
| `sky` | `sky-solos`, `sky-duos`, `sky-squads`, `sky-mega`, `sky-royale` |
| `wars` | `wars-solos`, `wars-duos`, `wars-squads`, `wars-mega` |
| `sg` | `sg-solos`, `sg-duos` |
| `dr`, `hide`, `murder`, `ctf`, `drop`, `ground`, `build`, `bridge`, `grav` | none |

Limits the player sees when editing:

- Up to 64 preferred maps and 64 avoided maps per game.
- Up to 32 games with at least one map in either list.
- Each map name is at most 256 bytes.

### Map list on the player's side

The map names in each list come from the Hive map list in the settings screen. That list is downloaded when the player opens the Map Chooser for a game. A downloaded list is reused for one hour, and the player can press **Refresh maps** to download it again. Scripts cannot read that list directly.

### Map preferences example

```angelscript
[module "Hive Map Reader Example"]
[description "Prints the Bed Wars solo maps the player prefers and avoids"]
[category "Server"]
class HiveMapPreferencesExample {
    [setting "Map Chooser"]
    [description "Preferred and avoided maps per Hive game"]
    HiveMapPreferences mapChooser;

    void onEnable() {
        const int preferred = int(mapChooser.preferredCount("bed-solos"));
        print("Preferred Bed Wars solo maps: " + preferred);
        for (int i = 0; i < preferred; ++i) print("  " + mapChooser.preferred("bed-solos", uint(i)));

        const int avoided = int(mapChooser.avoidedCount("bed-solos"));
        print("Avoided Bed Wars solo maps: " + avoided);
        for (int i = 0; i < avoided; ++i) print("  " + mapChooser.avoided("bed-solos", uint(i)));
    }
}
```
