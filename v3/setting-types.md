# Setting types

This page covers the setting types that hold more than one value: palettes, named color lists, hotkey groups, Hive map lists, crosshair profiles, record lists, buttons, status text and dynamic dropdowns. Declare them as module properties with `[setting]`, the same way as a `bool` or `string`. The player edits them on the module's settings page. Your script reads them and, for some types, changes them. For the tags that apply to every setting (`[setting]`, `[description]`, `[section]`, `[transient]` and so on), see [settings.md](settings.md).

## Shared rules

- Every accepted change saves the module's settings file at once. The types that save are listed in the table below. `[transient]` stops a type from being saved.
- A method that changes a value returns `bool`. `false` means the change was refused and nothing changed.
- Methods that read by index return an empty value when the index is out of range. Examples: `""` for text, `0` for a count, and `Vec4(1, 1, 1, 1)` for a color.
- A copy of a value stays linked to the same data. Assigning one value to another copies the contents and keeps the target's own data.

| Type | Saved in the module's settings file | Edited by |
|---|---|---|
| `ColorPalette` | yes | player (settings page) and script |
| `NamedColors` | yes | player and script |
| `HotkeyGroups` | yes | player and script |
| `HiveMapPreferences` | yes | player only (script reads) |
| `CrosshairProfiles` | no, the crosshair editor saves it | player only (script reads) |
| `RecordList` | yes, unless `[transient]` | player and script |
| `Button` | no | player presses, script sets its text and state |
| `StatusText` | no | script |
| `DynamicChoice` | yes, as a plain text value | player and script |

## Colors

### `ColorPalette`

An ordered list of 2 to 8 colors that the player edits. Each color has an RGBA value with every channel from 0 to 1, and an `rgb` flag. The flag asks the script to show that color as a moving rainbow. The editor shows the flag as an **RGB** toggle on each color. The list only stores the flag. Your script decides how to draw the rainbow, and reads the flag with `rgb(index)`.

A new palette has two colors: white `Vec4(1, 1, 1, 1)` and blue `Vec4(0, 168.0f / 255.0f, 1, 1)`.

```angelscript
[module "Color Palette Example"]
[description "Reads a color palette"]
[category "Visual"]
class ColorPaletteExample {
    [setting "Palette"]
    [description "Colors the module uses"]
    ColorPalette palette;

    void onEnable() {
        if (palette.count() > 2) print("The palette has more than two colors");
        if (palette.rgb(0)) print("The first color is a rainbow");
    }
}
```

#### `count`
```angelscript
uint count()
```
Number of colors, from 2 to 8.

#### `color`
```angelscript
Vec4 color(uint index)
```
The RGBA value of a color. Out of range returns `Vec4(1, 1, 1, 1)`.

#### `rgb`
```angelscript
bool rgb(uint index)
```
The rainbow flag of a color. Out of range returns `false`.

#### `addColor`
```angelscript
bool addColor(Vec4 color, bool rgb)
```
Adds a color at the end. Both arguments are required: the script has no default for `rgb`. Returns `false` when a channel is outside 0 to 1 or the palette already has 8 colors.

#### `removeColor`
```angelscript
bool removeColor(uint index)
```
Removes a color. Returns `false` when the palette has 2 colors or the index is out of range.

#### `moveColor`
```angelscript
bool moveColor(uint from, uint to)
```
Moves a color to a new index. Returns `false` when either index is out of range.

#### `setColor`
```angelscript
bool setColor(uint index, Vec4 color)
```
Replaces a color. Returns `false` when the index is out of range or a channel is outside 0 to 1.

#### `setRgb`
```angelscript
bool setRgb(uint index, bool enabled)
```
Sets the rainbow flag of a color. Returns `false` when the index is out of range.

#### Gradient knobs

A palette can drive a gradient from seven other settings. Each knob is a property of the module with its own `[setting]` and a `[gradient]` tag. The tag takes two arguments: the name of the palette property, and a role.

```angelscript
[gradient "<palette property>" "<role>"]
```

