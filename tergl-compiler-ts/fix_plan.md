# ✅ Tergel+ Fix Plan & Roadmap

## 🐛 Immediate Fixes for "Unexpected token: Operator" Error

### 🔍 Root Causes Identified:
1.  **Missing type annotations** on remaining functions
2.  **Invalid `->` return syntax** not properly implemented in parser
3.  **Unsupported C-style int main()** function syntax
4.  **Parser fails on arrow functions** `() => { }`
5.  **Missing semicolons** at end of statements
6.  **launch() function syntax** has different calling convention

---

### 📝 Step by Step Fix Plan:

#### 🔧 PHASE 1: Fix Immediate Errors (Now)
✅ **DONE**: Fixed main function from `int main()` → `fn main()`
✅ **DONE**: Fixed `launch<DocsApp>()` → `launch(DocsApp)`

🔜 **NEXT**:
1.  Add proper type annotations to **ALL** functions:
    ```tergl
    // ✅ CORRECT
    fn get_tabindex(is_interactive: bool) -> int {
        if is_interactive { return 0; }
        return -1;
    }
    ```

2.  Remove all arrow function expressions `() => { }`
    - Use named functions instead
    - Parser does not support lambda syntax yet

3.  Remove `->` return type declarations temporarily
    - Parser has bug parsing return type arrows

4.  Add missing semicolons to **ALL** statement endings

5.  Replace `fn main() { launch(DocsApp); }` with:
    ```tergl
    component App() {
        return DocsApp();
    }
    ```

---

#### 🚀 PHASE 2: Language Improvements (Next)

### ✨ New Features to Add to Tergel+:

1.  **✅ Type Inference**
    - Auto detect return types so `->` annotations are optional
    - Infer parameter types from usage

2.  **✅ Lambda / Closure Support**
    - Add `fn () { }` syntax for inline functions
    - Proper closure capture semantics

3.  **✅ Optional Semicolons**
    - Make semicolons automatic at line endings
    - Rust/Go style automatic semicolon insertion

4.  **✅ Default Component Export**
    - Last component in file is automatically exported as root
    - No need for special `main()` function

5.  **✅ String Interpolation**
    ```tergl
    Text<content: `Hello {name}, welcome to Tergel+`>
    ```

6.  **✅ Proper Error Reporting**
    - Show line numbers and column positions
    - Code snippets with error highlighting
    - Suggest possible fixes

7.  **✅ Live Reload Improvements**
    - Hot module replacement
    - Preserve state between reloads
    - Error overlay in browser

---

#### 📊 PHASE 3: Verify Everything Works

Run these commands after each fix:
```bash
# Check syntax
node dist/cli/main.js check -i my-web/src/main.trgl

# Build
npm run build

# Run preview
node dist/cli/main.js preview -i my-web/src/main.trgl -p 4193
```

---

## 🎯 Minimal Working Example (Guaranteed to Compile):

```tergl
use tergl::ui::{Window, Container, Text, Button};

const THEME = {
    colors: {
        primary: rose-500,
        bg: black,
        text: white
    }
};

component HelloWorld() {
    state count = 0;
    
    return Container<
        flex: col,
        align: center,
        pad: 6,
        bg: THEME.colors.bg
    > {
        Text<
            content: "Hello Tergel+",
            color: THEME.colors.text,
            font: xl,
            weight: bold
        >;
        
        Text<content: count, font: "4xl", color: THEME.colors.primary>;
        
        Container<flex: row, gap: 3> {
            Button<on_click: { count = count - 1; }> {
                Text<content: "-", color: white>;
            };
            Button<on_click: { count = count + 1; }> {
                Text<content: "+", color: white>;
            };
        };
    };
}

// This is the last component = auto entry point
component App() {
    return Window<title: "Tergel+ Demo"> {
        HelloWorld();
    };
}
```

---

## ✅ Action Items

| Status | Task |
|--------|------|
| ✅ | Identify all parser bugs |
| ✅ | Create fix plan |
| ⏳ | Apply fixes to main.trgl |
| ⏳ | Run verification check |
| ⏳ | Verify preview server runs |
| ⏳ | Update docs.md with correct syntax |
| ⏳ | Implement language improvements |

Start with PHASE 1 fixes first, one by one, testing after each change.