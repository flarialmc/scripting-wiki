# Language

Plugins are written in AngelScript. This page covers the types, text and array methods, error handling, and small helpers that every plugin can use. It also lists what the language does not offer. The game API has its own pages.

## Types

| Type | Use |
| --- | --- |
| `bool` | `true` or `false`. |
| `int8`, `int16`, `int`, `int64` | Signed whole numbers of 8, 16, 32 and 64 bits. A plain whole-number literal is `int`. |
| `uint8`, `uint16`, `uint`, `uint64` | Unsigned whole numbers of 8, 16, 32 and 64 bits. |
| `float` | 32-bit decimal. Literals need an `f`, for example `0.5f`. |
| `double` | 64-bit decimal. A literal without `f`, for example `0.5`, is a `double`. |
| `string` | Text. See [string](#string). |
| `array<T>` | Ordered list. See [array](#arrayt). |
| `map<K, V>`, `set<T>` | Lookup containers. See [containers](containers.md). |
| `HashedString` | Text value for names you compare often. See [HashedString](#hashedstring). |
| `Vec2`, `Vec3`, `Vec4`, `Matrix` and others | Math types. See [math](math.md). |

Convert between number types with a cast, for example `float(count)` or `int(ratio)`. Integer division rounds toward zero. Dividing a whole number by zero raises an error.

## Declarations and text literals

```angelscript
string name = "Flarial";
array<int> scores = {5, 3, 9};
const float speed = 1.5f;
```

Text literals use double quotes. Escapes:

- `\n` new line
- `\t` tab
- `\"` double quote
- `\\` backslash

## string

`length()` counts bytes, not characters. A character outside basic ASCII takes more than one byte. Only the names listed below exist. For example, there is no `size()`, `find()`, `empty()`, `rfind()`, `.length` without brackets, or case-changing function.

### `string` methods and operators

```angelscript
uint length() const
bool isEmpty() const
void resize(uint newLength)
uint8 opIndex(uint index)
string substr(uint start = 0, int count = -1) const
int findFirst(const string &in text, uint start = 0) const
int findFirstOf(const string &in chars, uint start = 0) const
int findFirstNotOf(const string &in chars, uint start = 0) const
int findLast(const string &in text, int start = -1) const
int findLastOf(const string &in chars, int start = -1) const
int findLastNotOf(const string &in chars, int start = -1) const
void insert(uint pos, const string &in other)
void erase(uint pos, int count = -1)
int regexFind(const string &in regex, uint start = 0, uint &out lengthOfMatch = void) const
array<string>@ split(const string &in delimiter) const
```

- `length()`: number of bytes. Use it with brackets: `text.length()`.
- `resize(n)`: cuts the text to `n` bytes or pads it with zero bytes.
- `s[i]`: the byte at position `i` as a `uint8`. Position past the end raises `Out of range`.
- `substr(start, count)`: `count` of `-1` means to the end. A `start` past the end returns an empty string.
- `findFirst`: position of the first match at or after `start`, or `-1`.
- `findFirstOf` and `findFirstNotOf`: first position with a character that is (or is not) in `chars`, or `-1`.
- `findLast`: position of the last match that starts at or before `start`. `-1` searches the whole text. Returns `-1` when there is no match.
- `findLastOf` and `findLastNotOf`: same as the first forms, searching from the end. `-1` means the whole text.
- `insert(pos, other)`: inserts `other` before `pos`. A `pos` past the end raises an error.
- `erase(pos, count)`: removes `count` bytes from `pos`. `-1` removes to the end. A `pos` past the end raises an error.
- `regexFind`: position of the first match of an ECMAScript-style regular expression at or after `start`, or `-1`. When you pass a variable as `lengthOfMatch`, it receives the length of the match, or `0` when nothing matched.
- `split(delimiter)`: returns a new array. Each piece between delimiters becomes one element, including empty pieces. `"A|B||D"` split on `"|"` gives `A`, `B`, empty text, `D`. Store the result in an `array<string>@`.

### Operators

- `+` joins two strings. A number or `bool` on either side is turned into text in a default form. Use `formatInt`, `formatUInt` or `formatFloat` when you need control over the digits.
- `+=` appends to a string.
- `==` and `!=` compare the text exactly.
- `<`, `<=`, `>`, `>=` compare by character order.

### Global text functions

```angelscript
string join(const array<string> &in parts, const string &in separator)
string format(const string &in fmt, ...)
uint scan(const string &in text, ?&out ...)
string formatInt(int64 value, const string &in options = "", uint width = 0)
string formatUInt(uint64 value, const string &in options = "", uint width = 0)
string formatFloat(double value, const string &in options = "", uint width = 0, uint precision = 0)
int64 parseInt(const string &in text, uint base = 10, uint &out byteCount = 0)
uint64 parseUInt(const string &in text, uint base = 10, uint &out byteCount = 0)
double parseFloat(const string &in text, uint &out byteCount = 0)
```

- `join`: joins the parts with the separator between them.
- `format`: each `{}` takes the next argument, in order. Write <code v-pre>{{</code> for a literal `{` and `}}` for a literal `}`. `bool` prints as `true` or `false`. A `double` or `float` prints with six decimals, for example `2.500000`. Enum values print as numbers. A value that cannot be turned into text raises `Unformattable`. Too few arguments for the placeholders raises `Index out of range`.
- `scan`: reads whitespace-separated values into the variables you pass after the text, one value per variable. It returns how many values it read. It stops at the first value it cannot read. Variables may be `bool`, whole numbers, decimals or `string`.
- `formatInt`, `formatUInt`, `formatFloat`: turn a number into text with the given width. `width` is the minimum number of characters. `precision` on `formatFloat` is the number of digits after the decimal point. The default of `0` gives none, so `formatFloat(1.5)` gives `2`.
- `parseInt`, `parseUInt`: read a whole number from the start of the text. They accept a leading `+` or `-` for `parseInt`. `base` must be `10` or `16`. Any other base returns `0`. Text without digits returns `0`. `byteCount` receives the number of characters read.
- `parseFloat`: reads a decimal number from the start of the text. Text without a number returns `0`. `byteCount` receives the number of characters read.

### Options for `formatInt`, `formatUInt` and `formatFloat`

Put any of these letters in the `options` text. Combine them freely, for example `"0+"`.

| Letter | Meaning | Used by |
| --- | --- | --- |
| `l` | Left-align in the width. | all three |
| `0` | Pad with zeros. | all three |
| `+` | Always show a sign. | all three |
| space | Leave a space in front of positive numbers. | all three |
| `h` | Lowercase hexadecimal. | `formatInt`, `formatUInt` |
| `H` | Uppercase hexadecimal. | `formatInt`, `formatUInt` |
| `e` | Exponent form, lowercase. | `formatFloat` |
| `E` | Exponent form, uppercase. | `formatFloat` |

```angelscript
[module "Language Text Example"]
[description "Shows string, format and number helpers"]
[category "Misc"]
class LanguageTextExample {
    bool done = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (done) return;
        done = true;

        string line = "alpha|beta||delta";
        array<string>@ parts = line.split("|");
        print("Parts: " + formatUInt(parts.length()));

        for (uint i = 0; i < parts.length(); ++i) {
            print(format("[{}] = \"{}\"", i, parts[i]));
        }

        print(join(parts, ", "));
        print(formatFloat(3.14159, "", 0, 2));
        print(formatInt(42, "0+", 5));

        int64 value = parseInt("-120");
        print(format("Parsed {}", value));
    }
}
```

## `array<T>` {#arrayt}

An array holds values of one type. Its index starts at `0`.

```angelscript
array<int> values;
array<string> names = {"a", "b"};
array<int> zeros(10);
array<int> fives(3, 5);
```

The second and third lines show the list form. `zeros` has ten `0` values. `fives` has three `5` values.

Element types may be handles, for example `array<WorldMesh@>`. Their elements can be `null`.

### array methods

```angelscript
uint length() const
bool isEmpty() const
void resize(uint length)
void reserve(uint length)
T &opIndex(uint index)
void insertAt(uint index, const T &in value)
void insertAt(uint index, const array<T> &in values)
void insertLast(const T &in value)
void removeAt(uint index)
void removeLast()
void removeRange(uint start, uint count)
int find(const T &in value) const
int find(uint startAt, const T &in value) const
int findByRef(const T &in value) const
void sortAsc()
void sortAsc(uint startAt, uint count)
void sortDesc()
void sortDesc(uint startAt, uint count)
void sort(const less &in comparison, uint startAt = 0, uint count = uint(-1))
void reverse()
```

- `length()`: number of elements. Use it with brackets: `values.length()`.
- `resize(n)`: new slots get the default value of the type: `0`, `false`, empty text, or `null`.
- `reserve(n)`: makes room for `n` elements without changing the length.
- `values[i]`: the element at `i`. An index past the end raises `Index out of bounds`.
- `insertAt(i, value)`: inserts before position `i`. `i` may equal the length, which adds at the end. A larger `i` raises `Index out of bounds`.
- `insertAt(i, values)`: inserts all elements of another array at `i`, with the same rule.
- `insertLast(value)`: adds at the end.
- `removeAt(i)`: removes the element at `i`. An index past the end raises `Index out of bounds`.
- `removeLast()`: removes the last element. On an empty array it raises `Index out of bounds`.
- `removeRange(start, count)`: removes `count` elements from `start`. A `count` of `0` does nothing. A `start` past the end raises `Index out of bounds`.
- `find(value)`: index of the first element equal to `value`, or `-1`. For a handle array, it matches the same object.
- `find(startAt, value)`: same, searching from `startAt`.
- `findByRef(value)`: like `find`, but it compares references. For a handle array it matches the same object. For a value array it matches only the element you pass by reference, so use `find` for values.
- `sortAsc` and `sortDesc`: sort in place, optionally only `count` elements from `startAt`.
- `sort(comparison, startAt, count)`: sorts with your function. `comparison` takes two values and returns `true` when the first one should come before the second.
- `reverse()`: reverses the order in place.
- `==` and `!=`: compare the arrays element by element.

You can loop with `for` as shown in the text example above. `foreach` loops also work over arrays.

## Handles and null

Most game objects are used through a handle, written `Type@`. A handle points to the object. It does not copy it. Value types such as `string`, `HashedString` and the vector types are copied on assignment.

```angelscript
@target = otherTarget;
if (target is null) return;
if (target !is null) print("Found one");
```

- Assign a handle with `@`, for example `@target = other;`.
- Test for null with `is null` and `!is null`.
- Some lookups return `null` when there is nothing to find. Check the page of the function for its rule.
- Using a null handle, for example calling a method on it, raises `Null pointer access`.

## Callbacks

Some game functions take a callback. The page of that function names the callback type, for example `forEachActorCallback`. To pass a method of your module, wrap it in that type:

```angelscript
forEachActor(forEachActorCallback(this.drawActors));
```

The page of the function says when the callback runs and what it receives.

## Exceptions

An exception stops the running function and passes control up to the nearest `catch`. If nothing catches it, the error is logged and the call ends.

### `throw`

```angelscript
void throw(const string &in message)
```

`throw` raises an exception with `message`. Code after it in the same function does not run.

### `try` and `catch`

```angelscript
string getExceptionInfo()
```

Wrap code that may fail in `try { }`. The `catch { }` block runs when an exception is raised inside the `try`. Inside `catch`, `getExceptionInfo()` returns the message of the exception. Outside an exception it returns an empty string.

```angelscript
[module "Language Errors Example"]
[description "Shows throw, try, catch and getExceptionInfo"]
[category "Misc"]
class LanguageErrorsExample {
    bool done = false;

    int divide(int a, int b) {
        if (b == 0) throw("Cannot divide " + formatInt(a) + " by zero");
        return a / b;
    }

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (done) return;
        done = true;

        try {
            print("Result: " + formatInt(divide(10, 0)));
        } catch {
            print("Caught: " + getExceptionInfo());
        }
    }
}
```

### Errors the language raises

These messages come from the language itself. Your code does not need to raise them.

| Message | Cause |
| --- | --- |
| `Index out of bounds` | An array index is past the end, or an array position for insert or remove is out of range. |
| `Out of range` | A `string` index `s[i]` is past the end. |
| `Null pointer access` | A method or property was used on a `null` handle. |
| `Divide by zero` | A whole number was divided by zero. |
| `Stack overflow` | Calls nest too deeply, usually because a function calls itself without an end. |
| `Unformattable` | `format` got a value it cannot turn into text. |
| `Index out of range` | `format` got fewer arguments than placeholders. |

### Errors in listeners

When a listener raises an error, the error is logged. The rest of the listeners for that event still run.

## Error output

Messages appear as lines in your own chat. Only you can see them. The color shows the type:

- Plain text for `print`.
- Yellow for warnings.
- Red for errors.

Limits:

- Lines written while you are not in a world wait until you join one. At most 64 lines wait.
- At most 20 lines are shown each second. After that, one line tells you how many were hidden.
- The same error is shown once. It can appear again after the scripts are reloaded.
- A line written by a [ClientMessageEvent](chat.md) listener while it handles a script output line is not shown.

A compile error names the file, the row and the column:

```text
/main.as from: (row: <row>, col: <column>) : <message>
```

The compile report shows at most 64 lines and 8 KB of text. After that it ends with `(build log truncated)`.

A runtime error starts with `Execution error:` and the message. The lines after it name the function, the module, the file (section), the line and the column:

```text
Execution error: <message>
Function: ...
Module: ...
Section: /main.as
Line: <line>; column: <column>
```

## print

```angelscript
void print(const string &in message)
```

Writes `message` as one plain line to the [script output](#error-output). It accepts text only. Convert numbers with `formatInt`, `formatUInt` or `formatFloat`.

Every call writes a line. Do not call it from a handler that runs every frame, because it fills the chat and reaches the limit of 20 lines each second.

## HashedString

A text value meant for names you compare often. It has an empty default value.

```angelscript
HashedString()
HashedString(const string &in text)
string getString() const
bool opEquals(const HashedString &in other)
```

- `HashedString("text")` makes one from text.
- `getString()` returns the text.
- `==` and `!=` compare the text.
- `=` copies the value.
- `<`, `>` and the other ordering operators are not available.

Some game functions return a `HashedString`, for example the full name of a block type. Its page says which functions do.

```angelscript
[module "Language Resources Example"]
[description "Shows getEmbeddedData, HashedString and debug-only code"]
[category "Misc"]
class LanguageResourcesExample {
    bool done = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (done) return;
        done = true;

        string greeting = getEmbeddedData("greeting");
        if (greeting.isEmpty()) print("No greeting resource");
        else print(greeting);

        HashedString key("greeting");
        HashedString other = key;
        if (key == other) print("Same key: " + key.getString());

#if FLARIAL_DEBUG
        print("Debug build");
#endif
    }
}
```

## getEmbeddedData

```angelscript
string getEmbeddedData(const string &in name)
```

Returns the text of a file that your plugin lists in the `resources` section of `meta.json`. The section maps a name to a file path inside the plugin folder. Pass the name, not the file path.

- An unknown name returns an empty string.
- Each plugin sees only its own resources.
- Files are read when the plugin loads. A missing file, or a file outside the plugin folder, stops the plugin from loading.
- Each file may be up to 4 MiB.

## Preprocessor

Only two preprocessor directives work: `#if` and `#endif`.

```angelscript
#if NAME
...
#endif
```

Code between the lines is compiled only when `NAME` is defined. Flarial defines `FLARIAL_DEBUG` in debug builds. Release builds do not define it, so do not rely on it for behaviour that players need.

There is no `#else` and no `#define`.

## Not available

- `#include` is rejected. The compile error reads `#include "<name>" is not supported`.
- There are no dictionary, `any`, date and time, file, socket or generic handle types.
- There are no functions to read or write arbitrary files, or to make arbitrary network requests. Use the storage page for saved data, `getEmbeddedData` for files in your plugin folder, and the network pages for game data.
- The `string` type has no case-changing functions and no trimming function.
- The math functions are the ones on the [math](math.md) page.
