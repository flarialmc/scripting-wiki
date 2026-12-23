# Storage

Storage keeps records that your plugin saves and reads back later, including after the game restarts. A record is a
small set of named values with a scope, such as one world. This page covers `scriptStore`, `StoreCollection`,
`StoreRecord`, where the data is kept, the limits, and when it is written to disk.

### Overview

- Your plugin can open any number of collections. Each collection has its own name and its own file.
- A collection holds records. Each record has an `id`, a `scope` and any number of named fields.
- `scriptStore` always opens a collection in the calling plugin's own folder. You cannot name another plugin's folder.
- Scripts get copies of records. Changing a copy does nothing until you call `update` or `insert`.

Use `scriptStore` to open a collection. Check the result before you use it:

```angelscript
StoreCollection@ scriptStore(const string &in name)
```

- `name` must match `[a-z][a-z0-9_]{0,31}`: a lowercase letter first, then lowercase letters, digits or underscores, up
  to 32 characters.
- Returns a handle, or `null` when the name is not valid or when no plugin is calling.
- Opening the same name again gives the same stored data.

### Where data is kept

Each plugin has its own folder inside the Flarial data folder, next to the `plugins` folder:

```
<Flarial data folder>/script-store/<plugin>/<collection>.json
```

- `<plugin>` is the plugin's id, converted to a folder name. The id is the `id` from its metadata, or the plugin name
  when there is no id. Letters are made lowercase. Any character other than `a-z`, `0-9` or `_` becomes `-`, runs of
  `-` become one `-`, and the name is cut to 32 bytes. An id with no usable characters cannot open a collection.
- Two plugins whose ids turn into the same folder name share the same files.

Each file is a single JSON document. Do not edit it while the game is running. The game keeps the data in memory and
overwrites the file on its next write.

#### When data is written

Changes are kept in memory at once. They are written to disk:

- on a game tick after a change, at most once per second;
- when you leave a world;
- when you call `flush()`;
- when plugins reload and when Flarial shuts down.

If a write fails, the data stays in memory. The game tries again no sooner than 5 seconds later. `flush()` returns
`false` in that case. Changes made after the last write are lost if the game crashes before the next write.

#### Damaged files

When a collection file is opened and it cannot be read, is not valid JSON, has an unknown version, has a record outside
the limits below, or is larger than 4 MiB, the game renames it to `<collection>.json.corrupt-<unix seconds>` in the same
folder. The collection then starts empty. If the rename fails, `available()` returns `false`, and the file is not
overwritten.

### Limits

| Item | Limit |
|---|---|
| Collection name | 1 to 32 characters: `[a-z][a-z0-9_]{0,31}` |
| Scope | 1 to 128 bytes, no NUL character |
| Field name | 1 to 32 characters: `[a-z][a-z0-9_]{0,31}`, unique within a record |
| Fields per record | 16 |
| String field value | 0 to 256 bytes, no NUL character |
| Float field value | Must be finite (not NaN or infinity) |
| Records per collection | 10,000 |
| File size | 4 MiB for the whole file, including the file's own wrapper |

`insert` and `update` check these limits. Setters do not check them, so you can set a field that breaks a limit. The
insert or update that saves the record then fails.

### `StoreCollection`

