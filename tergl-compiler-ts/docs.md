# Tergel+ Language Specification

Version: 0.2 (TypeScript compiler)
Last updated: 2026-04-07

## What Tergel+ Is
Tergel+ combines:
- C++-style control flow (`if`, `for`, `while`, `return`, typed functions)
- React-style component composition (`component`, `state`, `computed`)
- Tailwind-style utility props (`bg`, `color`, `pad_x`, `rounded`, `hover`, etc.)

The compiler in this repo parses `.trgl` files, type-checks core expressions, and can render a React+Tailwind preview.

## Official File Shape
A valid app file usually contains:
1. optional `use` imports
2. one or more `component` declarations
3. optional `fn`/C-style functions
4. a program entrypoint:

```tergl
int main() {
    launch<MainApp>();
    return 0;
}
```

## Core Syntax

### Imports
```tergl
use tergl::ui::{Window, Container, Text, Button};
```

### Components
Component parameters are typed:
```tergl
component Card(title: string, count: int) {
    return Container<pad: 4> {
        Text<content: title>;
        Text<content: "{count}">;
    };
}
```

### State and computed
```tergl
component Counter() {
    state int count = 0;

    computed string label = if count == 0 {
        "Zero"
    } else {
        "Active"
    };

    return Text<content: label>;
}
```

### Functions
Both forms are supported:
```tergl
fn add(a: int, b: int) -> int {
    return a + b;
}

int sum(a: int, b: int) {
    return a + b;
}
```

### Control flow and blocks
```tergl
for n in data {
    total += n;
};

while i < 10 {
    i += 1;
};
```

## UI Utilities
Built-in tags include:
- `Window`, `Container`, `Text`, `Button`, `Divider`, `Link`, `Image`, `Icon`

Tag utilities are written in angle brackets:
```tergl
Button<
    bg: rose-600,
    hover: bg: rose-500,
    pad_x: 4,
    pad_y: 2,
    rounded: md,
    on_click: { count += 1; }
> {
    Text<content: "+", color: white>;
};
```

## Current Stability Notes
This compiler version officially supports:
- parsing + type-checking of examples and tests in this repository
- generic-style launch calls: `launch<ComponentName>()`
- dynamic utility expressions like `bg: if x > 0 { rose-500 } else { slate-700 }`

Not all future language ideas are implemented yet (formatter/linter backends are placeholders).

## CLI
From `tergl-compiler-ts`:
```bash
npm.cmd run build
node dist/cli/main.js check -i my-web/src/main.trgl
node dist/cli/main.js preview -i my-web/src/main.trgl
node dist/cli/main.js test
```

## Project Baseline
`my-web/src/main.trgl` is now the official working starter file for this repo and passes `check`.
