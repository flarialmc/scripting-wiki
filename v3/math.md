# Math, vectors, matrices and easing

This page lists the vector, matrix and box types and the math functions that scripts can use. The functions are global, so no import is needed. Every function takes and returns `float` unless its row says otherwise. Integer arguments are converted to `float` automatically.

## Vector types

There are six vector types. The float types are `Vec2`, `Vec3` and `Vec4`. The integer types are `IVec2`, `IVec3` and `IVec4`. All of them are value types: a copy is independent of the original.

A new vector starts with every component at `0`.

### `Vec2`, `Vec3`, `Vec4`

```angelscript
Vec2(), Vec2(float), Vec2(float x, float y)
Vec3(), Vec3(float), Vec3(float x, float y, float z)
Vec4(), Vec4(float), Vec4(float x, float y, float z, float w)
```

A single value fills every component. `Vec3(2.0f)` is `(2, 2, 2)`.

| Type | Components |
|---|---|
| `Vec2` | `x`, `y` |
| `Vec3` | `x`, `y`, `z` |
| `Vec4` | `x`, `y`, `z`, `w` |

Each component is a plain `float` field. You can read it and assign it, for example `v.x = 5.0f;`.

There is no `Vec4(Vec3, float)` constructor and no constructor from another vector type.

### `IVec2`, `IVec3`, `IVec4`

```angelscript
IVec2(), IVec2(int), IVec2(int x, int y)
IVec3(), IVec3(int), IVec3(int x, int y, int z)
IVec4(), IVec4(int), IVec4(int x, int y, int z, int w)
```

These have the same constructors, components and operators as the float types, with `int` components. Division of two integer vectors rounds toward zero: `IVec3(7, 8, -7) / IVec3(2)` is `(3, 4, -3)`. Division by a zero component is not checked.

### Operators

The float and integer vector types support these operators. Both sides must be the same type.

| Operator | Meaning |
|---|---|
| `a + b` | Adds each component |
| `a - b` | Subtracts each component |
| `a * b` | Multiplies each component (not a dot product) |
| `a / b` | Divides each component |
| `a == b` | `true` when every component is equal |

There is no unary minus. Write `Vec3(0.0f) - v` to negate `v`. The operators work only between two values of the same type. To scale a vector, write the number as a vector explicitly: `v * Vec3(2.0f)`.

Float division by zero gives infinity or NaN, and those values are not checked.

### Vector functions

No functions for dot products, lengths, normalising or cross products exist for vectors. Calculate them from the components.

## Matrix

`Matrix` is a 4 by 4 transform. It is a value type. Its four columns are `Vec4` values. Column 0 is the first column, and the translation sits in column 3.

### `Matrix`

```angelscript
Matrix()
Matrix(float diagonal)
Matrix(Vec4 column0, Vec4 column1, Vec4 column2, Vec4 column3)
Matrix(float m00, float m01, ..., float m33)
```

| Form | Result |
|---|---|
| `Matrix()` | Every value is `0`. This is not the identity. |
| `Matrix(1.0f)` | The identity. The diagonal gets the value, the rest is `0`. |
| `Matrix(c0, c1, c2, c3)` | Sets the four columns. |
| 16 floats | Fills the matrix one column at a time. The first four values are column 0. |

The matrix has no properties. Read a column with `column` and write one with `setColumn`.

### Matrix operators

| Operator | Meaning |
|---|---|
| `a + b`, `a - b` | Adds or subtracts each value |
| `a * b` | Matrix product. `a * b` applies `b` first, then `a`. |
| `a / b` | `a * inverse(b)` |
| `a == b` | `true` when every value is equal |

The operators work only between two matrices.

There is no operator or function that multiplies a matrix by a vector. To move a point, use `translate`, `rotate` or `scale` on the matrix, or read a column with `column`.

### `column`

```angelscript
Vec4 column(const Matrix &in matrix, int index)
```

