# Maps and sets

`map<K, V>` stores values under keys. `set<T>` stores unique values. Use them to count things, remember which items you have seen, or look up data by a key.

Entries are not kept in any particular order. To go through them, take a copy of the keys or values with `keys()` or `values()`.

## Declaring

```angelscript
map<string, int> counts;
map<string, string> labels;
map<int, string> names;
set<string> seen;
set<IVec3> blocks;
```

Both types start empty. The key type and value type are fixed when you declare the variable. Use the same types on both sides when you copy or assign one container to another.

## Key types

A key can be:

- `bool`, `int8`, `uint8`, `int16`, `uint16`, `int`, `uint`, `int64`, `uint64`, `float` or `double`.
- An enum value.
- `string`.
- `Vec3` or `IVec3`.
- A script class that has the two methods listed under [Script class keys](#script-class-keys).

Anything else is rejected when the script compiles. This includes handles (`Foo@`), arrays, and other math types such as `Vec2`.

### Float and vector keys

- Equality is exact. Two values match only when every component is equal.
- `0.0` and `-0.0` are the same key.
- A key with a NaN component raises a script exception on every call that uses it: `set`, `get`, `contains`, `erase`, `insert`. The message is `NaN map/set keys are unsupported` for a float or double, and `NaN Vec3 map/set keys are unsupported` for a `Vec3`.
- Use `IVec3` for block positions. Use `Vec3` only for exact values you have stored yourself.

### Script class keys

A script class can be a key when it has these two methods:

```angelscript
uint64 hash() const;               // or: uint hash() const;
bool opEquals(const T &in other) const;
```

- `hash()` returns a number for the key. Equal keys must return equal numbers. Two different keys may return the same number; the container still tells them apart with `opEquals`.
- `opEquals` returns true when the two keys are the same.
- The key is copied when it is stored. Changing your original object afterwards does not change the stored key. Handle members inside the key still point to the same objects.
- Do not use the same container inside `hash()` or `opEquals`. See [Errors](#errors).

```angelscript
class ContainersRegionKey {
    int id;

    ContainersRegionKey(int value) {
        id = value;
    }

    uint64 hash() const {
        uint64 result = id;
        return result;
    }

    bool opEquals(const ContainersRegionKey &in other) const {
        return id == other.id;
    }
}

[module "Containers Region Example"]
[description "Stores named regions using a script class as the key"]
[category "Misc"]
class ContainersRegionExample {
    bool done = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (done || !inWorld()) return;
        done = true;

        map<ContainersRegionKey, string> regions;
        regions.set(ContainersRegionKey(7), "Spawn");

        string name;
        if (regions.get(ContainersRegionKey(7), name)) print(name);
        if (!regions.contains(ContainersRegionKey(8))) print("No region 8");
    }
}
```

## Values

A value can be any type except `void`.

- Numbers, `bool`, enum values and `string` are copied.
- Object values written without `@` are copied. Changing the original afterwards does not change the stored value. The object type must support copying.
- Handles (`Foo@`) are stored as references. The container keeps the object alive while it holds the handle, and changes to the object are visible through every handle.

## `map<K, V>` methods

### `set`

```angelscript
void set(const K &in key, const V &in value);
```

Stores `value` under `key`. If the key already exists, its value is replaced. Does not return anything.

### `get`

```angelscript
bool get(const K &in key, V &out value) const;
```

Returns true and sets `value` when the key exists. Returns false when it does not. Read `value` only when the result is true.

```angelscript
int steps = 0;
if (counts.get("steps", steps)) print("Found steps");
```

### `contains`

```angelscript
bool contains(const K &in key) const;
```

Returns true when the key exists.

### `erase`

```angelscript
bool erase(const K &in key);
```

Removes the key and its value. Returns true when the key existed, false when it did not.

### `clear`

```angelscript
void clear();
```

Removes every entry.

### `size` and `length`

```angelscript
uint size() const;
uint length() const;
```

Both return the number of entries. They are the same method.

### `empty`

```angelscript
bool empty() const;
```

Returns true when there are no entries.

### `reserve`

```angelscript
void reserve(uint count);
```

Prepares space for `count` entries when you are about to add many at once. It does not add entries and does not change `size()`.

### `keys`

```angelscript
array<K>@ keys() const;
```

Returns a new array with a copy of every key. Declare a variable of type `array<K>@` to receive it:

```angelscript
array<string>@ names = counts.keys();
```

Changing the map after you get the array does not change the array. You can change the map while you loop over the array.

### `values`

```angelscript
array<V>@ values() const;
```

Returns a new array with a copy of every value. For handle values, the array holds references to the same objects.

When the map does not change between the two calls, `keys()[i]` and `values()[i]` belong to the same entry.

### Assignment

```angelscript
map<K, V>& opAssign(const map<K, V> &in other);
```

`copy = source;` replaces every entry in `copy` with copies of the entries in `source`. Assigning a container to itself does nothing.

A new map made from another one, such as `map<string, int> copy = counts;`, starts with copies of the entries too.

## `set<T>` methods

### `insert`

```angelscript
bool insert(const T &in value);
```

Adds `value`. Returns true when it was added, false when it was already in the set. An existing entry is not changed.

```angelscript
if (seen.insert("Alex")) print("First time");
```

### `contains`

```angelscript
bool contains(const T &in value) const;
```

Returns true when the value is in the set.

### `erase`

```angelscript
bool erase(const T &in value);
```

Removes the value. Returns true when it was in the set.

### `clear`

```angelscript
void clear();
```

Removes every value.

### `size` and `length`

```angelscript
uint size() const;
uint length() const;
```

Both return the number of values. They are the same method.

### `empty`

```angelscript
bool empty() const;
```

Returns true when the set has no values.

### `reserve`

```angelscript
void reserve(uint count);
```

Prepares space for `count` values when you are about to add many at once. It does not add values.

### `values`

```angelscript
array<T>@ values() const;
```

Returns a new array with a copy of every value. Changing the set afterwards does not change the array.

### Assignment

```angelscript
set<T>& opAssign(const set<T> &in other);
```

`copy = source;` replaces every value in `copy` with the values of `source`. A new set made from another one, such as `set<string> copy = seen;`, starts with the same values.

## Iteration

There is no `foreach` loop for maps or sets. Take an array with `keys()` or `values()` and loop over that:

```angelscript
array<string>@ names = counts.keys();
for (uint i = 0; i < names.length(); i++) {
    print("Key " + names[i]);
}
```

Use `keys()` to visit every entry. Use `values()` when you only need the values.

There is no `[]` operator on a map. Use `get` to read a value.

## Example

A complete module that counts names and remembers which ones were seen:

```angelscript
[module "Containers Counter Example"]
[description "Counts entries in a map and checks a set once the player is in a world"]
[category "Misc"]
class ContainersCounterExample {
    bool done = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (done || !inWorld()) return;
        done = true;

        map<string, int> counts;
        counts.reserve(8);
        counts.set("steps", 3);
        counts.set("jumps", 1);
        counts.set("steps", 4);

        int steps = 0;
        if (counts.get("steps", steps) && steps == 4) print("Steps were replaced");
        if (!counts.contains("missing")) print("Missing key not found");
        if (counts.erase("jumps")) print("Removed jumps");

        set<string> seen;
        if (seen.insert("Alex")) print("First visit");
        if (!seen.insert("Alex")) print("Already seen");

        array<string>@ names = counts.keys();
        for (uint i = 0; i < names.length(); i++) {
            print("Key " + names[i]);
        }
    }
}
```

## Errors

When a call cannot work, the script raises an exception with a message. The running function stops at that point. See [Language](language.md) for how script exceptions behave.

| Situation | Message |
| --- | --- |
| A float or double key with a NaN value | `NaN map/set keys are unsupported` |
| A `Vec3` key with a NaN component | `NaN Vec3 map/set keys are unsupported` |
| A script class key whose `hash()` or `opEquals` raises an exception | `map/set key hash() failed` or `map/set key opEquals() failed`, followed by the original message |
| A call on the same map or set while another call on it is running, such as from inside a key's `hash()` or `opEquals` | `reentrant access to the same map/set during a container operation` or `reentrant map/set key callback on the same container` |
| An object value that cannot be copied | `map/set cannot copy this object value` |

These are compile errors, so the script does not run:

- A handle used as a key (`map<Foo@, int>`).
- A key type that is not on the list in [Key types](#key-types).
- A `map<K, V>` whose value type is `void`, or a `set<T>` or `map<K, V>` with the wrong number of type arguments.
- A script class key that does not have both methods.

## Copies and garbage collection

- Copies are independent. Changing one container does not change another.
- The container and the objects it holds are cleaned up by the scripting engine. You do not need to free them.
- Containers can hold references to objects that refer back to the container. The engine handles those cycles.
