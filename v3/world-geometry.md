# World geometry

This page explains how a script draws its own triangles, lines and camera-facing ribbons in the game world. It covers the value types, the objects that keep geometry between frames, and the draw calls on a `Transaction`. Read [drawing.md](drawing.md) first for `inWorldTransaction`, the `Transaction` type and `viewportSize`.

## Overview

There are four ways to draw geometry. Pick the one that fits how often the shape changes.

| Way | Types | Kept between frames | Use it for |
| --- | --- | --- | --- |
| Plain geometry | `array<WorldVertex>`, `array<uint>` | No. Send the data again each call. | Small shapes that change every frame |
| Mesh | `WorldMesh@` | Yes, until you send new data | Shapes that stay the same across frames |
| Ribbon | `WorldRibbonMesh@`, `array<WorldRibbonLine>` | Yes, until you send new lines | Lines of a set width that face the camera |
| Ribbon batch | `WorldRibbonBatchMesh@`, `array<WorldRibbonInstance>` | Yes, until you send a new template | Many copies of one set of lines, each with its own transform and colour |

All positions are world coordinates, the same numbers as `Actor` positions (see [actors.md](actors.md)). Draw calls only work inside an `inWorldTransaction` callback, or inside the `RenderOutlineSelectionEvent` described at the end of this page. Check `inWorld()` first, because the callback is not called outside a world.

The `Transaction` handle is valid only while its callback runs. Keep the geometry handles, not the `Transaction`. Draws happen in the order you make them, and a mesh can be drawn more than once in the same callback.

## Creating objects

### `createWorldMesh`

```angelscript
WorldMesh@ createWorldMesh()
```

Returns a new, empty mesh. Create it once and keep it in a class member. The GPU data is freed when the last reference to the mesh is dropped.

### `createWorldRibbonMesh`

```angelscript
WorldRibbonMesh@ createWorldRibbonMesh()
```

Returns a new, empty ribbon mesh with the same lifetime rules as `WorldMesh`.

### `createWorldRibbonBatchMesh`

```angelscript
WorldRibbonBatchMesh@ createWorldRibbonBatchMesh()
```

Returns a new, empty ribbon batch mesh with the same lifetime rules as `WorldMesh`.

## Mesh and ribbon objects

These handles have no properties or methods of their own. You pass them to the draw calls on `Transaction`.

### `WorldMesh`

Holds the vertices and indices from the last accepted `drawMeshGeometry` or `drawMeshGradientGeometry` call. `drawCachedMesh` and `drawCachedGradientMesh` draw that data again without new arrays.

- A rejected upload keeps the data from the previous accepted upload.
- An empty upload clears the mesh and returns `true`. Nothing is drawn.

### `WorldRibbonMesh`

Holds the lines from the last accepted `drawRibbonMesh` call. `drawCachedRibbonMesh` draws those lines again with a new style.

- An empty line list clears the mesh and returns `true`. A later `drawCachedRibbonMesh` then returns `false`.

### `WorldRibbonBatchMesh`

Holds one template of lines from the last accepted `drawRibbonBatch` call. `drawCachedRibbonBatch` draws the template again for a new list of instances.

## Value types

Create a value by declaring it, then set its properties. Use the constructor only where one is listed.

### `WorldVertex`

