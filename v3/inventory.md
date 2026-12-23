# Inventory

This page covers the local player's items: reading the hotbar, main inventory, offhand and armour, counting items, walking every stack, and reading the slot under the cursor in an open container. It also covers the events for dropping and picking up items and for container screen ticks. Read [Events](events.md) first for how listeners work.

## Slot numbers

Player inventory slots use one numbering for all functions that take a slot.

| Slot | Where |
| --- | --- |
| 0 to 8 | Hotbar. The selected slot is also in this range. |
| 9 to 35 | Main inventory (27 slots). |
| 36 | Offhand. Only some functions reach it. |

Armour slots run from 0 to 3. The built-in Pitch Display module reads slot 1 to check for an elytra, which is worn in the chest slot.

Every function returns an empty result when no world is open, when the local player is not available, or when the slot is out of range. An empty `ItemStackSnapshot` has `present` set to `false`.

## Types

### `ItemStackSnapshot`

```angelscript
class ItemStackSnapshot
```

A copy of one item stack at the moment you asked for it. It does not update, and changing it does not change the game. Get one from `getInventoryItem`, `getSelectedItem`, `getOffhandItem`, `getArmorItem` or `containerSlotItem`. Create an empty one with `ItemStackSnapshot()`.

| Property | Type | Meaning |
| --- | --- | --- |
| `present` | `bool` | `true` when the stack holds an item. `false` for an empty slot or when the item cannot be read. |
| `identifier` | `string` | Full item ID with its namespace, for example `minecraft:diamond_sword`. Empty when `present` is `false`. |
| `name` | `string` | The item ID without its namespace, for example `diamond_sword`. |
| `count` | `int` | Number of items in the stack. `0` when `present` is `false`. |
| `hasDurability` | `bool` | `true` for items that wear out. |
| `damage` | `int` | Damage the item has taken. `0` when `hasDurability` is `false`. |
| `maxDamage` | `int` | Damage at which the item breaks. `0` for items without durability. |

Remaining durability is `maxDamage - damage` when `hasDurability` is `true`.

Stacks with an empty ID, an ID longer than 128 bytes, or a count of 0 come back as `present = false`.

## Reading items

### `getInventoryItem`

```angelscript
ItemStackSnapshot getInventoryItem(int slot)
```

Returns the stack in a player inventory slot.

- `slot`: `0` to `35`. Any other value returns an empty snapshot. Slot `36` (offhand) is not accepted here; use `getOffhandItem`.

### `getSelectedInventorySlot`

```angelscript
int getSelectedInventorySlot()
```

Returns the hotbar slot the player has selected, `0` to `8`. Returns `-1` when no world is open or the selected slot is not in the hotbar.

### `getSelectedItem`

```angelscript
ItemStackSnapshot getSelectedItem()
```

Returns the stack in the selected hotbar slot. Returns an empty snapshot in the same cases as `getSelectedInventorySlot` returns `-1`.

### `getOffhandItem`

```angelscript
ItemStackSnapshot getOffhandItem()
```

Returns the stack in the offhand. Returns an empty snapshot when no world is open.

### `getArmorItem`

```angelscript
ItemStackSnapshot getArmorItem(int slot)
```

Returns one armour piece.

- `slot`: `0` to `3`. Any other value returns an empty snapshot.

### `countInventoryItems`

```angelscript
int countInventoryItems(const string &in name, bool includeOffhand)
```

Counts how many items of one type the player carries. It adds up the count of every matching stack in the hotbar and main inventory.

- `name`: an item ID, with or without its namespace. `"totem_of_undying"` and `"minecraft:totem_of_undying"` match the same items. Any namespace matches the short name. An empty name returns `0`.
- `includeOffhand`: when `true`, the offhand is counted too.
- Returns the total count. Returns `0` when no world is open or the inventory is not available.

### `countInventoryStacks`

```angelscript
int countInventoryStacks(const string &in name, bool includeOffhand)
```

Same as `countInventoryItems`, but counts stacks (slots) instead of items. Two stacks of 16 and one stack of 3 count as `3`.

### `inventoryDropSlotMatches`

```angelscript
bool inventoryDropSlotMatches(int slot, bool toolsOnly)
```

Tells you whether a slot holds something the player is about to drop.

- `slot`: `0` to `36`, using the slot numbers above. Any other value returns `false`.
- `toolsOnly`: when `true`, only items with durability count. Items without durability return `false`.
- Returns `true` when the slot holds an item (and, with `toolsOnly`, when that item has durability). Returns `false` when there is no world, no local player, or the slot is empty.

### `forEachInventoryItem`

```angelscript
bool forEachInventoryItem(inventoryItemCallback@ callback)
```

Calls your callback once for each non-empty stack in the hotbar, main inventory and offhand. It visits up to 37 slots in order, so one item type can appear several times.

- `callback`: a handle to a function with the signature below. Build it with `inventoryItemCallback(...)`.
- The callback receives the full item ID and the stack count. It does not receive a slot number.
- Returns `true` when every slot was visited. Returns `false` when no world is open, the local player is not available, or the world or player changed during the walk. Callbacks that already ran are not undone.

```angelscript
funcdef void inventoryItemCallback(string identifier, int count)
```

