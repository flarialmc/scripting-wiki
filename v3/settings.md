# Settings

Settings are the values a player can change for your module, such as a number, a color or a keybind. You declare one by putting a `[setting]` tag above a property of your module class. Flarial shows it on the module's page in the click GUI and saves the player's value. This page lists every setting tag for the plain types, how values are saved, and the errors you can get. Module structure is covered in [modules.md](modules.md).

Settings for the richer types (color palettes, named colors, hotkey groups, lists, buttons, status text and dropdowns with runtime options) are on [setting-types.md](setting-types.md).

## Declaring a setting

```angelscript
[setting "Repeat Count"] [min 1] [max 5] [step 1]
[description "How many times the message is printed."]
int repeatCount = 1;
```

- A property is a setting only when it has `[setting "Name"]`. Other tags on a property without `[setting]` do nothing.
- A bare `[setting]` with no name is not recognised, so that property is ignored and no error is shown. `[setting ""]` is an error.
- Tags can be written in any order, on one line or on several.
- The property's initial value is the default. The player sees it until they change it.
- The label (`"Name"`) is what the player reads. It is not the saved key. Renaming a label keeps the saved value. Renaming the property changes the key (see [Saved values](#saved-values)).
- Setting tags are read when the plugin loads. After you change them, reload the plugin (see [getting-started.md](getting-started.md)).

## Supported types

| Script type | Stored as | Notes |
|---|---|---|
| `bool` | `bool` | Switch on the page. |
| `int` | `int` | Whole number, 32-bit. |
| `uint` | `uint` | Whole number from 0 up, 32-bit. |
| `float` | `float` | Finite number. `NaN` and infinity are rejected. |
| `string` | `string` | Free text, or one of the `[options]` labels. |
| Script `enum` type | `enum` (the label text) | Dropdown of the enum's values. |
| `Vec4` | `color` (four numbers from 0 to 1) | Color with alpha. Alpha is the opacity. |

Any other type fails with `Unsupported setting type`. This includes `int8`, `int16`, `int64`, `uint8`, `uint16`, `uint64`, `double`, and handles (`Type@`). The exception is `[settings]` groups, which take a plain script class instance (see below).

## Tags

### `[setting]`

`[setting "Name"]` marks the property as a setting. `Name` is the label on the page.

### `[description]`

`[description "Text"]` sets the text the page shows for the setting.

### `[section]`

`[section "Name"]` puts the setting in a section on the page. The section stays in effect for every following setting in the same class, until the next `[section]`.

- Settings with no section are shown under a section called `General`.
- The `Appearance` section always comes first. Other sections follow in the order they first appear in your class.
- Inside a `[settings]` group, the group's settings start in the section that is active where the group is declared. After the group, the section goes back to the one that was active before it.

### `[min]`, `[max]`, `[step]`

These limit numeric values.

- `[min value]` and `[max value]` must be given together, or not at all. Giving only one fails with `Invalid setting range`.
- `min` must not be greater than `max`.
- Write the number with or without the `f` suffix: `[min 0]`, `[min 0.0f]` and `[min 0.0]` all work for a `float`.
- Bounds must be whole numbers for `int` and `uint`. `uint` bounds cannot be negative.
- A value outside the bounds is clamped to them when it is loaded from the file. The page does not allow a value outside the bounds.
- `[step value]` is the increment the player moves by. If you leave it out, the step is `0`, so always give one for numbers.
- On `bool`, `string`, `Vec4` and enum settings, `min` and `max` do nothing when both are given. Do not use them there.

```angelscript
[setting "Opacity"] [min 0.0f] [max 1.0f] [step 0.05f]
[description "Opacity from 0 to 1."]
float opacity = 1.0f;
```

### `[options]`

`[options "A", "B", "C"]` gives the labels for the setting.

- On a `string`, the value must be one of the labels. The page shows a dropdown. A saved value that is not in the list is ignored at load, and the default is kept.
- On an enum, you give exactly one label for each enum value, in the same order. If you leave the tag out, the enum value names are used.
- On `bool`, `int`, `uint`, `float` and `Vec4`, the tag is accepted and does nothing.

```angelscript
[setting "Bracket Style"]
[options "( )", "{ }", "[ ]", "< >"]
string bracketStyle = "( )";
```

### `[minecraftColorCodes]`

Turns a `string` setting into a dropdown of the Minecraft chat colors. The value is the color's name, for example `"Dark Purple"`. The labels are listed in the table below. Do not combine this tag with `[options]` on the same setting.

| Name | Hex | Name | Hex |
|---|---|---|---|
| Black | #000000 | Gold | #FFAA00 |
| Dark Blue | #0000AA | Gray | #AAAAAA |
| Dark Green | #00AA00 | Dark Gray | #555555 |
| Dark Aqua | #00AAAA | Blue | #5555FF |
| Dark Red | #AA0000 | Green | #55FF55 |
| Dark Purple | #AA00AA | Aqua | #55FFFF |
| Red | #FF5555 | Light Purple | #FF55FF |
| Yellow | #FFFF55 | White | #FFFFFF |
| Minecoin Gold | #DDD605 | Quartz | #E3D4D1 |
| Iron | #CECACA | Netherite | #443A3B |
| Redstone | #971607 | Copper | #B4684D |
| Material Gold | #DEB12D | Emerald | #119F36 |
| Diamond | #2CBAA8 | Lapis | #21497B |
| Amethyst | #9A5CC6 | | |

The page shows a swatch next to each name. A default that is not in the table makes the module's settings file unusable (see [Errors](#errors)).

### `[chroma]`

`[chroma "colorName"]` goes on a `bool` and names a `Vec4` setting in the same class. The `bool` is then shown as a switch on that color's row, and the `bool` row itself is hidden. The `bool` keeps its own saved value. The module decides what the switch does.

```angelscript
[setting "Border Color"]
Vec4 borderColor = Vec4(1, 1, 1, 1);

[setting "Rainbow Border"] [chroma "borderColor"]
bool rainbowBorder = false;
```

Naming a missing setting or one that is not a `Vec4` fails the load.

### `[visibleIf]`

`[visibleIf "name"]` shows the setting only while the `bool` setting named `name` is true. Use `!` to show it while the `bool` is false.

- You can give the tag more than once. Every term must hold for the row to show.
- The `bool` must be in the same class or group. Otherwise the load fails with `must name a bool setting`.
- A hidden row keeps its value. Changing the condition does not change the setting.
- A section heading is shown only when at least one of its rows is shown.

```angelscript
[setting "Border Width"] [visibleIf "showBorder"] [min 1] [max 10] [step 1]
int borderWidth = 2;
```

`[visibleIf "!cinematicMode"]` shows the setting while `cinematicMode` is false.

### `[hidden]`

The setting is not shown on the page. It is still saved and loaded, and your script can still read and change it. Use it for values that the player should not edit, such as internal counters.

### `[transient]`

The setting is shown and can be changed on the page, but its value is not saved. It goes back to the script default each time the game starts.

### `[keybind]`

`[keybind]` on a `string` makes it a key-chord row. The player presses keys to set it, and your script reads it with `chordHeld` or `event.matchesChord`.

```angelscript
[setting "Reset Key"]
[description "Press to reset the counter."]
[keybind "mouse"]
string resetKey = "";
```

- `[keybind]` alone accepts keyboard keys only. `[keybind "mouse"]` also allows mouse buttons in the chord.
- Any other argument fails the load with `Unknown [keybind] argument`. `[keybind]` on a non-`string` fails with `must be a string setting`.
- The default is the chord text, for example `"G"` or `"Ctrl+G"`. An empty string means no key.
- Key names are the names from [keyboard-mouse.md](keyboard-mouse.md), such as `G`, `Ctrl` and `RShift`. Names are not case-sensitive.
- Mouse buttons are `MB_LEFT`, `MB_RIGHT`, `MB_MIDDLE`, `MB_5` and `MB_6`. These aliases also work: `LMB`, `RMB`, `MMB`, `MB4` and `MB5`.
- A `Shift` in the chord matches either shift key. `RShift` matches only the right shift.

Capturing on the page:

- Click the key button. It shows `...`. Each key press joins the chord, and the chord is saved when the first key is released.
- Press Escape, or click the button again, to cancel. The old value is kept.
- With `"mouse"`, a mouse button press finishes the chord with the keys that are held. A left click with no key held cancels.
- The clear button stores an empty chord.
- The chord is written in this order: `Ctrl`, `Shift`, `Alt`, `RShift`, then the other keys in the order they were pressed. Duplicates are removed.

Conflicts:

- If the chord equals another module's keybind, or another keybind setting in an enabled module, the row shows `Also used by <module>`. The order of the keys does not matter for this check.
- A keybind setting is for an extra action in your module. Do not add one that turns the module itself on or off. Every module already has its own keybind (see [modules.md](modules.md)).

### `[settings]`

`[settings]` on a property of a script class type groups that object's settings under the module. The property must be a plain object, not a handle (`@`).

```angelscript
[settings "left."]
[hideSettings "borderWidth"]
SettingsExampleBadge left;
```

- `[settings]` alone adds no prefix to the saved keys. Two groups of the same class with no prefix will clash and fail with `Duplicate setting key`, so give each group its own prefix.
- `[settings "prefix."]` puts `prefix.` in front of every saved key in the group. The prefix is not shown on the page.
- Groups can nest up to five levels deep. A group deeper than that fails the load.
- A group class can have its own `[setting]` properties, its own `[section]` tags and its own nested groups.

### `[hideSettings]`

`[hideSettings "a, b"]` hides the named settings inside the group that it sits with. The names are the property names of that group's class, separated by commas. Hidden settings are still saved and still work.

Write `[settings]` before `[hideSettings]` in the same property's tags. The names are matched against the prefix in effect at that point, so a `[hideSettings]` written first does not see the group's prefix.

### Example: a basic module

This module prints a message when it turns on and uses the plain types.

```angelscript
[module "Settings Example Basics"]
[category "Utility"]
[description "Prints a message when it turns on. Uses the plain setting types."]
class SettingsExampleBasics {
    [setting "Show Message"]
    [description "Whether the message is printed when the module turns on."]
    bool showMessage = true;

    [section "Text"]
    [setting "Message"]
    [description "Text to print."]
    string message = "Hello";

    [setting "Repeat Count"] [min 1] [max 5] [step 1]
    [description "How many times the message is printed."]
    int repeatCount = 1;

    [section "Display"]
    [setting "Opacity"] [min 0.0f] [max 1.0f] [step 0.05f]
    [description "Opacity from 0 to 1."]
    float opacity = 1.0f;

    [setting "Accent Color"]
    [description "Color with alpha. Alpha is the opacity."]
    Vec4 accentColor = Vec4(1, 0.5f, 0, 1);

    void onEnable() {
        if (!showMessage) return;
        for (int i = 0; i < repeatCount; i++) print(message);
    }
}
```

### Example: groups, visibility and chroma

This module shows two copies of the same settings class, each with its own prefix.

```angelscript
[module "Settings Example Groups"]
[category "HUD"]
[description "Shows two copies of one settings class, grouped under prefixes."]

class SettingsExampleBadge {
    [setting "Show Border"]
    [description "Draws a border around the badge."]
    bool showBorder = false;

    [setting "Border Width"] [visibleIf "showBorder"] [min 1] [max 10] [step 1]
    [description "Border thickness in pixels."]
    int borderWidth = 2;

    [setting "Border Color"]
    [description "Color of the border."]
    Vec4 borderColor = Vec4(1, 1, 1, 1);

    [setting "Rainbow Border"] [chroma "borderColor"]
    [description "Switch shown on the Border Color row."]
    bool rainbowBorder = false;
}

class SettingsExampleGroups {
    [setting "Enabled"]
    [description "Turns the module on."]
    bool enabled = true;

    [settings "left."]
    [hideSettings "borderWidth"]
    SettingsExampleBadge left;

    [settings "right."]
    SettingsExampleBadge right;

    void onEnable() {
        print("Groups on");
    }
}
```

### Example: enum, keybind, color name, transient and hidden

```angelscript
[module "Settings Example Keys"]
[category "Input"]
[description "Shows an enum, a keybind, a Minecraft color name, a transient note and a hidden counter."]

enum SettingsExampleKeysCorner {
    TopLeft,
    TopRight,
    BottomLeft,
    BottomRight
}

class SettingsExampleKeys {
    [setting "Corner"]
    [description "Corner the text is drawn in."]
    [options "Top left", "Top right", "Bottom left", "Bottom right"]
    SettingsExampleKeysCorner corner = SettingsExampleKeysCorner::TopLeft;

    [setting "Reset Key"]
    [description "Press to reset the counter."]
    [keybind "mouse"]
    string resetKey = "";

    [setting "Text Color"]
    [description "Minecraft color name for the text."]
    [minecraftColorCodes]
    string textColor = "White";

    [setting "Session Note"]
    [description "Not saved between launches."]
    [transient]
    string sessionNote = "";

    [setting "Press Count"] [hidden]
    int pressCount = 0;

    bool wasHeld = false;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (resetKey == "") return;
        const bool held = chordHeld(resetKey);
        if (held && !wasHeld) pressCount = 0;
        wasHeld = held;
    }
}
```

## Saved values

Flarial saves the values in one JSON file per module, in the config folder under `script-settings`. The file name is a hash of the plugin and module names. The file is created the first time a value changes.

```json
{
    "version": 1,
    "plugin": "My Plugin",
    "module": "Settings Example Basics",
    "settings": [
        { "property": "showMessage", "type": "bool", "value": false },
        { "property": "accentColor", "type": "color", "value": [1, 0.5, 0, 1] }
    ]
}
```

- Each entry's `property` is the saved key. It is the property name, with the group prefix in front (for example `left.borderWidth`). It is not the label.
- Each change on the page is saved to the file straight away.
- Assigning a value to a setting property in script does not save it. Only changes made on the page are saved. The script value is used until the game restarts.
- `transient` settings are never written.
- Entries for properties that no longer exist stay in the file, unused. They are not deleted.

### Load rules

- A numeric value outside its `[min]`/`[max]` is clamped to the nearest bound.
- A `string` that is not one of its `[options]` labels, a `color` channel outside 0 to 1, and a value of the wrong JSON type are skipped. The script default is kept and a warning is logged.
- A file that is not valid JSON, has the wrong version or belongs to another plugin or module is not loaded at all. The module keeps its script defaults, and Flarial does not overwrite the file.
- If you edit the file while Flarial is running, Flarial stops saving that module's settings until the plugin is reloaded. This keeps your edits from being overwritten.

## Errors

These errors are raised when the plugin loads. Most messages name the module or the property. Fix the script, then reload the plugin.

| Message (shortened) | Cause |
|---|---|
| `Unsupported setting type '<type>' for property '<name>'` | The property type is not in the supported table. |
| `Duplicate setting key '<key>'` | Two settings have the same saved key. Give one a different name or a `[settings]` prefix. |
| `Setting name cannot be missing nor empty!` | `[setting ""]` was used. |
| `Invalid setting range for '<name>'` | Only one of `min`/`max` was given, or `min` is greater than `max`. |
| `<text> is not a valid float value` or `... int value` | A bound or step is not a number of that type. |
| `Enum setting '<name>' needs one [options] label per enum value` | The `[options]` count does not match the enum. |
| `[keybind] on '<name>' must be a string setting` | `[keybind]` was used on a non-`string`. |
| `Unknown [keybind] argument '<text>'` | `[keybind]` was given an argument other than `"mouse"`. |
| `[visibleIf "name"] ... must name a bool setting` | The named condition is missing or not a `bool`. |
| `[chroma "name"] on '<name>' ... must be a bool naming a color setting` | The chroma target is missing or not a `Vec4`. |
| `[settings] property '<name>' must be a script class instance` | A group property is a handle, a basic type, or otherwise not a class object. |
| `[settings] groups nest too deep at '<name>'` | More than five levels of groups. |

Some mistakes are not reported on load but stop saving for the whole module. The module then keeps its script defaults, and its settings file is left alone until you fix the problem and reload. The warning says `were not loaded; existing file is protected`. These are the causes:

- A script default outside its `[min]`/`[max]`, or a `float` default that is not a finite number.
- A `string` default that is not one of its `[options]` labels, or a default that is not a Minecraft color name when `[minecraftColorCodes]` is used.
- A `Vec4` default with a channel below 0 or above 1.
- A setting property name longer than 128 bytes.

Check every default against its tags before you ship.