Constructor: `WorldVertex(Vec3 position, Vec4 color)`. The gradient is set to zero.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `position` | `Vec3` | `(0, 0, 0)` | World position. Each axis must be finite and between -33,554,432 and 33,554,432. |
| `color` | `Vec4` | `(1, 1, 1, 1)` | RGBA. Each channel is clamped to 0 to 1. Must be finite. |
| `gradient` | `Vec4` | `(0, 0, 0, 0)` | Gradient data. Used only by gradient draws. See [Gradient data](#gradient-data). |

### `WorldDrawStyle`

How a draw is rendered. Used by every draw call.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `depthTest` | `bool` | `true` | Hide the geometry behind solid world blocks and entities. |
| `depthWrite` | `bool` | `false` | Later geometry is hidden behind this one. |
| `alphaBlend` | `bool` | `true` | Blend the geometry over the scene using its alpha. |
| `cullBack` | `bool` | `false` | Skip the back side of triangles. Ribbon draws reject `true`. |
| `lineList` | `bool` | `false` | Read indices in pairs as separate lines. Otherwise indices form triangles. Ribbon draws reject `true`. |
| `color` | `Vec4` | `(1, 1, 1, 1)` | Multiplies every colour in the draw. Clamped to 0 to 1. Must be finite. |

### `WorldGradientStyle`

The colour palette for gradient draws. Used with `drawGradientGeometry`, `drawMeshGradientGeometry`, `drawCachedGradientMesh`, and every ribbon draw.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `colorCount` | `uint` | `2` | How many palette entries are used, from 2 to 8. Other values reject the draw. |
| `phase` | `float` | `0` | Moves the palette. Only the fractional part counts, so `1.25` acts as `0.25`. Must be finite. |
| `frequency` | `float` | `1` | How many palette cycles fit across progress 0 to 1. Must be between 0.5 and 5. |
| `rightToLeft` | `bool` | `false` | Reverses the direction the palette moves as `phase` changes. |

Method:

```angelscript
bool setColor(uint index, Vec4 color)
```

Sets palette entry `index`, from 0 to 7. The colour is clamped to 0 to 1. Returns `false` and changes nothing if `index` is 8 or more, or if a channel is not finite. All palette entries start white.

### `WorldRibbonLine`

One line for a ribbon. Endpoints are in the ribbon's local space. The style's `localToWorld` moves them into the world.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `start` | `Vec3` | `(0, 0, 0)` | First endpoint. |
| `end` | `Vec3` | `(0, 0, 0)` | Second endpoint. |
| `colorGroup` | `uint` | `0` | Colour group, from 0 to 3. Selects a colour in `WorldRibbonStyle`. Values of 4 or more reject the draw. |

The two endpoints must be more than 0.0001 apart in local space. One shorter line rejects the whole draw.

### `WorldRibbonStyle`

Settings shared by every line in a ribbon draw. The batch draw uses some of these fields and ignores others, listed below.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `localToWorld` | `Matrix` | identity | Moves the line endpoints into the world. |
| `renderOrigin` | `Vec3` | `(0, 0, 0)` | The camera position. Set it from `Transaction.renderOrigin` so each band faces the camera. |
| `halfWidth` | `float` | `0.01` | Half the band width, in world units. Must be above 0 and no more than 33,554,432. |
| `progressAxis` | `Vec3` | `(1, 0, 0)` | Direction the colour progress follows. Must not be zero. |
| `progressMinimum` | `float` | `0` | Progress is 0 at this value along the axis. |
| `progressRange` | `float` | `1` | Distance along the axis from 0 to 1 progress. Must be above 0. |
| `screenMinimum` | `float` | `0` | Used only when `screenBounds` is `true`. The screen X, in pixels, where progress is 0. |
| `screenRange` | `float` | `0` | Used only when `screenBounds` is `true`. Pixels from progress 0 to 1. Must not be negative. Values of 0.001 or less turn screen mode off, and the axis is used instead. |
| `viewportWidth` | `float` | `0` | Screen width in pixels. Must be above 0 when `screenBounds` is `true`. Use `viewportSize().x`. |
| `totalSegments` | `uint` | `1` | Colour steps along each gradient line, from 1 to 64. |
| `gradientGroupMask` | `uint` | `0` | Bit `n` set means colour group `n` uses the palette. Values from 0 to 15. |
| `gradientPerLine` | `bool` | `false` | Each line runs the whole palette from its start to its end. The axis and screen mode are ignored. |
| `screenBounds` | `bool` | `false` | Progress comes from the screen X of each endpoint, not from the axis. |

Method:

```angelscript
bool setColor(uint index, Vec4 color)
```

Sets the colour of group `index`, from 0 to 3. The colour is clamped to 0 to 1. Returns `false` and changes nothing if `index` is 4 or more, or if a channel is not finite. Every group starts as `(0, 0, 0, 0)`, which is invisible. Set each group that a line uses, unless the group is in `gradientGroupMask`.

The batch draw ignores the style's `halfWidth`, `progressMinimum`, `progressRange`, `screenMinimum`, `screenRange` and `screenBounds`. Each instance supplies those itself.

### `WorldRibbonInstance`

One copy of the batch template. Each copy uses the shared `WorldRibbonStyle`, then its own values.

| Property | Type | Default | Meaning |
| --- | --- | --- | --- |
| `localToWorld` | `Matrix` | identity | Transform for this copy. It is applied after the shared `localToWorld`. |
| `color` | `Vec4` | `(1, 1, 1, 1)` | Tint for this copy. It multiplies the group colours. Clamped to 0 to 1. Must be finite. |
| `halfWidth` | `float` | `0.01` | Half the band width for this copy, in world units. Same rules as the style. |
| `progressMinimum` | `float` | `0` | As in the style, for this copy. |
| `progressRange` | `float` | `1` | As in the style, for this copy. Must be above 0. |
| `screenMinimum` | `float` | `0` | As in the style, for this copy. |
| `screenRange` | `float` | `0` | As in the style, for this copy. |
| `screenBounds` | `bool` | `false` | As in the style, for this copy. |

### `WorldProjection`

The result of `projectWorld`.

| Property | Type | Meaning |
| --- | --- | --- |
| `valid` | `bool` | `true` when the point is in front of the camera and the screen size is known. |
| `screen` | `Vec2` | Position in pixels from the top-left corner of the screen. Only meaningful when `valid` is `true`. |

A valid result does not mean the point is on screen. Compare `screen` with `viewportSize()` to check that.

## Draw calls

All draw calls are methods of `Transaction`. Each returns `true` when the draw was accepted and queued. A `false` result means nothing was drawn and no stored data changed. The rules are in [Rejected input](#rejected-input).

### Plain geometry

```angelscript
bool drawGeometry(const array<WorldVertex> &in vertices, const array<uint> &in indices, const WorldDrawStyle &in style)
bool drawGradientGeometry(const array<WorldVertex> &in vertices, const array<uint> &in indices, const WorldDrawStyle &in style, const WorldGradientStyle &in gradient)
```

Draws the vertices once. Nothing is kept. If `indices` is empty, the vertices are drawn in order. With triangles, the index count must be a multiple of 3. With `lineList`, it must be a multiple of 2. With no indices, the vertex count follows the same rule.

### Meshes

```angelscript
bool drawMeshGeometry(WorldMesh@ mesh, const array<WorldVertex> &in vertices, const array<uint> &in indices, const WorldDrawStyle &in style)
bool drawMeshGradientGeometry(WorldMesh@ mesh, const array<WorldVertex> &in vertices, const array<uint> &in indices, const WorldDrawStyle &in style, const WorldGradientStyle &in gradient)
bool drawCachedMesh(WorldMesh@ mesh, const WorldDrawStyle &in style)
bool drawCachedGradientMesh(WorldMesh@ mesh, const WorldDrawStyle &in style, const WorldGradientStyle &in gradient)
```

The first two send new data to `mesh`, then draw it. The index rules are the same as for plain geometry. The last two draw the data already in `mesh` again.

- `drawCachedMesh` returns `false` if the mesh holds no data, or if its data came from a gradient upload.
- `drawCachedGradientMesh` returns `false` if the mesh holds no data, or if its data came from a plain upload.
- A `null` mesh returns `false`.

### Ribbons

```angelscript
bool drawRibbonMesh(WorldRibbonMesh@ mesh, const array<WorldRibbonLine> &in lines, const WorldDrawStyle &in style, const WorldRibbonStyle &in ribbon, const WorldGradientStyle &in gradient)
bool drawCachedRibbonMesh(WorldRibbonMesh@ mesh, const WorldDrawStyle &in style, const WorldRibbonStyle &in ribbon, const WorldGradientStyle &in gradient)
```

`drawRibbonMesh` sends the lines to `mesh`, then draws them. `drawCachedRibbonMesh` draws the stored lines with a new style. Its `false` result also covers an empty stored list.

Every ribbon draw checks its `WorldGradientStyle`, even when no colour group uses the palette. Keep `colorCount` between 2 and 8 and `frequency` between 0.5 and 5.

### Ribbon batches

```angelscript
bool drawRibbonBatch(WorldRibbonBatchMesh@ mesh, const array<WorldRibbonLine> &in lines, const array<WorldRibbonInstance> &in instances, const WorldDrawStyle &in style, const WorldRibbonStyle &in ribbon, const WorldGradientStyle &in gradient, uint finalLineCount = 0)
bool drawCachedRibbonBatch(WorldRibbonBatchMesh@ mesh, const array<WorldRibbonInstance> &in instances, const WorldDrawStyle &in style, const WorldRibbonStyle &in ribbon, const WorldGradientStyle &in gradient, uint finalLineCount = 0)
```

`lines` is the template: 1 to 64 lines, drawn once for each instance. `instances` is 1 to 256 entries. Each entry draws a copy of the template with its own transform, tint, width and progress.

`finalLineCount` limits the last copy to its first lines. `0` means all template lines. Values above the template size reject the draw.

The number of lines drawn is `(instances - 1) * templateLines + finalLines`. The budget counts all of them.

`drawCachedRibbonBatch` draws the template stored by the last accepted `drawRibbonBatch`. It returns `false` if nothing is stored.

### Projection

```angelscript
WorldProjection projectWorld(const Vec3 &in position) const
```

Converts a world position to screen pixels, using the same camera as the transaction. The result is invalid when:

- the position is not finite, or a coordinate is beyond 33,554,432;
- the point is at or behind the camera;
- the screen size is not known yet.

### Outline selection

`RenderOutlineSelectionEvent` has the same `drawGeometry(const array<WorldVertex> &in, const array<uint> &in, const WorldDrawStyle &in)` and `projectWorld(const Vec3 &in) const`. Both work only while `renderReady()` is `true`. The event is described in [hud.md](hud.md). Use it to draw over the block selection outline. Setting `cancel` stops the game's own outline.

## Gradient data

A plain vertex draw ignores `WorldVertex.gradient`. A gradient draw uses it:

| Component | Range | Meaning |
| --- | --- | --- |
| `gradient.x` | 0 to 1 | Position along a colour step. The palette changes across each step. |
| `gradient.y` | 0 to 1 | Palette progress at the start of the strip. |
| `gradient.z` | 0 to 1 | Palette progress at the end of the strip. |
| `gradient.w` | Whole number, 0 to 64 | Number of colour steps. `0` means a plain colour. |

Palette progress `p` gives the colour like this. The value `p * frequency`, plus or minus `phase`, is wrapped to 0 to 1. Colour entries sit evenly around that cycle, and the last entry blends back into the first. The palette colour is then multiplied by the vertex colour and by `WorldDrawStyle.color`.

## Ribbon colours and progress

Each line is drawn as a band `halfWidth` wide. The band turns to face the camera at `renderOrigin`. Each end is extended by `halfWidth` along the line.

Each colour group has two sources:

- If its bit is not in `gradientGroupMask`, the line is drawn with the group colour from `setColor`, multiplied by `WorldDrawStyle.color`. In a batch, the instance `color` multiplies it too.
- If its bit is set, the line is drawn with the palette. Progress is found for each endpoint, and the palette colours step between `totalSegments` steps.

Progress for an endpoint comes from one of these:

1. The axis. Progress is `(dot(point, progressAxis) - progressMinimum) / progressRange`, clamped to 0 to 1.
2. The screen. With `screenBounds`, `viewportWidth` above 0, and `screenRange` above 0.001, progress is `(screenX - screenMinimum) / screenRange`, clamped to 0 to 1. An endpoint behind the camera uses the axis instead.
3. Per line. With `gradientPerLine`, the line goes from progress 0 to 1, whatever the axis or screen mode says.

The number of colour steps on a line is `totalSegments` with `gradientPerLine`. Otherwise it is `totalSegments` times the progress covered by the line, rounded up, and at least 1.

## Limits

| Limit | Value |
| --- | --- |
| Vertices in one upload or draw | 65,536 |
| Indices in one upload or draw | 196,608 |
| Ribbon lines in one `drawRibbonMesh` | 16,384 |
| Batch template lines | 1 to 64 |
| Batch instances | 1 to 256 |
| Draws in one callback | 64 |
| Vertices in one callback | 262,144 |
| Indices in one callback | 262,144 |
| World coordinate magnitude | 33,554,432 |
| Colour steps (`totalSegments`) | 1 to 64 |
| Gradient colours (`colorCount`) | 2 to 8 |
| Gradient frequency | 0.5 to 5 |
| Colour groups | 0 to 3 |

Each ribbon line counts as 4 vertices and 6 indices toward the callback totals. Each copy in a batch counts the same way. The 64-draw limit counts each call once.

## Rejected input

A call returns `false` and draws nothing when:

- an array has a count that does not fit its topology (for example, 4 indices in a triangle list, which needs a multiple of 3);
- an index points past the end of the vertices;
- a number is not finite, or a position is beyond the coordinate limit;
- the call would go over a limit above;
- a ribbon style or gradient has a value outside its range;
- a ribbon has `lineList` or `cullBack` set;
- a ribbon line is shorter than 0.0001 in local space;
- the mesh or ribbon handle is `null`;
- the `Transaction` is no longer valid.

A rejected upload leaves the mesh's stored data unchanged. The error is not shown to the script, and no exception is raised.

If the game fails while preparing a draw, the call raises a script exception with the error text.

## Examples

### Plain triangle

```angelscript
[module "World Geometry Triangle Example"]
[description "Draws a small coloured triangle above the local player"]
[category "Visual"]
class WorldGeometryTriangleExample {
    [onEvent]
    void onRender(RenderEvent@) {
        if (!inWorld()) return;
        inWorldTransaction(renderTransactionCallback(this.drawTriangle), true);
    }

    void drawTriangle(Transaction@ t) {
        Actor player = getLocalPlayer();
        if (!player.isValid()) return;
        const Vec3 pos = player.renderPos();
        const float x = pos.x;
        const float y = pos.y + 2.5f;
        const float z = pos.z;

        array<WorldVertex> vertices;
        vertices.insertLast(WorldVertex(Vec3(x - 0.5f, y, z), Vec4(1.0f, 0.0f, 0.0f, 1.0f)));
        vertices.insertLast(WorldVertex(Vec3(x + 0.5f, y, z), Vec4(0.0f, 1.0f, 0.0f, 1.0f)));
        vertices.insertLast(WorldVertex(Vec3(x, y + 0.8f, z), Vec4(0.0f, 0.0f, 1.0f, 1.0f)));
        array<uint> indices = {0, 1, 2};

        WorldDrawStyle style;
        t.drawGeometry(vertices, indices, style);
    }
}
```

### Retained mesh

This example sends a quad once and then draws the stored copy. It sends the quad again only if the stored copy is missing.

```angelscript
[module "World Geometry Mesh Example"]
[description "Draws a quad from a retained mesh at a fixed world position"]
[category "Visual"]
class WorldGeometryMeshExample {
    WorldMesh@ mesh;

    [onEvent]
    void onRender(RenderEvent@) {
        if (!inWorld()) return;
        inWorldTransaction(renderTransactionCallback(this.drawQuad), true);
    }

    void drawQuad(Transaction@ t) {
        if (mesh is null) @mesh = createWorldMesh();
        WorldDrawStyle style;
        style.color = Vec4(1.0f, 1.0f, 1.0f, 0.5f);
        if (t.drawCachedMesh(mesh, style)) return;

        array<WorldVertex> vertices;
        vertices.insertLast(WorldVertex(Vec3(0.0f, 70.0f, 0.0f), Vec4(1.0f, 0.2f, 0.2f, 1.0f)));
        vertices.insertLast(WorldVertex(Vec3(2.0f, 70.0f, 0.0f), Vec4(0.2f, 1.0f, 0.2f, 1.0f)));
        vertices.insertLast(WorldVertex(Vec3(2.0f, 72.0f, 0.0f), Vec4(0.2f, 0.2f, 1.0f, 1.0f)));
        vertices.insertLast(WorldVertex(Vec3(0.0f, 72.0f, 0.0f), Vec4(1.0f, 1.0f, 1.0f, 1.0f)));
        array<uint> indices = {0, 1, 2, 0, 2, 3};
        t.drawMeshGeometry(mesh, vertices, indices, style);
    }
}
```

### Gradient ribbon line

```angelscript
[module "World Geometry Ribbon Example"]
[description "Draws a gradient ribbon line above the local player"]
[category "Visual"]
class WorldGeometryRibbonExample {
    WorldRibbonMesh@ ribbon;

    [onEvent]
    void onRender(RenderEvent@) {
        if (!inWorld()) return;
        inWorldTransaction(renderTransactionCallback(this.drawRibbon), true);
    }

    void drawRibbon(Transaction@ t) {
        Actor player = getLocalPlayer();
        if (!player.isValid()) return;
        Vec3 origin;
        if (!t.renderOrigin(origin)) return;
        if (ribbon is null) @ribbon = createWorldRibbonMesh();

        const Vec3 pos = player.renderPos();
        WorldRibbonLine line;
        line.start = Vec3(pos.x - 3.0f, pos.y + 2.0f, pos.z);
        line.end = Vec3(pos.x + 3.0f, pos.y + 2.0f, pos.z);
        line.colorGroup = 0;
        array<WorldRibbonLine> lines;
        lines.insertLast(line);

        WorldGradientStyle gradient;
        gradient.setColor(0, Vec4(1.0f, 0.0f, 1.0f, 1.0f));
        gradient.setColor(1, Vec4(0.0f, 1.0f, 1.0f, 1.0f));

        WorldRibbonStyle ribbonStyle;
        ribbonStyle.renderOrigin = origin;
        ribbonStyle.halfWidth = 0.05f;
        ribbonStyle.progressAxis = Vec3(1.0f, 0.0f, 0.0f);
        ribbonStyle.progressMinimum = pos.x - 3.0f;
        ribbonStyle.progressRange = 6.0f;
        ribbonStyle.totalSegments = 12;
        ribbonStyle.gradientGroupMask = 1;

        WorldDrawStyle style;
        t.drawRibbonMesh(ribbon, lines, style, ribbonStyle, gradient);
    }
}
```