| Role | Property type | Meaning in the built-in modules |
|---|---|---|
| `mode` | `bool` | Turns the gradient on |
| `speed` | `float` | Animation speed |
| `frequency` | `float` | Number of palette cycles along the gradient |
| `resolution` | `int` | Steps between two colors |
| `perLine` | `bool` | Restarts the gradient on each line segment |
| `screenSpace` | `bool` | Uses screen coordinates instead of world coordinates |
| `rightToLeft` | `bool` | Reverses the animation direction |

Rules:

- A palette has all seven knobs or none. Binding some of them fails settings load with `Palette '<name>' in module '<module>' needs all 7 gradient knobs`.
- The knob's type must match its role. A wrong type, a palette name that is not a palette, or an unknown role fails settings load.
- When the knobs are bound, the settings page shows them as one gradient card with the palette. Your script still reads each knob property and applies it.

```angelscript
[module "Gradient Palette Example"]
[description "Animates an outline with an editable palette"]
[category "Visual"]
class GradientPaletteExample {
    [setting "Gradient Mode"] [gradient "palette" "mode"]
    bool gradientMode = false;

    [setting "Gradient Palette"]
    [description "Colors cycled through in gradient mode."]
    ColorPalette palette;

    [setting "Gradient Speed"] [min 0.0f] [max 5.0f] [step 0.1f] [gradient "palette" "speed"]
    float gradientSpeed = 1.0f;

    [setting "Gradient Frequency"] [min 0.5f] [max 5.0f] [step 0.1f] [gradient "palette" "frequency"]
    float gradientFrequency = 1.0f;

    [setting "Gradient Resolution"] [min 1] [max 8] [step 1] [gradient "palette" "resolution"]
    int gradientResolution = 1;

    [setting "Gradient Per Line"] [gradient "palette" "perLine"]
    bool gradientPerLine = false;

    [setting "Gradient Screen Space"] [gradient "palette" "screenSpace"]
    bool gradientScreenSpace = false;

    [setting "Gradient Right to Left"] [gradient "palette" "rightToLeft"]
    bool gradientRightToLeft = false;

    void onEnable() {
        if (gradientMode) print("Gradient is on");
        if (palette.count() == 2) print("The palette has its default colors");
    }
}
```

### `NamedColors`

An ordered list of entries. Each entry has a name, an RGBA color and an `rgb` flag, with the same meaning as on `ColorPalette`. The list holds up to 512 entries.

- A name is up to 30 characters. Characters are counted as Unicode characters, not bytes. Control characters are not allowed.
- An empty name is allowed. Duplicate names are allowed too.
- The list does not look names up. Matching is up to your script. The built-in Tab List module compares names without regard to case and uses the first match.

```angelscript
[module "Named Colors Example"]
[description "Finds a highlight color for a player name"]
[category "Misc"]
class NamedColorsExample {
    [setting "Highlights"]
    [description "Player names and their colors"]
    NamedColors highlights;

    void onEnable() {
        if (highlights.count() == 0) highlights.add("Steve", Vec4(1.0f, 0.8f, 0.0f, 1.0f), false);
    }

    Vec4 highlightFor(const string &in name) {
        for (uint i = 0; i < highlights.count(); i++) {
            if (highlights.name(i) == name) return highlights.color(i);
        }
        return Vec4(1.0f, 1.0f, 1.0f, 1.0f);
    }
}
```

#### `count`
```angelscript
uint count()
```
Number of entries.

#### `name`
```angelscript
string name(uint index)
```
The name of an entry. Out of range returns `""`.

#### `color`
```angelscript
Vec4 color(uint index)
```
The color of an entry. Out of range returns `Vec4(1, 1, 1, 1)`.

#### `rgb`
```angelscript
bool rgb(uint index)
```
The rainbow flag of an entry. Out of range returns `false`.

#### `add`
```angelscript
bool add(const string &in name, Vec4 color, bool rgb)
```
Adds an entry at the end. All three arguments are required. Returns `false` for a name that is too long or has control characters, a channel outside 0 to 1, or a full list.

