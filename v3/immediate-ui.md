# Immediate UI

Immediate UI draws panels, boxes, text and images on the screen. You describe the whole interface again every frame, and Flarial lays it out and draws it. Use it for HUD elements, overlays and custom screens drawn over the game. This page covers drawing only. Scripts cannot read hover or click state through it.

Declare panels from a [RenderEvent](render-event.md) listener. Everything you draw lasts for that frame only. Keep your own state in class fields, not in the UI objects.

## Coordinates and sizes

- Positions and sizes use the same units as `viewportSize()` (see [drawing.md](drawing.md)). The origin of a screen position is the top-left corner of the screen.
- A percent size is a fraction of the parent's space. `0.5` is half. It is not `50`.
- A fit size follows the content, clamped to the minimum and maximum you give.
- A grow size takes the free space left in the parent, clamped to the minimum and maximum.
- An exact size is fixed.

## Functions

### `uiPanel`

```angelscript
void uiPanel(uiRectCallback@ callback, ScreenAttach attach, const UIConfig &in config)
```

Draws a box on the screen and calls `callback` with it, so you can add content. `attach` picks the screen corner or edge the panel is anchored to. `config` sets its size, padding, colour and layout. A panel with `absolutePosition` ignores `attach` and is anchored to the top-left corner. The callback runs straight away, before `uiPanel` returns.

### `uiMeasureText`

```angelscript
Vec2 uiMeasureText(const string &in text, const UITextConfig &in config)
```

Returns the width (`x`) and height (`y`) that `text` takes when drawn with `config`. Only the font size and spacing from `config` are used. Use it to size a panel to its text.

### Element methods

`Rect`, `Row` and `Col` each have these methods. Each one adds a child element. Children are drawn inside the parent's box.

```angelscript
void rect(uiRectCallback@ callback, const UIConfig &in config)
void row(uiRowCallback@ callback, const UIConfig &in config)
void col(uiColCallback@ callback, const UIConfig &in config)
void label(const string &in text, const UITextConfig &in config)
void image(const string &in assetName, const UIConfig &in config)
bool image(Texture@ texture, const UIConfig &in config)
bool image(Texture@ texture, const UIConfig &in config, const UIImageConfig &in imageConfig)
bool image(Texture@ texture, const UIConfig &in config, const UIImageConfig &in imageConfig, Material@ material)
```

- `rect` makes a plain box. Add `layoutTopDown()` to its config to stack its children vertically.
- `row` makes a box whose children are laid out left to right. Its config's direction is ignored.
- `col` makes a box whose children are laid out top to bottom. Its config's direction is ignored.
- `label` draws text. It has no size of its own. Its config sets the font, colour and wrapping.
- `image` with an asset name draws one of the images bundled with Flarial. The name must end in `.png`, `.jpg` or `.jpeg`, be at most 64 characters, and use only letters, digits, `-`, `_` and `.`. Flarial keeps at most 64 bundled images. A name that is not found draws nothing.
- `image` with a texture draws that texture. It returns `false` and draws nothing when the texture is invalid. The texture overloads return `true` when they draw.
- `image` with a `UIImageConfig` crops, tints or changes the sampling of the texture. It returns `false` when the crop rectangle is outside the texture or the config cannot be used.
- `image` with a `Material` draws the texture through that material. It returns `false` when the material cannot draw images. See [textures-and-html-ui.md](textures-and-html-ui.md) for textures and materials.

Calling a method on an element after its callback has returned raises a script error. Calling `image` with an asset name is ignored in that case.

### Callbacks

The three callback types are plain functions. Pass a method of your class with the matching type name:

```angelscript
void uiRectCallback(Rect@ element)
void uiRowCallback(Row@ element)
void uiColCallback(Col@ element)
```

Create one with `uiRectCallback(this.drawSomething)`, and the same for `uiRowCallback` and `uiColCallback`. Each callback receives the element it was created for. Do not keep the element after the callback returns. If a callback fails, Flarial logs the error and keeps drawing the rest of the frame.

## Types

### `UIConfig`

A value type. Every method returns a changed copy, so calls can be chained. Start with `UIConfig()`.

Sizing:

