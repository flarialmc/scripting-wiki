# Drawing

This page explains how a script draws shapes and meshes. Use `inWorldTransaction` for graphics placed in the game world. Use `overUiTransaction` for flat graphics in screen pixels, drawn over Flarial's UI. Both give you a `Transaction` inside a callback, and the `Transaction` is where the draw calls go.

## Drawing rules

- Draw from a `RenderEvent` handler. Nothing stays on screen after the frame it was drawn in, so submit every draw again on each frame. See [RenderEvent](render-event.md).
- The callback runs immediately, inside the call that starts it.
- A `Transaction` is valid only while its callback runs. Do not keep it. Using it later raises a script error.
- `getCubeMesh()` and `getQuadMesh()` return a new `MeshHandle` on every call. Store the handle in a member and reuse it, as the built-in modules do.

## Coordinates and units

| Drawing | Position | Unit | Origin and axes | Depth |
| --- | --- | --- | --- | --- |
| World (`inWorldTransaction`) | Game world coordinates, the same numbers as `Actor` positions | Blocks | Game world axes | Depth-tested against the world |
| Overlay (`overUiTransaction`) | Screen pixels, from 0 to `viewportSize()` | Pixels | Bottom-left corner. X grows to the right, Y grows upward | Z from 0 to 100 |

- Rotation is in radians. Each mesh is drawn as scale first, then rotation, then move to the position.
- Position is the centre of the mesh.
- `getCubeMesh()` is the outline of a cube from -0.5 to 0.5 on each axis. Scale 1 is one unit (one block in the world). It is drawn as lines.
- `getQuadMesh()` is a flat square from -1 to 1 on X and Y, at Z 0. Scale 1 covers -1 to 1 (2 units across). Draw it with the material overload of `draw`, which supplies its texture.

## Functions

### `inWorldTransaction`

```angelscript
void inWorldTransaction(renderTransactionCallback@ callback, bool applyCameraOffset)
```

Calls `callback` with a `Transaction` that draws in the game world. The view and perspective come from the game camera, so the field of view and clipping follow the game.

| Parameter | Meaning |
| --- | --- |
| `callback` | Receives the `Transaction`. |
| `applyCameraOffset` | `true` moves the view so that positions are world coordinates. Use `true` unless you know you need the other space. `false` leaves the offset out. |

Returns nothing. The callback is not called when there is no world or no game camera. There is no error in that case.

### `overUiTransaction`

```angelscript
void overUiTransaction(renderTransactionCallback@ callback)
```

Calls `callback` with a `Transaction` that draws over Flarial's UI. Positions are pixels, as described in the coordinates table. Works outside worlds too, for example on menus.

The callback is not called when the game's screen size is not known yet.

### `viewportSize`

```angelscript
Vec2 viewportSize()
```

Returns the size of the game's screen in pixels. This is the same size that `overUiTransaction` uses. Returns `Vec2(0, 0)` when the size is not known.

### `getCubeMesh`

```angelscript
MeshHandle@ getCubeMesh()
```

Returns the outline of a unit cube, centred on the origin. It has 12 edges. A scale of `Vec3(1, 1, 1)` is one block in the world.

### `getQuadMesh`

```angelscript
MeshHandle@ getQuadMesh()
```

Returns a flat square from -1 to 1 on X and Y, at Z 0, with texture coordinates. Use it with `Transaction.draw(MeshHandle@, Material@, Texture@, ...)`. See [Textures and HTML UI](textures-and-html-ui.md) for materials and textures.

### `renderTransactionCallback`

```angelscript
funcdef void renderTransactionCallback(Transaction@ transaction)
```

The type of the callback for both transaction functions. Create one from a method with `renderTransactionCallback(this.methodName)`.

## Types

### `Transaction`

Passed to the callback. It is valid only during the callback. All methods below draw or change state for the draws that come after them in that callback.

Drawing a mesh:

```angelscript
void draw(MeshHandle@ mesh, Vec3 position, Vec3 scale = Vec3(1.0, 1.0, 1.0), Vec3 rotation = Vec3())
bool draw(MeshHandle@ mesh, Material@ material, Texture@ texture, const Vec3 &in position, const Vec3 &in scale, const Vec3 &in rotation, const Vec4 &in tint)
```

- The first form draws the mesh with its own shader. It has no colour argument. Use it for `getCubeMesh()`.
- The second form draws with a material. It returns `true` when the mesh was drawn and `false` when it was not. `texture` may be `null` only when the material does not need one. `tint` is applied when the material has a tint input. Each tint component must be between 0 and 1.

Matrices:

```angelscript
void pushViewMat(const Matrix &in matrix)
void pushProjMat(const Matrix &in matrix)
Matrix popViewMat()
Matrix popProjMat()
```

- `pushViewMat` and `pushProjMat` set a new view or projection matrix for the draws that follow, until you pop it.
- `popViewMat` and `popProjMat` remove the last matrix and return it. Keep every push paired with a pop. Popping when there is nothing left to pop raises a script error.

World position:

```angelscript
bool renderOrigin(Vec3 &out) const
```

Writes the game camera position in world coordinates to `out` and returns `true`. Returns `false` and sets `out` to zero when the transaction is an overlay, or when there is no world or camera. Use it for distance checks and billboards.