#### `remove`
```angelscript
bool remove(uint index)
```
Removes an entry. Returns `false` when the index is out of range.

#### `move`
```angelscript
bool move(uint from, uint to)
```
Moves an entry to a new index. Returns `false` when either index is out of range.

#### `setName`
```angelscript
bool setName(uint index, const string &in name)
```
Renames an entry. Applies the same name rules as `add`. Returns `false` when the name is refused or the index is out of range.

#### `setColor`
```angelscript
bool setColor(uint index, Vec4 color)
```
Replaces the color of an entry. Returns `false` when a channel is outside 0 to 1 or the index is out of range.

#### `setRgb`
```angelscript
bool setRgb(uint index, bool enabled)
```
Sets the rainbow flag of an entry. Returns `false` when the index is out of range.

## Keys and chat

### `HotkeyGroups`

A list of hotkey groups that the player edits. Each group has:

- a key, written as a chord such as `Ctrl+P`. Write it the way a keybind row shows it. The chord rules are in [keyboard-mouse.md](keyboard-mouse.md). The key is up to 96 bytes and cannot contain NUL.
- one or more lines of text, up to 512 bytes each. A group holds up to 16 lines.

The list holds up to 8 groups. A new list has one group with an empty key and one empty line. The list never has zero groups or zero lines in a group: `removeGroup` and `removeLine` refuse the last one.

Your script decides what a matching key does. The built-in modules check the groups in order and use the first group whose key matches.

```angelscript
[module "Hotkey Groups Example"]
[description "Sends chat lines when a hotkey is pressed"]
[category "Misc"]
class HotkeyGroupsExample {
    [section "General"]
    [setting "Hotkeys"]
    [description "Hotkey groups that send chat lines in order."]
    HotkeyGroups hotkeys;

    [onEvent]
    void onKey(KeyInputEvent@ event) {
        if (!event.down || event.cancel || !inWorld()) return;
        for (uint group = 0; group < hotkeys.groupCount(); group++) {
            const string key = hotkeys.key(group);
            if (key.length() == 0 || !event.matchesChord(key)) continue;
            for (uint line = 0; line < hotkeys.lineCount(group); line++) {
                const string text = hotkeys.line(group, line);
                if (text.length() > 0) sendChatMessage(text);
            }
            return;
        }
    }
}
```

#### `groupCount`
```angelscript
uint groupCount()
```
Number of groups.

#### `lineCount`
```angelscript
uint lineCount(uint group)
```
Number of lines in a group. Out of range returns `0`.

#### `key`
```angelscript
string key(uint group)
```
The chord of a group. Out of range returns `""`.

#### `line`
```angelscript
string line(uint group, uint index)
```
The text of a line. Out of range returns `""`.

#### `addGroup`
```angelscript
bool addGroup()
```
Adds a group with an empty key and one empty line. Returns `false` when the list already has 8 groups.

#### `removeGroup`
```angelscript
bool removeGroup(uint group)
```
Removes a group. Returns `false` when it is the last group or the index is out of range.

#### `setKey`
```angelscript
bool setKey(uint group, const string &in key)
```
Sets the chord of a group. Returns `false` when the text is over 96 bytes, contains NUL, or the group index is out of range. An empty key is allowed.

#### `addLine`
```angelscript
bool addLine(uint group)
```
Adds an empty line at the end of a group. Returns `false` when the group already has 16 lines or the index is out of range.

#### `removeLine`
```angelscript
bool removeLine(uint group, uint index)
```
Removes a line. Returns `false` when it is the last line of the group or an index is out of range.

#### `setLine`
```angelscript
bool setLine(uint group, uint index, const string &in text)
```
Replaces the text of a line. Returns `false` when the text is over 512 bytes, contains NUL, or an index is out of range.

#### `moveLine`
```angelscript
bool moveLine(uint group, uint from, uint to)
```
Moves a line inside its group. Returns `false` when an index is out of range.

## Hive

### `HiveMapPreferences`