```angelscript
UIConfig sizingExact(float width, float height)
UIConfig sizingPercent(float width, float height)
UIConfig sizingFit(float minWidth, float maxWidth, float minHeight, float maxHeight)
UIConfig sizingGrow(float minWidth, float maxWidth, float minHeight, float maxHeight)
UIConfig sizingFill()
UIConfig sizingWidthExact(float width)
UIConfig sizingWidthPercent(float width)
UIConfig sizingWidthFit(float minWidth, float maxWidth)
UIConfig sizingWidthGrow(float minWidth, float maxWidth)
UIConfig sizingHeightExact(float height)
UIConfig sizingHeightPercent(float height)
UIConfig sizingHeightFit(float minHeight, float maxHeight)
UIConfig sizingHeightGrow(float minHeight, float maxHeight)
```

- `sizingFill()` grows both axes with a minimum of `0` and a maximum of `1000000`.

Padding, corners and spacing:

```angelscript
UIConfig paddingUniform(uint16 padding)
UIConfig paddingUnique(uint16 left, uint16 right, uint16 top, uint16 bottom)
UIConfig roundingUniform(float radius)
UIConfig roundingUnique(float bottomLeft, float bottomRight, float topLeft, float topRight)
UIConfig childGap(uint16 gap)
```

- Padding is the space between the box edge and its children.
- `childGap` is the space between direct children.

Alignment and layout:

```angelscript
UIConfig childAlignment(AlignmentX x, AlignmentY y)
UIConfig childAlignmentFullCentre()
UIConfig childAlignmentTopCentre()
UIConfig layoutDirection(LayoutDirection direction)
UIConfig layoutLeftToRight()
UIConfig layoutTopDown()
```

- `childAlignment` places the children inside the box. `childAlignmentFullCentre()` centres them both ways. `childAlignmentTopCentre()` centres them across and keeps them at the top.
- `layoutTopDown()` stacks children vertically. This is the way to set the direction of a `rect`.

Colour and position:

```angelscript
UIConfig backgroundRgb(uint8 red, uint8 green, uint8 blue)
UIConfig backgroundRgba(uint8 red, uint8 green, uint8 blue, uint8 alpha)
UIConfig floatingOffset(float x, float y)
UIConfig absolutePosition(float x, float y)
```

- Colour channels run from `0` to `255`. Without a background colour, the box is transparent.
- `floatingOffset` moves a panel passed to `uiPanel` by `x` to the right and `y` down, from its anchor.
- `absolutePosition` places a panel at `x` and `y` from the top-left corner of the screen. It makes the panel ignore its anchor and parent layout. Mouse input passes through it to the game. A panel with a position that is not a finite number raises a script error, and the config is used without the position.

### `UITextConfig`

A value type. Start with `UITextConfig()`. The defaults are white text, size `16`, no extra spacing, word wrapping and left alignment.

```angelscript
UITextConfig textColorRgb(uint8 red, uint8 green, uint8 blue)
UITextConfig textColorRgba(uint8 red, uint8 green, uint8 blue, uint8 alpha)
UITextConfig fontSize(uint16 size)
UITextConfig spacingUniform(uint16 combined)
UITextConfig spacing(uint16 letterSpacing, uint16 lineHeight)
UITextConfig wrappingWords()
UITextConfig wrappingNewLine()
UITextConfig wrappingNone()
UITextConfig textAlignLeft()
UITextConfig textAlignCentre()
UITextConfig textAlignRight()
```

- `spacingUniform` sets the letter spacing and line height to the same value.
- `wrappingWords` breaks lines at spaces. `wrappingNewLine` breaks only at new-line characters. `wrappingNone` never breaks the text.
- The alignment methods only matter when the text has more than one line.

### `UIImageConfig`

A value type. Start with `UIImageConfig()`. The defaults show the whole image, untinted, with default sampling.

```angelscript
UIImageConfig uvRect(float x, float y, float width, float height)
UIImageConfig tintRgba(uint8 red, uint8 green, uint8 blue, uint8 alpha)
UIImageConfig nearest()
```

- `uvRect` picks the part of the texture to draw. All values run from `0` to `1`. `x + width` and `y + height` must not exceed `1`.
- `tintRgba` multiplies the image colour. Use white with alpha `255` to leave the colours alone.
- `nearest` draws the image with nearest-pixel sampling. This keeps pixel art sharp.

### `Rect`, `Row`, `Col`

