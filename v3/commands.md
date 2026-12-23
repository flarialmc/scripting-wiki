# Commands

This page covers chat commands in scripts: registering a command the player types in chat, the argument types it accepts, the callbacks that run it, completion, and `sendPlayerCommand` for sending the game's own slash commands.

A chat command starts with a period. The player types `.waypoint add home` and your command runs. Commands are local to the player's client. The server never sees a message that starts with a period.

Read [modules](modules.md) first for where to call `registerCommand`, and [chat](chat.md) for `displayLocalChatMessage`, which the examples use to reply.

## How commands run

- **Prefix.** The prefix is always `.`. Scripts cannot change it.
- **Not sent to the server.** Every chat message that starts with `.` is taken by the command system and is not sent to the server, even when no command matches it. Do not use `.` at the start of a message you want to send.
- **Matching.** The command system reads the text after the period. The first word must match a registered literal exactly, with the same letters and case. Each later part follows the one before it, separated by spaces.
- **Input.** `CommandContext.input()` returns the text after the period, as typed. It does not include the period.
- **Failures.** When a command does not run, the player sees a red line in their local chat. Syntax errors show the problem and the position in the text. A callback that returns a negative number shows `Command failed with code N`. Nothing is shown when a callback returns zero or a positive number.
- **Script errors.** If your callback raises an error, the error is written to the script error log. The command counts as successful, so the player sees no failure line.
- **Completion.** While the player types a message that starts with `.`, the chat shows matching completions. Pressing Tab cycles through them. A literal, a `booleanArgument` and a `choicesArgument` complete on their own. Other arguments complete only if you give them a `suggests` callback.
- **Lifetime.** Commands stay registered until the plugin is reloaded or the scripts are unloaded. They do not depend on whether your module is enabled, so check your own state in the callback when it matters.
- **Name clashes.** A root literal must be unique. If the name is already registered by Flarial or another plugin, `registerCommand` raises the error `duplicate command child '<name>'` and nothing is registered.

## Registering

### `registerCommand`

```angelscript
void registerCommand(CommandBuilder@ builder)
```

Adds a command to the chat. Call it from a module constructor, as the built-in Waypoints module does, or from top-level script code.

| Parameter | Meaning |
| --- | --- |
| `builder` | A root `literal` builder, with its children and callbacks already added. |

- The builder is used up. Do not call any method on it afterwards.
- Passing a builder that does not start with `literal` raises `A registered command must start with a literal builder`.
- Passing a null or used-up builder raises `Cannot register a null or consumed command builder`.
- A name that is already registered raises the duplicate error above.

### `literal`

```angelscript
CommandBuilder@ literal(const string &in value)
```

Makes a fixed word. The player must type it exactly, with the same case.

| Parameter | Meaning |
| --- | --- |
| `value` | The word. It must not be empty. An empty word raises an error. |

Use `literal` for the first word of a command and for sub-commands such as `add` or `remove`.

### Argument builders

Each argument builder makes one named value that the player types. The name is what your callback uses to read the value with `CommandContext`.

```angelscript
CommandBuilder@ wordArgument(const string &in name)
CommandBuilder@ stringArgument(const string &in name)
CommandBuilder@ greedyStringArgument(const string &in name)
CommandBuilder@ booleanArgument(const string &in name)
CommandBuilder@ integerArgument(const string &in name)
CommandBuilder@ integerArgument(const string &in name, int minimum, int maximum)
CommandBuilder@ longIntegerArgument(const string &in name)
CommandBuilder@ longIntegerArgument(const string &in name, int64 minimum, int64 maximum)
CommandBuilder@ floatingArgument(const string &in name)
CommandBuilder@ floatingArgument(const string &in name, float minimum, float maximum)
CommandBuilder@ doubleArgument(const string &in name)
CommandBuilder@ doubleArgument(const string &in name, double minimum, double maximum)
CommandBuilder@ choicesArgument(const string &in name, const array<string> &in values, bool caseSensitive = true)
```