The preferred and avoided Hive maps that the player set on the settings page. Your script can only read them. Each list belongs to one Hive game.

Game ids are not case sensitive. These ids are recognised:

- `bed`, `sky`, `wars`, `sg`, `dr`, `hide`, `murder`, `ctf`, `drop`, `ground`, `build`, `bridge`, `grav`
- `bed-solos`, `bed-duos`, `bed-squads`, `bed-mega`
- `sky-solos`, `sky-duos`, `sky-squads`, `sky-mega`, `sky-royale`
- `wars-solos`, `wars-duos`, `wars-squads`, `wars-mega`
- `sg-solos`, `sg-duos`

An unknown id has no maps. Every read returns `0` or `""`.

The player's lists hold up to 32 game ids and 64 maps per list. A map name is up to 256 bytes. Names in one list are unique, ignoring case.

```angelscript
[module "Hive Map Preferences Example"]
[description "Reads the first preferred Bed Wars solo map"]
[category "Misc"]
class HiveMapPreferencesExample {
    [setting "Map Chooser"]
    [description "Preferred and avoided maps per Hive game"]
    HiveMapPreferences mapChooser;

    void onEnable() {
        if (mapChooser.preferredCount("bed-solos") > 0)
            print("First preferred map: " + mapChooser.preferred("bed-solos", 0));
        else
            print("No preferred maps for Bed Wars Solos");
    }
}
```

#### `preferredCount`
```angelscript
uint preferredCount(const string &in gameId)
```
Number of preferred maps for a game.

#### `preferred`
```angelscript
string preferred(const string &in gameId, uint index)
```
A preferred map name, in the order the player set. Out of range returns `""`.

#### `avoidedCount`
```angelscript
uint avoidedCount(const string &in gameId)
```
Number of avoided maps for a game.

#### `avoided`
```angelscript
string avoided(const string &in gameId, uint index)
```
An avoided map name, in the order the player set. Out of range returns `""`.

## Crosshair

### `CrosshairProfiles`

The named crosshair images that the player draws and saves in the crosshair editor. The editor opens from the setting's row. Your script can read the profiles but cannot add, rename or delete them.

- A new list has one profile, `Crosshair1`, a 15 by 15 white plus sign.
- Profile names can be up to 32 characters in the editor. The editor refuses `< > : " / \ | ? *`, control characters, names that end in a dot or a space, and the Windows device names such as `CON` and `COM1`.
- The list is loaded with the module's settings. It changes when the player saves in the editor.

#### `contains`
```angelscript
bool contains(const string &in name)
```
`true` when a profile with that name exists. A profile with no visible pixels still counts.

#### `texture`
```angelscript
Texture@ texture(const string &in name)
```
A texture of the profile image. It is square, with the size of the saved image. Returns `null` when:

- no profile has that name,
- the profile has no visible pixels, or
- the texture could not be made.

Repeated calls with the same name reuse the same image until the profiles change. Draw the texture with the [textures-and-html-ui.md](textures-and-html-ui.md) and [drawing.md](drawing.md) functions.

#### `revision`
```angelscript
uint64 revision()
```
Changes each time the profiles load or the player saves them. Compare it with a stored value to see whether the profiles changed.

```angelscript
[module "Crosshair Profiles Example"]
[description "Checks that a crosshair profile can be drawn"]
[category "Visual"]
class CrosshairProfilesExample {
    [setting "Crosshair Profiles"]
    CrosshairProfiles profiles;

    [setting "Profile Name"]
    string profileName = "Crosshair1";

    Texture@ profileTexture;
    uint64 seenRevision = 0;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (profiles.revision() == seenRevision) return;
        seenRevision = profiles.revision();
        @profileTexture = profiles.texture(profileName);
        if (profileTexture !is null && profileTexture.isValid()) print("Profile is ready");
        else print("Profile is missing or empty");
    }
}
```

## Lists, buttons and text

### `RecordList`

A table of rows that the player edits. The columns are fixed. Each column has a key, which scripts use to read and write its cells, and a label, which the editor shows.