```angelscript
[module "Inventory Walk Example"]
[description "Prints every item type the player carries, once per stack."]
[category "Misc"]
class InventoryWalkExample {
    [setting "Enabled"]
    [description "Prints the item stacks once per second while in a world."]
    bool enabled = true;

    double nextWalk = 0.0;

    void collectStack(string identifier, int count) {
        print("Stack: " + identifier + " x " + count);
    }

    [onEvent]
    void onTick(ClientTickEvent@) {
        if (!enabled || !inWorld()) return;
        const double now = monotonicSeconds();
        if (now < nextWalk) return;
        nextWalk = now + 1.0;
        forEachInventoryItem(inventoryItemCallback(this.collectStack));
    }
}
```

### `containerSlotItem`

```angelscript
ItemStackSnapshot containerSlotItem(const string &in collection, int index)
```

Returns the stack in a slot of the container screen that is open right now. It only works while a container tick event is being handled: inside a `ContainerInventoryTickEvent` or `ContainerScreenTickEvent` listener. Anywhere else it returns an empty snapshot.

- `collection`: the collection name from `ContainerScreenTickEvent.collectionName`, for example `hotbar_items`, `inventory_items`, `offhand_items` or `container_items`. Empty names, names over 128 bytes and names containing `search` return an empty snapshot.
- `index`: the slot index inside that collection, from `ContainerScreenTickEvent.hoveredIndex`. Negative values and indexes outside the container return an empty snapshot.

## Events

None of these events lets you change the game. Their fields are read only.

### `LocalItemDroppedEvent`

Tells you the local player dropped an item stack.

**When it fires:** after the game accepts a drop by the local player. It does not fire when the drop is refused, and it does not fire for other players. It fires once per drop. The count is the number of items in the stack the game dropped.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `identifier` | `string` | Full item ID, for example `minecraft:cobblestone`. |
| `count` | `int` | Number of items in the dropped stack. Always more than `0`. |

**What you can change:** nothing. The fields are read only.

```angelscript
[module "Inventory Drop Example"]
[description "Prints the item the player drops."]
[category "Misc"]
class InventoryDropExample {
    [onEvent]
    void onDrop(LocalItemDroppedEvent@ event) {
        print("Dropped " + event.count + " x " + event.identifier);
    }
}
```

### `LocalItemPickupEvent`

Tells you the local player picked up an item.

**When it fires:** when the game tells the client that the local player collected an item entity that the client knows about. The event fires before the game adds the item to the inventory, so the inventory may not have changed yet when your listener runs. If the item entity is not known to the client, no event fires.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `identifier` | `string` | Full item ID of the picked-up item, for example `minecraft:arrow`. Always set when the event fires. |

The event has no count. Each pickup is one event.

**What you can change:** nothing. The field is read only.

```angelscript
[module "Inventory Pickup Example"]
[description "Prints the name of each item the player picks up."]
[category "Misc"]
class InventoryPickupExample {
    [onEvent]
    void onPickup(LocalItemPickupEvent@ event) {
        print("Picked up " + event.identifier);
    }
}
```

### `ContainerInventoryTickEvent`

Fires every time the game ticks an open container screen in a world. Container screens include the player inventory, chests, furnaces and shulker boxes.

**When it fires:** once per tick of the open screen, while a world is open. It fires repeatedly while a screen stays open, so keep listeners cheap.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `playerSlot` | `int` | The player inventory slot under the cursor, using the slot numbers above: `0` to `8` for the hotbar, `9` to `35` for the main inventory, `36` for the offhand. `-1` when the cursor is not on a player inventory slot, for example over a chest. |

**What you can change:** nothing. `playerSlot` is read only.

Use `ContainerScreenTickEvent` when you also need the chest or furnace slot.

```angelscript
[module "Inventory Slot Example"]
[description "Prints the player inventory slot under the cursor when it changes."]
[category "Misc"]
class InventorySlotExample {
    int lastSlot = -2;

    [onEvent]
    void onContainerTick(ContainerInventoryTickEvent@ event) {
        if (event.playerSlot == lastSlot) return;
        lastSlot = event.playerSlot;
        print("Hovered player slot: " + lastSlot);
    }
}
```

### `ContainerScreenTickEvent`

Fires every time the game ticks an open container screen, after `ContainerInventoryTickEvent`. It tells you which slot is under the cursor. Use it with `containerSlotItem`.

**When it fires:** once per tick of the open screen, while a world is open. `ContainerInventoryTickEvent` always fires first.

**What you can read**

| Property | Type | Meaning |
| --- | --- | --- |
| `collectionName` | `string` | Collection of the hovered slot, for example `hotbar_items`, `inventory_items`, `offhand_items` or `container_items`. Empty when nothing is hovered. |
| `hoveredIndex` | `int` | Index of the hovered slot inside its collection. `-1` when nothing is hovered. |
| `sceneName` | `string` | Name of the top screen. See [Screens](screens.md). |

**What you can change:** nothing. All fields are read-only.

```angelscript
[module "Inventory Container Example"]
[description "Prints the item under the cursor in an open container."]
[category "Misc"]
class InventoryContainerExample {
    [onEvent]
    void onScreenTick(ContainerScreenTickEvent@ event) {
        if (event.hoveredIndex < 0) return;
        const ItemStackSnapshot item = containerSlotItem(event.collectionName, event.hoveredIndex);
        if (item.present) print("Hovering " + item.identifier + " x " + item.count);
    }
}
```

## Patterns

- Read a snapshot once per tick and keep the copy. Do not keep an `ItemStackSnapshot` from a previous tick and expect it to update.
- Compare `count` values to see changes. The item events above give you the item ID, not the new total.
- Test `present` before you read `name`, `count` or durability.
- For durability warnings, use `hasDurability` first, then `maxDamage - damage`.