Returns column `index`, where `0` is the first column and `3` is the translation column. If `index` is below `0` or above `3`, it returns `Vec4(0)`.

### `setColumn`

```angelscript
Matrix setColumn(const Matrix &in matrix, int index, const Vec4 &in value)
```

Returns a copy of `matrix` with column `index` replaced by `value`. The original is not changed. If `index` is out of the range `0` to `3`, it returns an unchanged copy.

### `translate`

```angelscript
Matrix translate(const Matrix &in matrix, const Vec3 &in offset)
```

Returns `matrix * T`, where `T` moves by `offset`. The offset is applied in the matrix's own frame, before the matrix. Values are not checked.

### `scale`

```angelscript
Matrix scale(const Matrix &in matrix, const Vec3 &in factors)
```

Returns `matrix * S`, where `S` multiplies each axis by the matching factor. Values are not checked.

### `rotate`

```angelscript
Matrix rotate(const Matrix &in matrix, float degrees, const Vec3 &in axis)
```

Returns `matrix * R`, where `R` turns by `degrees` around `axis`. The angle is in degrees. The axis is normalised for you, so its length does not matter.

It returns `matrix` unchanged when `degrees` is not a finite number, when `axis` is zero or contains a non-finite value, or when `matrix` contains a non-finite value.

### `reflect`

```angelscript
Vec3 reflect(const Vec3 &in vector, const Vec3 &in normal)
```

Reflects `vector` across a surface with the given `normal`. The normal is normalised for you. If the normal is zero or contains a non-finite value, or if `vector` does, the function returns `vector` unchanged.

## AABB

`AABB` is an axis-aligned box with two corners. It is a value type.

### `AABB`

```angelscript
AABB()
```

A new box has both corners at `(0, 0, 0)`. A copy is independent of the original.

| Member | Type | Meaning |
|---|---|---|
| `min` | `Vec3` | Corner with the smallest coordinates. Readable and writable. |
| `max` | `Vec3` | Corner with the largest coordinates. Readable and writable. |

### `size`

```angelscript
Vec3 size()
```

Returns `max - min`, the width, height and depth of the box. If `max` is smaller than `min` on an axis, that component is negative.

## Scalar functions

These functions take `float` values. Angles are in radians unless the name says degrees.

### Interpolation and ranges

| Function | Result |
|---|---|
| `lerp(float a, float b, float t)` | `a + t * (b - a)`. `t` is not clamped, so `0` gives `a`, `1` gives `b`, and other values go beyond both. |
| `inverseLerp(float a, float b, float value)` | How far `value` is between `a` and `b`: `0` at `a`, `1` at `b`. Not clamped. If `a` equals `b`, the result is infinity or NaN. |
| `remap(float inMin, float inMax, float outMin, float outMax, float value)` | Maps `value` from the range `inMin` to `inMax` onto the range `outMin` to `outMax`. Not clamped. If `inMin` equals `inMax`, the result is infinity or NaN. |
| `clamp(float value, float minValue, float maxValue)` | `value` limited to the range from `minValue` to `maxValue`. Keep `minValue` no greater than `maxValue`. Otherwise the result is undefined. |
| `saturate(float value)` | `value` limited to `0` to `1`. |
| `min(float a, float b)` | The smaller of the two values. |
| `max(float a, float b)` | The larger of the two values. |
| `abs(float value)` | The size of `value`, never negative. |
| `sign(float value)` | `1` for a positive value, `-1` for a negative value, `0` for `0`. |
| `step(float edge, float value)` | `0` when `value` is less than `edge`, otherwise `1`. |
| `smoothStep(float edge0, float edge1, float value)` | A smooth curve from `0` to `1`. It returns `0` at or below `edge0`, `1` at or above `edge1`, and uses a smooth S-shape in between. `edge0` and `edge1` must differ. |
| `smootherStep(float edge0, float edge1, float value)` | Like `smoothStep`, with a smoother curve that starts and ends more gently. |

### Trigonometry