Declare the columns before the rows exist. Do it in the script class constructor or in a field initializer. Once the module's settings are loaded, the column set is locked. From then on these calls return `false` and change nothing: `addTextColumn`, `addBoolColumn`, `addColorColumn`, `addFloatColumn`, `addIntColumn`, `addChoiceColumn`, `addColumnOption`, `hideColumn`, `setColumnVisibleIf` and `setMaxRows`. A column set that cannot be locked fails settings load. Examples: no columns, a choice column with no options, or a `visibleIf` that does not name a bool column.

#### Column kinds

| Kind | Declare with | Cell type | Limits |
|---|---|---|---|
| Text | `addTextColumn(key, label, maxBytes, fallback)` | `string` | `maxBytes` from 1 to 4096. The text can be up to `maxBytes`, with no NUL. |
| Bool | `addBoolColumn(key, label, fallback)` | `bool` | none |
| Color | `addColorColumn(key, label, fallback)` | `Vec4` | every channel from 0 to 1 |
| Float | `addFloatColumn(key, label, minimum, maximum, step, fallback)` | `float` | finite. Inside `[minimum, maximum]` when `minimum < maximum`. `step` cannot be negative. |
| Int | `addIntColumn(key, label, minimum, maximum, step, fallback)` | `int` | Inside `[minimum, maximum]` when `minimum < maximum`. `step` cannot be negative. |
| Choice | `addChoiceColumn(key, label)`, then `addColumnOption(key, option)` | `string` | One of the options. The first option added is the fallback. Up to 64 options, each 1 to 256 bytes, no duplicates. |

- A key is 1 to 64 bytes and unique. A label is not empty.
- A list has up to 64 columns. A fallback must fit the column's own limits.
- `addColumn` calls that break these rules return `false`.

#### Other column settings

- `hideColumn(key)`: the editor does not show the column. The value is still stored and saved.
- `setColumnVisibleIf(key, "flagKey")`: the cell shows only while the bool column `flagKey` in the same row is `true`. Write `"!flagKey"` to show it while the flag is `false`. The named column must be a bool column.

#### Rows

- `setMaxRows(n)`: from 1 to 512. The default is 64. It cannot go below the current row count.
- `count()`: number of rows.
- `maxRows()`: the row limit.
- `addRow()`: adds a row with each column's fallback. Returns the new row index, or `-1` when the list is full or has no columns. Adding rows is allowed after the columns are locked.
- `removeRow(row)`: removes a row. Returns `false` when the row is out of range.
- `moveRow(from, to)`: moves a row. Returns `false` when either index is out of range.

#### Reading cells

`text`, `flag`, `color`, `number` and `integer` take a row index and a column key. Out of range, an unknown key or the wrong kind returns an empty value: `""`, `false`, `Vec4(0, 0, 0, 0)`, `0` or `0`. `text` also reads choice cells.

```angelscript
string text(uint row, const string &in key)
bool flag(uint row, const string &in key)
Vec4 color(uint row, const string &in key)
float number(uint row, const string &in key)
int integer(uint row, const string &in key)
```

#### Writing cells

`setText`, `setFlag`, `setColor`, `setNumber` and `setInteger` take a row index, a column key and a value. Each returns `false` and changes nothing when the row or key is unknown, the value type does not match the column, or the value breaks the column's limits. `setText` also sets a choice cell when the text is one of its options.

```angelscript
bool setText(uint row, const string &in key, const string &in value)
bool setFlag(uint row, const string &in key, bool value)
bool setColor(uint row, const string &in key, Vec4 value)
bool setNumber(uint row, const string &in key, float value)
bool setInteger(uint row, const string &in key, int value)
```

Loading a saved list keeps what fits. A missing column takes its fallback. A column that is no longer declared is ignored. A cell that does not fit is replaced by its column's fallback. Numbers and colors are clamped into range.