A handle to one collection. It stays valid until plugins reload or Flarial shuts down (see
[Stale handles](#stale-handles)).

#### `available`

```angelscript
bool available() const
```

Returns `true` when the collection can be used. Returns `false` when the file could not be set aside after it was found
damaged, or when the handle is stale. Check it before you rely on the other methods.

#### `insert`

```angelscript
string insert(const StoreRecord &in record)
```

Saves a new record and returns its id. The id is a decimal number such as `"1"` or `"2"`. Ids count up and are never
reused, even after `remove`.

- The `id` of `record` is ignored. The new id is set on the saved copy only. To keep it on your copy, assign it:
  `record.id = visits.insert(record);`
- Returns an empty string when the collection is not available, the record breaks a limit, the collection already has
  10,000 records, or the file would be larger than 4 MiB.

#### `update`

```angelscript
bool update(const StoreRecord &in record)
```

Replaces the saved record that has the same `id` as `record`. The whole record is replaced. A field you leave out is
removed.

- Returns `false` when the `id` is not in the collection, when `scope` differs from the saved scope, when a limit would
  be broken, or when the file would be larger than 4 MiB. Nothing changes when it returns `false`.

#### `remove`

```angelscript
bool remove(const string &in id)
```

Deletes the record with this id. Returns `false` when no record has that id or the collection is not available.

#### `find`

```angelscript
bool find(const string &in id, StoreRecord &out record) const
```

Looks up a record by id. Returns `true` and copies the record into `record` when it is found. Returns `false` and leaves
`record` unchanged when it is not found, or when the collection is not available.

#### `recordsIn`

```angelscript
array<StoreRecord>@ recordsIn(const string &in scope) const
```

Returns a new array of copies of every record whose `scope` equals `scope`. The records are in ascending id order. The
array is empty when nothing matches or the collection is not available. The scope match is exact.

Do not call `recordsIn` every frame. Each call copies every matching record. Call it when the data is needed, or on a
timer.

#### `countIn`

```angelscript
uint countIn(const string &in scope) const
```

Returns how many records have this scope. Returns `0` when the collection is not available.

#### `flush`

```angelscript
bool flush()
```

Writes all changes to disk now. Returns `true` when the data is on disk, including when nothing had changed. Returns
`false` when the write failed or the collection is not available.

### `StoreRecord`

A record is a value. Use it as a local variable:

```angelscript
StoreRecord record;
record.scope = "my_scope";
record.setString("name", "Home");
```

You get copies of records from `find` and `recordsIn`. Changing a copy has no effect on the saved record until you pass
it to `update`.

#### Properties

| Property | Type | Meaning |
|---|---|---|
| `id` | `string` | The id given by the collection. It is empty until the record is inserted or found. You can set it, but `update` and `find` use it to match records. |
| `scope` | `string` | The scope, 1 to 128 bytes. A record cannot be inserted with an empty scope. |

#### Field methods

Each field has a name and one of four types: `string`, `float`, `int` or `bool`.

| Method | Meaning |
|---|---|
| `bool hasField(const string &in name) const` | `true` when a field with this name exists, whatever its type. |
| `void setString(const string &in name, const string &in value)` | Sets a string field. |
| `void setFloat(const string &in name, float value)` | Sets a float field. |
| `void setInt(const string &in name, int value)` | Sets an int field. |
| `void setBool(const string &in name, bool value)` | Sets a bool field. |
| `string getString(const string &in name, const string &in fallback) const` | Returns the string field, or `fallback`. |
| `float getFloat(const string &in name, float fallback) const` | Returns the float field, or `fallback`. |
| `int getInt(const string &in name, int fallback) const` | Returns the int field, or `fallback`. |
| `bool getBool(const string &in name, bool fallback) const` | Returns the bool field, or `fallback`. |

- A setter replaces the field if it exists, and its type changes to the type you set. A new name adds a field.
- A getter returns `fallback` when the field is missing or has a different type. An int field is not read by
  `getFloat`, for example.

### Scope

The scope groups records. Choose one that matches what the records belong to. A common choice is the current world:
`currentWorldIdentity()` (see [world.md](world.md)) gives a `worldId` and a `dimensionName`. Combine them into one
string, and use that string as the scope in `insert`, `recordsIn` and `countIn`.

Records with other scopes are kept in the same collection but are not returned by `recordsIn` for your scope.

### Stale handles

A plugin reload drops every collection and gives the plugin new ones. A handle you kept before the reload is stale:
`available()` returns `false`, `insert` returns an empty string, `update` and `remove` return `false`, `find` returns
`false`, `recordsIn` returns an empty array, `countIn` returns `0`, and `flush` returns `false`.

After a reload, call `scriptStore` again to get a current handle. It returns the same stored data.

### Example

This module counts how many times you have joined each world. It keeps the count in a collection named
`world_visits`, with the world and dimension as the scope.

```angelscript
[module "Storage Visit Counter Example"]
[description "Counts how many times you have joined each world"]
[category "Misc"]
class StorageVisitCounterExample {
    string mCountedScope;

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!inWorld()) {
            mCountedScope = "";
            return;
        }
        const WorldIdentitySnapshot world = currentWorldIdentity();
        if (!world.valid || world.worldId == "") return;
        const string scope = world.worldId + "|" + world.dimensionName;
        if (scope == mCountedScope) return;
        mCountedScope = scope;

        StoreCollection@ visits = scriptStore("world_visits");
        if (visits is null || !visits.available()) return;

        array<StoreRecord>@ existing = visits.recordsIn(scope);
        if (existing.length() == 0) {
            StoreRecord record;
            record.scope = scope;
            record.setInt("count", 1);
            if (visits.insert(record) == "") print("Could not save the visit");
            return;
        }

        StoreRecord record = existing[0];
        record.setInt("count", record.getInt("count", 0) + 1);
        if (!visits.update(record)) print("Could not save the visit");
    }
}
```