| Builder | Typed value | Read with | Accepts |
| --- | --- | --- | --- |
| `wordArgument` | `string` | `getString` | One word with no spaces. |
| `stringArgument` | `string` | `getString` | One word, or a phrase in `"double"` or `'single'` quotes. Inside quotes, a backslash escapes the matching quote or another backslash. Any other escape is an error. |
| `greedyStringArgument` | `string` | `getString` | Everything that is left of the message. It must not be empty. |
| `booleanArgument` | `bool` | `getBool` | Exactly `true` or `false`, in lower case. Completes both on its own. |
| `integerArgument` | `int` | `getInt` | A whole number in base 10, such as `-4` or `120`. `1.0` is an error. |
| `longIntegerArgument` | `int64` | `getInt64` | A whole number in base 10, as for `integerArgument`. |
| `floatingArgument` | `float` | `getFloat` | A decimal number such as `0.5` or `-2`. `nan` and `inf` are errors. |
| `doubleArgument` | `double` | `getDouble` | A decimal number, as for `floatingArgument`. |
| `choicesArgument` | `string` | `getString` | One word that matches one of the values. |

- **Ranges.** The argument types without a range accept the whole range of their type. With a range, both ends are included. A value outside the range is an error. If `minimum` is greater than `maximum`, the registration raises an error and nothing is registered.
- **Choices.** `values` must not be empty, and no value may be empty. A choice is one word, so a value with a space can never be typed. With `caseSensitive` set to `false`, the player may type any case. The callback receives the text as the player typed it, not the value from your list. Compare in lower case yourself.
- **Names.** If two arguments on one path use the same name, the later one replaces the earlier one.
- **Suggestions.** Only `booleanArgument` and `choicesArgument` complete on their own. Other arguments show nothing until you add `suggests`.

```angelscript
CommandBuilder@ integerArgument(const string &in name, int minimum, int maximum)
```

### `sendPlayerCommand`

```angelscript
bool sendPlayerCommand(const string &in command)
```

Sends a slash command as if the local player typed it in the game's chat. Use it for server commands, such as `/hub` or `/f accept "Alex"`. It does not go through the `.` command system.

| Parameter | Meaning |
| --- | --- |
| `command` | The command text. A leading `/` is added if it is missing. Leading spaces and tabs are removed. |

**Returns** `true` when the game does not refuse the command. The server's reply comes later, and this function does not wait for it. It returns `false` when:

- the player is not in a world;
- the text is empty, or is only a slash, or is longer than 2048 bytes;
- the text contains a zero byte, a carriage return or a line feed;
- the local player is not available;
- the game refuses the command.

## Types

### `CommandBuilder`

A handle to a command or sub-command under construction. You get one from `literal` or an argument builder. Each method returns the same builder, so calls can be chained.

| Method | Meaning |
| --- | --- |
| `then(CommandBuilder@ child)` | Adds `child` as a sub-command of this builder. The child is used up. Add the child last, after its own `executes`, `requires` and `suggests`. |
| `executes(CommandExecuteCallback@ callback)` | Makes this part of the command run `callback` when it is the last part the player typed. A builder that also has children can run its own callback. |
| `requires(CommandRequirementCallback@ callback)` | Shows this part, and everything under it, only while `callback` returns `true`. |
| `suggests(CommandSuggestionCallback@ callback)` | Replaces the game's completions for this part with the ones from `callback`. |

Rules:

- `then` adds the child to the builder you call it on. It returns that builder, not the child. So `root.then(a).then(b)` adds both `a` and `b` under `root`.
- Calling a method on a used-up builder raises `Cannot call CommandBuilder::<method> after the builder was consumed`.
- A null child raises `Child command builder cannot be null`. A builder cannot be its own child.
- A callback that is null raises an error and the method does nothing.

```angelscript
CommandBuilder@ then(CommandBuilder@ child)
CommandBuilder@ executes(CommandExecuteCallback@ callback)
CommandBuilder@ requires(CommandRequirementCallback@ callback)
CommandBuilder@ suggests(CommandSuggestionCallback@ callback)
```

### `CommandContext`

Given to your execute and suggestion callbacks. It is valid only while the callback runs. Do not keep it. Using it after the callback returns raises an error: `Attempted to access a proxied property outside of its lifetime`.

| Method | Returns | Meaning |
| --- | --- | --- |
| `input()` | `string` | The text after the period, as typed. |
| `hasArgument(const string &in name)` | `bool` | `true` when the player typed an argument with this name on the path that ran. Use it for optional arguments. |
| `getString(const string &in name)` | `string` | The value of a word, string, greedy string or choice argument. |
| `getBool(const string &in name)` | `bool` | The value of a boolean argument. |
| `getInt(const string &in name)` | `int` | The value of an integer argument. |
| `getInt64(const string &in name)` | `int64` | The value of a long integer argument. |
| `getFloat(const string &in name)` | `float` | The value of a floating argument. |
| `getDouble(const string &in name)` | `double` | The value of a double argument. |