| Function | Result |
|---|---|
| `sin(float radians)` | Sine. |
| `cos(float radians)` | Cosine. |
| `tan(float radians)` | Tangent. |
| `asin(float value)` | Inverse sine, in radians. `value` should be from `-1` to `1`. |
| `acos(float value)` | Inverse cosine, in radians. `value` should be from `-1` to `1`. |
| `atan(float value)` | Inverse tangent, in radians. |
| `atan2(float y, float x)` | Angle in radians from the positive x-axis to the point `(x, y)`. The sign of each argument sets the quadrant. |
| `sinh(float value)` | Hyperbolic sine. |
| `cosh(float value)` | Hyperbolic cosine. |
| `tanh(float value)` | Hyperbolic tangent. |
| `toDegrees(float radians)` | Converts radians to degrees. |
| `toRadians(float degrees)` | Converts degrees to radians. |

### Powers and logarithms

| Function | Result |
|---|---|
| `sqrt(float value)` | Square root. A negative `value` gives NaN. |
| `cbrt(float value)` | Cube root. Negative values are allowed. |
| `pow(float value, float exponent)` | `value` raised to `exponent`. |
| `exp(float value)` | `e` raised to `value`. |
| `exp2(float value)` | `2` raised to `value`. |
| `log(float value)` | Natural logarithm. `log(0)` is negative infinity. |
| `log2(float value)` | Base-2 logarithm. |
| `log10(float value)` | Base-10 logarithm. |

### Rounding

| Function | Result |
|---|---|
| `floor(float value)` | The largest whole number not above `value`. Returns a `float`. |
| `ceil(float value)` | The smallest whole number not below `value`. Returns a `float`. |
| `round(float value)` | The nearest whole number. Halves round away from zero. |
| `trunc(float value)` | The whole part of `value`, dropping the fraction toward zero. |
| `fract(float value)` | `value - floor(value)`. For finite values the result is from `0` up to, but not including, `1`. `fract(-0.25f)` is `0.75`. |
| `mod(float a, float b)` | The remainder of `a / b`. The result has the sign of `a`, so `mod(-1.0f, 360.0f)` is `-1`. For a result from `0` up to `b` with a positive `b`, use `mod(mod(a, b) + b, b)`. A `b` of `0` gives NaN. |

### Constants

| Function | Returns |
|---|---|
| `pi()` | The value of pi, about `3.14159`. |
| `tau()` | Two times pi. |
| `halfPi()` | Pi divided by two. |
| `e()` | Euler's number, about `2.71828`. |

These are functions, so write `pi()` with brackets.

## Easing functions

Easing functions shape a value over time. Each takes `t` and returns a value. Pass `t` from `0` to `1`. The curve starts at `0` when `t` is `0` and ends at `1` when `t` is `1`, except where noted below. The functions do not clamp `t`. Outside `0` to `1` the curve keeps going, and the `Circ` functions return NaN for values outside their valid range.

Each family has three forms:

- `easeIn...` starts slowly and speeds up.
- `easeOut...` starts quickly and slows down.
- `easeInOut...` is slow at both ends.

| Family | Functions | Notes |
|---|---|---|
| Linear | `easeLinear` | Returns `t` unchanged. Has no In, Out or InOut form. |
| Sine | `easeInSine`, `easeOutSine`, `easeInOutSine` | Gentle curves. |
| Quad | `easeInQuad`, `easeOutQuad`, `easeInOutQuad` | Square curves. |
| Cubic | `easeInCubic`, `easeOutCubic`, `easeInOutCubic` | Cube curves. |
| Quart | `easeInQuart`, `easeOutQuart`, `easeInOutQuart` | Fourth-power curves. |
| Quint | `easeInQuint`, `easeOutQuint`, `easeInOutQuint` | Fifth-power curves. |
| Expo | `easeInExpo`, `easeOutExpo`, `easeInOutExpo` | Very steep curves. Exactly `0` at `0` and exactly `1` at `1`. |
| Circ | `easeInCirc`, `easeOutCirc`, `easeInOutCirc` | Circle-shaped curves. Return NaN outside their valid range, for example `easeInCirc` for `t` above `1`. |
| Back | `easeInBack`, `easeOutBack`, `easeInOutBack` | Overshoots. `easeInBack` dips below `0` at the start. `easeOutBack` rises above `1` before it settles. |
| Elastic | `easeInElastic`, `easeOutElastic`, `easeInOutElastic` | Oscillates around the curve and overshoots at both ends. |
| Bounce | `easeInBounce`, `easeOutBounce`, `easeInOutBounce` | Stays between `0` and `1`. `easeOutBounce` bounces at the end, and `easeInBounce` bounces at the start. |

