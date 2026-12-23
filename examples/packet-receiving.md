---
search: false
---

::: warning Legacy Lua documentation
For Flarial V3, see [Getting started with AngelScript](/v3/getting-started).
:::

# Packet receiving
Gives example of reading packets

```lua
function onEnable()
    Notify("enabled")
end

function onDisable()
    Notify("disabled")
end

onEvent(EventType.onPacketReceiveEvent, function(packet, id)
    if id == MinecraftPacketIds.Text then
        Notify(TextPacket.getPacket(packet).message)
    end
end)
```

Canceling packet

```lua
function onEnable()
    Notify("enabled")
end

function onDisable()
    Notify("disabled")
end

onEvent(EventType.onPacketReceiveEvent, function(packet, id)
    if id == MinecraftPacketIds.Text then
        Notify(TextPacket.getPacket(packet).message)
        return true
    end
end)
```