- A getter for an argument that was not typed raises `Command argument '<name>' was not provided`. Check `hasArgument` first when the argument is optional.
- A getter that does not match the argument's type raises an error. For example, `getInt` on a word argument raises an error.
- A raised error stops the callback. The command then counts as successful, so no failure line is shown.

```angelscript
bool hasArgument(const string &in name)
string getString(const string &in name)
```

### `SuggestionsBuilder`

Given to your suggestion callback. It is valid only while the callback runs. Do not keep it.

| Method | Returns | Meaning |
| --- | --- | --- |
| `input()` | `string` | The text after the period, as typed so far. |
| `remaining()` | `string` | The part of the text that the completion will replace. It is usually the word being typed. Filter your suggestions against it. |
| `start()` | `uint64` | The byte offset in `input()` where the replaced part starts. |
| `cursor()` | `uint64` | The byte offset of the cursor in `input()`. |
| `suggest(const string &in text)` | `void` | Offers `text` as a completion. |
| `suggest(const string &in text, const string &in tooltip)` | `void` | Offers `text` with a tooltip. |
| `suggest(int value)` | `void` | Offers a number as a completion. |
| `suggest(int value, const string &in tooltip)` | `void` | Offers a number with a tooltip. |

- The game does not filter your suggestions. Only offer the ones that start with `remaining()`.
- The game sorts the suggestions and removes duplicates.

```angelscript
void suggest(const string &in text, const string &in tooltip)
```

## Callbacks

Callbacks are function handles. Make one from a global function with the type name, as the built-in commands do: `CommandExecuteCallback(myFunction)`.

### `CommandExecuteCallback`

```angelscript
funcdef int CommandExecuteCallback(CommandContext@ context)
```

Runs when the player types the command up to the point where this callback is attached.

- Return zero or a positive number when the command worked.
- Return a negative number to show `Command failed with code N` in the player's chat.
- The callback runs only if every part of the command before it parsed, and every `requires` callback on the way returned `true`.

### `CommandRequirementCallback`

```angelscript
funcdef bool CommandRequirementCallback()
```

Decides whether a part of a command is available. It runs while the game reads the typed text, and while it builds completions. It takes no arguments.

- Return `true` to show the part. Return `false` to hide it. A hidden part and everything under it cannot run, and it does not complete.
- A hidden part cannot be typed, and it is not offered as a completion.
- If the callback raises an error, the part counts as hidden.
- Put the requirement on the highest part that must be hidden.

### `CommandSuggestionCallback`

```angelscript
funcdef void CommandSuggestionCallback(CommandContext@ context, SuggestionsBuilder@ suggestions)
```

Runs while the player types, to offer completions for the part it is attached to. The `context` holds the arguments that the player has already typed.

- It replaces the game's completions for that part, so the completions come only from your callback.

## Example

This module adds `.greet <name>`. It offers a few names as completions and replies in the local chat.

```angelscript
[module "Commands Greet Example"]
[description "Adds .greet, which replies to the player in local chat"]
[category "Misc"]
class CommandsGreetExample {
    CommandsGreetExample() {
        registerCommand(
            literal("greet").then(
                stringArgument("name")
                    .suggests(CommandSuggestionCallback(suggestGreetNames))
                    .executes(CommandExecuteCallback(executeGreet))
            )
        );
    }
}

void suggestGreetNames(CommandContext@, SuggestionsBuilder@ suggestions) {
    const array<string> names = {"Alex", "Sam", "Kim"};
    const string partial = suggestions.remaining();
    for (uint index = 0; index < names.length(); ++index) {
        if (names[index].findFirst(partial) == 0) suggestions.suggest(names[index], "Example name");
    }
}

int executeGreet(CommandContext@ context) {
    displayLocalChatMessage("Hello, " + context.getString("name") + "!");
    return 1;
}
```

Typing `.greet Al` in chat shows `Alex` as a completion. Typing `.greet "Sam Lee"` passes the name with the space in it, because `stringArgument` accepts quotes.

## Checklist for a command

- Give each command one root literal. Use sub-commands for related actions.
- Build each child fully before calling `then` on its parent.
- Read optional arguments with `hasArgument`.
- Return a negative number only when the player needs to know the command failed.
- Offer completions only from `remaining()`, and filter them yourself.
- Do not keep `CommandContext` or `SuggestionsBuilder` after the callback returns.
