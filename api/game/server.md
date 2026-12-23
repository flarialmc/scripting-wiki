---
search: false
---

::: warning Legacy Lua documentation
For Flarial V3, see [Getting started with AngelScript](/v3/getting-started).
:::

# `server` class



## `server.ip`
```lua
function server.ip() end
```
Returns the IP of the server you connected to.  
Returns "none" or "world" if you aren't connected to a server.

#### Returns
- string: The current server IP.

## `server.port`
```lua
function server.port() end
```
Returns the Port of the server you connected to.  
Returns 0 if you aren't connected to a server.

#### Returns
- string: The current server Port.

## `server.ping`
```lua
function server.ping() end
```
Returns the ping of the server you are connected to.

#### Returns
- number: the current ping.

Reference: [server.lua](https://github.com/flarialmc/scripting-wiki/tree/main/autocomplete/game/server.lua)