```angelscript
[module "Record List Example"]
[description "Keeps a list of names to watch"]
[category "Misc"]
class RecordListExample {
    RecordListExample() {
        players.addTextColumn("name", "Name", 16, "");
        players.addBoolColumn("enabled", "Enabled", true);
    }

    [section "General"]
    [setting "Players"]
    [description "Names to watch for"]
    RecordList players;

    void onEnable() {
        if (players.count() == 0) {
            const int row = players.addRow();
            if (row >= 0) players.setText(uint(row), "name", "TheBarii");
        }
    }

    bool isWatched(const string &in name) {
        for (uint i = 0; i < players.count(); i++) {
            if (players.flag(i, "enabled") && players.text(i, "name") == name) return true;
        }
        return false;
    }
}
```

### `Button`

A button row on the settings page. Declare the button with `[action "method"]`. The method must be a `void` method with no parameters on the same module class. Without it, settings load fails with `Button '<name>' in module '<module>' needs [action "method"] naming a void method()`.

- The player presses the button on the settings page. The action runs then. Nothing runs while the button is disabled.
- The script cannot press the button.
- The button is not saved.

#### `setText`
```angelscript
bool setText(const string &in text)
```
Sets the button's label, up to 128 bytes with no NUL. Returns `false` otherwise. An empty label shows `Run`.

#### `text`
```angelscript
string text()
```
The label as set. An empty label returns `""`, even though the button shows `Run`.

#### `setEnabled`
```angelscript
void setEnabled(bool enabled)
```
Enables or disables the button.

#### `enabled`
```angelscript
bool enabled()
```
Whether the button is enabled. A new button is enabled.

```angelscript
[module "Button Example"]
[description "Resets a status line from a settings button"]
[category "Misc"]
class ButtonExample {
    [setting "Reset Status"]
    [description "Sets the status line back to its first text"]
    [action "resetStatus"]
    Button resetButton;

    [setting "Status"]
    [description "Text shown by the module"]
    StatusText status;

    void onEnable() {
        resetButton.setText("Reset");
        status.set("Not reset yet");
    }

    void resetStatus() {
        status.set("Reset by the player");
    }
}
```

### `StatusText`

A read-only row that shows text the script sets. Use it for a state or a validation result. The text is up to 4096 bytes, with no NUL. Line breaks shown as `\n` start new lines on the settings page. The text is not saved.

#### `set`
```angelscript
bool set(const string &in text)
```
Sets the text. Returns `false` and keeps the old text when the text is over 4096 bytes or contains NUL.

#### `get`
```angelscript
string get()
```
The text as set. A new row is empty.

### `DynamicChoice`

A dropdown whose options the script can change, for example a list of connected devices. The value is saved as plain text.

- `setValue` accepts any text up to 256 bytes with no NUL. It does not check the value against the options. A value whose option was removed stays selected.
- The dropdown shows the current value first when that value is not among the options.
- Changing the value from the script does not save the settings file. The file saves when the player picks an option.

#### `value`
```angelscript
string value()
```
The current value. A new choice is `""`.

#### `setValue`
```angelscript
bool setValue(const string &in value)
```
Sets the current value. Returns `false` when the text is over 256 bytes or contains NUL.

#### `clearOptions`
```angelscript
void clearOptions()
```
Removes all options. The current value stays.

#### `addOption`
```angelscript
bool addOption(const string &in option)
```
Adds an option at the end. Adding an option that already exists returns `true` and changes nothing. Returns `false` for an option over 256 bytes, with NUL, or when the list already has 128 options.

#### `optionCount`
```angelscript
uint optionCount()
```
Number of options.

#### `option`
```angelscript
string option(uint index)
```
An option by index. Out of range returns `""`.

```angelscript
[module "Dynamic Choice Example"]
[description "Shows a dropdown of input devices"]
[category "Misc"]
class DynamicChoiceExample {
    [setting "Device"]
    [description "Device the module uses"]
    DynamicChoice device;

    void onEnable() {
        device.clearOptions();
        device.addOption("Keyboard");
        device.addOption("Controller");
        if (device.value().length() == 0) device.setValue("Keyboard");
    }
}
```
