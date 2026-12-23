# Getting started with Flarial plugins

A Flarial plugin is a folder of AngelScript files (`.as`) plus a small `meta.json`. This page walks through making one, turning it on, reloading it and reading its errors. The other pages describe the APIs that scripts call.

## Visual Studio Code

Install [AngelScript Language Server](https://marketplace.visualstudio.com/items?itemName=sashi0034.angel-lsp) for syntax highlighting. Open a `.as` file and check the language mode in the status bar. If it shows another language, click it and choose **AngelScript**.

The extension may flag names that Flarial provides at runtime. Check the [plugin error output](#seeing-output-and-errors) in Flarial when testing your script.

## Where plugins live

Plugins are read from two places:

- **The plugins folder**: `%APPDATA%\flarial\plugins`. Press **Open plugins folder** on the Scripts page to create it (if needed) and open it in Explorer.
- **Dev folders**: any other folder you add with **Add dev folder** on the Scripts page. Use these while you develop, so you can keep your project anywhere. Dev folders are listed at the bottom of the Scripts page, and each one can be removed there. You can add up to 32.

Flarial only looks one level down in each root. A folder is a plugin when it contains a `meta.json` file. Folders without one are ignored.

Every plugin gets an **id**. It comes from the `id` key in `meta.json`, or from `pluginName` when that key is missing. Two rules apply to ids:

- An id is 1 to 128 bytes of text with no control characters.
- `Flarial Core`, the name of Flarial's built-in plugin, is reserved.

If a dev folder and the plugins folder contain a plugin with the same id, the dev copy is used and the installed one is hidden. Two copies in the same place (two dev folders, or two installed folders) both show an error card, and the first one keeps the id.

## Step by step: a plugin with two modules

This example builds a plugin called `hello-world` with two `.as` files. Each file defines one module.

### 1. Create the folder

Open the plugins folder from the Scripts page, or add a dev folder of your own, and create a folder named `hello-world`. The folder name does not matter to Flarial. The id does.

```text
hello-world/
  meta.json
  description.md
  preview.png
  Greeter.as
  Clock.as
```

`description.md` and `preview.png` are optional. The files `Greeter.as` and `Clock.as` are the two scripts from this example.

### 2. Write `meta.json`

```json
{
    "pluginName": "Hello World",
    "pluginVersion": "1.0.0",
    "pluginAuthor": "Your name",
    "pluginDescription": "Prints a line when you enter a world, and once a second while the clock is on.",
    "id": "hello-world"
}
```

The keys are described in the table below.

### 3. Write the scripts

Each `.as` file is compiled together with the others as one module, so a class or function in one file can be used from another. Every file in this example compiles on its own.

`Greeter.as` shows a chat line that only you see each time you enter a world:

```angelscript
[module "Hello World Greeter"]
[description "Prints a line when you enter a world."]
[category "Utility"]
class HelloWorldGreeter {
    bool greeted = false;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            greeted = false;
            return;
        }
        if (!greeted) greeted = displayLocalChatMessage("Hello from Hello World");
    }
}
```

`Clock.as` adds a setting that the player can change in the Mods menu:

```angelscript
[module "Hello World Clock"]
[description "Prints a line each second while in a world, if enabled."]
[category "Utility"]
class HelloWorldClock {
    [setting "Print each second"]
    [description "Print a line once per second while you are in a world."]
    bool printEachSecond = false;

    double lastPrint = 0.0;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!printEachSecond || !inWorld()) return;
        const double now = monotonicSeconds();
        if (now - lastPrint >= 1.0) {
            lastPrint = now;
            print("One second has passed");
        }
    }
}
```

Notes on these files:

- `[module "..."]` above a class makes the class a module. Without it the class is ignored.
- `[onEvent]` above a method subscribes that method to the event named by its single parameter. `ClientTickEvent` runs once per game tick.
- `displayLocalChatMessage(...)` shows a line in your own chat. `print(...)` shows a plain line there too and is meant for testing, see [Seeing output and errors](#seeing-output-and-errors).
- Module names must not be empty.

### 4. Enable the plugin

1. Open the menu and choose **Scripts**.
2. Find the **Hello World** card. Its preview is cover-cropped to 16:9. Without a valid `preview.png`, a gradient with the Scripts icon is shown instead.
3. Click the toggle on the card. The card turns enabled.

Turning a plugin on or off reloads every plugin. After that, the plugin's modules appear in the Mods menu, next to the built-in modules. Open the Mods menu to find them.

To see the description, the author, the version and the module list, click the card anywhere except the toggle. This opens the popup. Click a module row in the popup to open that module's settings in Mods. The row works only while the plugin is enabled and the module has loaded.

### 5. Edit and reload

Flarial does not watch your files. After you save a change, press **F6** or **Reload** on the Scripts page. Both rescan every plugin folder, recompile every plugin and create the modules again. Each module starts from its default state, so variables set during the last session are gone.

## `meta.json` keys

Only `pluginName` is required. Every other key is optional.

| Key | Type | Default | Meaning |
|---|---|---|---|
| `pluginName` | text | none, required | The name on the card and in the popup. Must not be empty. |
| `pluginVersion` | text | empty | Shown in the popup. |
| `pluginAuthor` | text | empty | Shown in the popup. Also searched. |
| `pluginDescription` | text | empty | The description used when there is no description file. Also searched. |
| `id` | text | `pluginName` | The plugin's identity. Saves the enabled state and must be unique. See the rules above. |
| `description` | path | `description.md` | A Markdown file, relative to the plugin folder, used as the description. |
| `preview` | path | `preview.png` | An image file, relative to the plugin folder, shown on the card. |
| `resources` | object of name to path | empty | Extra files that scripts can read by name. See below. |
| `sdkVersion` | whole number | 0 | Read, but Flarial does not check it. |
| `apiVersion` | whole number | 0 | Read, but Flarial does not check it. |

Notes on the path keys:

- Paths must be relative to the plugin folder. Absolute paths, drive letters and `..` are refused.
- Files that resolve outside the plugin folder (for example through a link) are ignored.

### Resources

A `resources` entry maps a name to a file in the plugin folder:

```json
"resources": {
    "banner": "assets/banner.txt"
}
```

Scripts read it with `getEmbeddedData("banner")`. Each resource can be up to 4 MiB. A missing or outside file makes the whole plugin fail to load, and the card shows an error. A name that is not in the list returns an empty string. See [Language](language.md) for `getEmbeddedData`.

## Description file

`description.md` is shown in the popup. It is read as Markdown and is limited to 64 KiB of valid UTF-8. A missing, unreadable or empty file falls back to `pluginDescription`.

The supported Markdown is:

- Headings: `#` (large), `##` (medium), and `###` to `######` (all shown at the third size). A space must follow the `#`.
- Paragraphs: consecutive lines are joined. A blank line starts a new paragraph.
- Bulleted lists with `-`, `*` or `+`.
- Numbered lists with `1.` or `1)`. The numbers start at the first number of the list.
- Bold with `**text**` or `__text__`.
- Italic with `*text*` or `_text_`.
- Bold and italic together with `***text***` or `___text___`.
- Backslash escapes, for example `\*` for a literal asterisk.

Everything else is shown as plain text. Links, images, code blocks and HTML are not rendered. Braces `{` and `}` are shown as typed.

## Preview image

`preview.png` is shown on the card. It must be a decodable image (PNG and JPEG are the supported formats) of at most 2 MiB, and at most 1024 pixels on each side. Other images are ignored and the card shows the placeholder. Replace the file and press Reload to see the change.

## Dev and installed plugins on the card

- A plugin in a dev folder shows a **Dev** tag on its preview.
- A card with an error shows an **Error** tag. Its toggle is locked.
- The filter at the top of the page shows All, Enabled or Disabled plugins. Error cards count as Disabled.
- The search box matches each plugin's name, author and description.

## Enabled state

- The enabled state is saved for each Flarial config. A new plugin starts disabled.
- The state is not stored in your plugin folder, so copying the folder does not copy the state.
- An enabled plugin stays enabled across restarts, as long as it still loads.

## Compile errors and other failures

A plugin that fails shows an error card. Open it to read the message. Errors are shown in the popup with the file, the row and the column. Each line of an AngelScript build error has this form:

```text
/Greeter.as from: (row: <row>, col: <column>) : <message>
```

The file name starts with `/` and is relative to the plugin folder. The build log keeps at most 64 lines and 8 KiB. Longer logs end with `(build log truncated)`.

Common failures:

| Message | What to do |
|---|---|
| A compile error from AngelScript | Fix the file named in the line and press Reload. |
| `#include` is not supported | Remove the `#include` line. Put the code in another `.as` file in the same plugin instead. |
| `meta.json is missing` or `meta.json is invalid` | Check the JSON syntax and the key names. |
| `meta.json has no pluginName` | Add `pluginName` with a non-empty value. |
| `The id must be 1-128 bytes...` | Shorten the id, or remove control characters from it. |
| `The id '...' is reserved` | Use another `id` or `pluginName`. |
| `Duplicate id` | Rename the id in one of the copies. |
| `Resource '...' is missing or outside the plugin folder` | Check the path in `resources` and the file's location. |
| `The plugin has no .as files` | Add at least one `.as` file. |

Some rules:

- A plugin with a compile error cannot be turned on or off until the error is fixed. Its saved state is kept, so after the fix and a Reload it loads again if it was on.
- A plugin that fails after its scripts already ran keeps its saved state, so you can still turn it off.
- Warnings from the compiler do not stop a plugin from loading.
- A `.as` file with no `[module]` class adds nothing to the module list. The plugin still loads.

## Seeing output and errors

- **Load errors** (compile errors, bad tags, bad `meta.json`) are shown on the plugin's card on the Scripts page.
- **`print` and errors while a script runs** go to the script output. These are lines in your own chat that only you can see. Errors are red, warnings are yellow and `print` text is plain. Lines written before you are in a world appear when you join one. See [Error output](language.md#error-output) for the limits.
- To show something to the people who use your script, use `displayLocalChatMessage` ([Chat](chat.md)) or `notify` ([Media, sound and notifications](media-sound-notifications.md)).

If a module seems to do nothing, check that its plugin is enabled on the Scripts page and that the module is on in the Mods menu, then join a world and look for a red error in your chat.

## Limits

| Limit | Value |
|---|---|
| Plugin folders per root | 256 |
| Dev folders | 32 |
| `.as` files per plugin | 1024 |
| Size of one `.as` file | 4 MiB |
| Total size of a plugin's `.as` files | 16 MiB |
| Entries visited while searching a plugin folder for `.as` files | 16384 |
| `meta.json` size | 64 KiB |
| `description.md` size | 64 KiB |
| `preview.png` size | 2 MiB, at most 1024 pixels per side |
| Size of one resource | 4 MiB |
| Id length | 1 to 128 bytes |

Also:

- Symbolic links and junctions inside a plugin folder are skipped.
- `.as` files are found in subfolders too. They are compiled in order of their relative path.

## Next steps

- [Modules](modules.md): the module class, its tags, callbacks and keybind.
- [Settings](settings.md): every `[setting]` tag and the types you can use.
- [Events](events.md): the events a module can listen to.
- [Language](language.md): AngelScript as used in Flarial, including `print` and `getEmbeddedData`.