Geometry and projection methods are described on [World geometry](world-geometry.md):

```angelscript
WorldProjection projectWorld(const Vec3 &in point) const
bool drawGeometry(const array<WorldVertex> &in, const array<uint> &in, const WorldDrawStyle &in)
bool drawGradientGeometry(const array<WorldVertex> &in, const array<uint> &in, const WorldDrawStyle &in, const WorldGradientStyle &in)
bool drawMeshGeometry(WorldMesh@, const array<WorldVertex> &in, const array<uint> &in, const WorldDrawStyle &in)
bool drawMeshGradientGeometry(WorldMesh@, const array<WorldVertex> &in, const array<uint> &in, const WorldDrawStyle &in, const WorldGradientStyle &in)
bool drawCachedMesh(WorldMesh@, const WorldDrawStyle &in)
bool drawCachedGradientMesh(WorldMesh@, const WorldDrawStyle &in, const WorldGradientStyle &in)
bool drawRibbonMesh(WorldRibbonMesh@, const array<WorldRibbonLine> &in, const WorldDrawStyle &in, const WorldRibbonStyle &in, const WorldGradientStyle &in)
bool drawCachedRibbonMesh(WorldRibbonMesh@, const WorldDrawStyle &in, const WorldRibbonStyle &in, const WorldGradientStyle &in)
bool drawRibbonBatch(WorldRibbonBatchMesh@, const array<WorldRibbonLine> &in, const array<WorldRibbonInstance> &in, const WorldDrawStyle &in, const WorldRibbonStyle &in, const WorldGradientStyle &in, uint finalLineCount = 0)
bool drawCachedRibbonBatch(WorldRibbonBatchMesh@, const array<WorldRibbonInstance> &in, const WorldDrawStyle &in, const WorldRibbonStyle &in, const WorldGradientStyle &in, uint finalLineCount = 0)
```

`projectWorld` returns a `WorldProjection`. Its `valid` field is `false` when the point cannot be projected.

### `MeshHandle`

Returned by `getCubeMesh()` and `getQuadMesh()`. Each handle is a reference: the mesh is released when the last reference goes away.

```angelscript
void dispose()
```

Releases this handle's mesh now. Later draws with this handle raise a script error. Meshes from `getCubeMesh()` and `getQuadMesh()` share their buffers with Flarial's built-in meshes, so disposing them never frees those buffers.

## Examples

A box in the world at a fixed position:

```angelscript
[module "Drawing World Box Example"]
[description "Draws an outline box at a fixed place in the world"]
[category "Misc"]
class DrawingWorldBoxExample {
    [setting "Show box"]
    [description "Whether to draw the box"]
    bool showBox = true;

    MeshHandle@ box;

    [onEvent]
    void onRender(RenderEvent@) {
        if (!showBox || !inWorld()) return;
        if (box is null) @box = getCubeMesh();
        inWorldTransaction(renderTransactionCallback(this.drawBox), true);
    }

    void drawBox(Transaction@ transaction) {
        transaction.draw(box, Vec3(0.0f, 64.0f, 0.0f), Vec3(2.0f, 2.0f, 2.0f), Vec3(0.0f, 0.0f, 0.0f));
    }
}
```

An outline box in the centre of the screen. It also works on menus:

```angelscript
[module "Drawing Overlay Box Example"]
[description "Draws an outline box in the middle of the screen"]
[category "Misc"]
class DrawingOverlayBoxExample {
    [setting "Box width"]
    [description "Width of the box in pixels"]
    float boxWidth = 120.0f;

    [setting "Box height"]
    [description "Height of the box in pixels"]
    float boxHeight = 40.0f;

    MeshHandle@ outline;
    Vec3 center;
    Vec3 size;

    [onEvent]
    void onRender(RenderEvent@) {
        const Vec2 screen = viewportSize();
        if (screen.x <= 0.0f || screen.y <= 0.0f) return;
        if (outline is null) @outline = getCubeMesh();
        center = Vec3(screen.x * 0.5f, screen.y * 0.5f, 50.0f);
        size = Vec3(boxWidth, boxHeight, 1.0f);
        overUiTransaction(renderTransactionCallback(this.drawBox));
    }

    void drawBox(Transaction@ transaction) {
        transaction.draw(outline, center, size, Vec3(0.0f, 0.0f, 0.0f));
    }
}
```

The overlay box uses Z 50 so that it stays inside the overlay's depth range of 0 to 100.

## Errors and empty results

| Call | What happens |
| --- | --- |
| `inWorldTransaction` outside a world | The callback is not called. |
| `overUiTransaction` before the screen size is known | The callback is not called. |
| `viewportSize()` before the screen size is known | Returns `Vec2(0, 0)`. |
| `draw` with a `null` or disposed mesh | Script error. |
| `draw` with a material: material `null` or invalid, texture needed but missing, a position, scale or rotation that is not a finite number, or a tint outside 0 to 1 | Returns `false`. Nothing is drawn. |
| `renderOrigin` outside a world transaction | Returns `false` and sets the output to zero. |
| `popViewMat` or `popProjMat` with nothing to pop | Script error. |
| `draw` or a matrix method used after the callback returned | Script error. |
| World geometry or projection methods used after the callback returned | Return `false`, or an invalid projection. |