Element types. You get them only from the callbacks above. They cannot be created in a script. Each one has the methods listed under [Element methods](#element-methods).

## Enums

### `ScreenAttach`

| Value | Anchored to |
| --- | --- |
| `leftTop` | top-left corner |
| `leftCenter` | left edge, vertically centred |
| `leftBottom` | bottom-left corner |
| `centreTop` | top edge, horizontally centred |
| `centreCenter` | centre of the screen |
| `centreBottom` | bottom edge, horizontally centred |
| `rightTop` | top-right corner |
| `rightCenter` | right edge, vertically centred |
| `rightBottom` | bottom-right corner |

### `AlignmentX`

| Value | Meaning |
| --- | --- |
| `Left` | children start at the left edge |
| `Right` | children end at the right edge |
| `Centre` | children are centred horizontally |

### `AlignmentY`

| Value | Meaning |
| --- | --- |
| `Top` | children start at the top edge |
| `Bottom` | children end at the bottom edge |
| `Centre` | children are centred vertically |

### `LayoutDirection`

| Value | Meaning |
| --- | --- |
| `LeftRight` | children are placed left to right |
| `TopBottom` | children are placed top to bottom |

### `SizingType`

Names the four kinds of size: `Fit`, `Grow`, `Percent` and `Exact`. No method takes it. The size methods of `UIConfig` set the kind for you.

## Example: a panel the player can move

A HUD module can be moved by the player in the HUD editor when it has two float settings named `horizontalOffset` and `verticalOffset`, in pixels. The editor saves the new values in these settings. Use them as the panel position. For other ways to place HUD elements, see [hud.md](hud.md).

```angelscript
[module "Immediate UI Movable Example"]
[description "Draws a small panel that the player can move in the HUD editor"]
[category "HUD"]
class ImmediateUIMovableExample {
    [setting "Horizontal Offset"]
    [description "Pixels from the left edge of the screen."]
    [min -4096.0f]
    [max 4096.0f]
    [step 1.0f]
    float horizontalOffset = 0.0f;

    [setting "Vertical Offset"]
    [description "Pixels from the top edge of the screen."]
    [min -4096.0f]
    [max 4096.0f]
    [step 1.0f]
    float verticalOffset = 0.0f;

    [onEvent]
    void onRender(RenderEvent@) {
        uiPanel(uiRectCallback(this.drawPanel), ScreenAttach::leftTop, UIConfig()
            .absolutePosition(horizontalOffset, verticalOffset)
            .sizingExact(160.0f, 48.0f)
            .paddingUniform(8)
            .roundingUniform(8.0f)
            .backgroundRgba(20, 20, 28, 220)
        );
    }

    void drawPanel(Rect@ panel) {
        panel.label("Movable panel", UITextConfig()
            .textColorRgb(255, 255, 255)
            .fontSize(14)
        );
    }
}
```

## Example: a panel sized to its text

```angelscript
[module "Immediate UI Layout Example"]
[description "Draws a stacked panel that is as wide as its longest line"]
[category "HUD"]
class ImmediateUILayoutExample {
    string title = "Immediate UI";
    array<string> lines = {"Rows and columns", "Sized from the text"};
    float panelWidth = 0.0f;

    [onEvent]
    void onRender(RenderEvent@) {
        const UITextConfig titleConfig = UITextConfig().fontSize(16);
        const UITextConfig lineConfig = UITextConfig().fontSize(13);
        panelWidth = uiMeasureText(title, titleConfig).x;
        for (uint i = 0; i < lines.length(); ++i) {
            const float lineWidth = uiMeasureText(lines[i], lineConfig).x;
            if (lineWidth > panelWidth) panelWidth = lineWidth;
        }

        uiPanel(uiRectCallback(this.drawPanel), ScreenAttach::centreTop, UIConfig()
            .sizingWidthExact(panelWidth + 24.0f)
            .sizingHeightFit(0.0f, 1000000.0f)
            .paddingUniform(12)
            .roundingUniform(8.0f)
            .backgroundRgb(24, 24, 30)
        );
    }

    void drawPanel(Rect@ panel) {
        panel.col(uiColCallback(this.drawLines), UIConfig()
            .sizingFill()
            .childGap(4)
        );
    }

    void drawLines(Col@ column) {
        column.label(title, UITextConfig().fontSize(16).textColorRgb(255, 255, 255));
        for (uint i = 0; i < lines.length(); ++i) {
            column.label(lines[i], UITextConfig().fontSize(13).textColorRgb(190, 190, 200));
        }
    }
}
```

## Tips

- Redraw every frame. A panel is not kept between frames.
- Keep the work per frame small. Everything in `onRender` runs every frame.
- Do not keep `Rect`, `Row` or `Col` values, or a `UIConfig` you expect to change later. Make a new config when you need a different one.
- Use `uiMeasureText` for any size that depends on text, so the layout stays correct when the text changes.