## `frameDelta`

```angelscript
float frameDelta()
```

Returns the time in seconds between the last two rendered frames. Use it to make an animation run at the same speed whatever the frame rate.

- The value changes once per rendered frame. Calls made during a frame, such as in a tick event, return the same value.
- Before the second frame it returns about `0.016` (one sixtieth of a second).
- It is not capped. After a long stall in the game, the first value afterwards can be large. Clamp it if your animation needs a limit, for example with `clamp(frameDelta(), 0.0f, 0.1f)`.

## Examples

This module prints vector, matrix and box results once for each world you join.

```angelscript
[module "Math Vectors Example"]
[description "Prints results from vector, matrix and box functions once per world."]
[category "Misc"]
class MathVectorsExample {
    bool printed = false;

    [onEvent]
    void onTick(ClientTickEvent@ event) {
        if (!inWorld()) {
            printed = false;
            return;
        }
        if (printed) return;
        printed = true;

        Vec3 a = Vec3(1.0f, 2.0f, 3.0f);
        Vec3 b = Vec3(0.5f, 0.5f, 0.5f);
        Vec3 sum = a + b;
        Vec3 doubled = a * Vec3(2.0f);
        print("sum " + sum.x + " " + sum.y + " " + sum.z);
        print("doubled " + doubled.x + " " + doubled.y + " " + doubled.z);

        IVec3 cell = IVec3(7, 8, -7) / IVec3(2);
        print("cell " + cell.x + " " + cell.y + " " + cell.z);

        Matrix m = translate(Matrix(1.0f), Vec3(0.0f, 10.0f, 0.0f));
        m = rotate(m, 90.0f, Vec3(0.0f, 1.0f, 0.0f));
        Vec4 origin = column(m, 3);
        print("origin " + origin.x + " " + origin.y + " " + origin.z + " " + origin.w);

        AABB box;
        box.min = Vec3(0.0f);
        box.max = Vec3(1.0f, 2.0f, 3.0f);
        Vec3 extent = box.size();
        print("extent " + extent.x + " " + extent.y + " " + extent.z);
    }
}
```

This module runs an ease-out curve over a set time and prints the result when it ends. It uses `frameDelta` for the timing.

```angelscript
[module "Math Easing Example"]
[description "Runs an easing curve over a set time and prints the value when it ends."]
[category "Misc"]
class MathEasingExample {
    [setting "Duration"]
    [description "Seconds the curve takes to finish."]
    [min 0.1f] [max 5.0f] [step 0.1f]
    float duration = 1.0f;

    float elapsed = 0.0f;
    bool finished = false;

    void onEnable() {
        elapsed = 0.0f;
        finished = false;
    }

    [onEvent]
    void onRender(RenderEvent@) {
        if (finished) return;
        elapsed += frameDelta();
        const float progress = saturate(elapsed / duration);
        if (progress < 1.0f) return;
        finished = true;
        print("Eased value " + easeOutBack(progress) + " after " + elapsed + " s");
    }
}
```

## See also

- [Listening to events](events.md) for how listeners are written.
- [Render event](render-event.md) for when `RenderEvent` fires.
- [Language basics](language.md) for AngelScript syntax used in these examples.
