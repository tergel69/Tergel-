"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const commands_1 = require("./commands");
const args = process.argv.slice(2);
const command = args[0];
function parseArg(name) {
    const idx = args.indexOf(name);
    if (idx !== -1 && idx + 1 < args.length) {
        return args[idx + 1];
    }
    return undefined;
}
function hasFlag(name) {
    return args.includes(name);
}
try {
    switch (command) {
        case 'build':
            (0, commands_1.cmdBuild)(parseArg('-i') || parseArg('--input'), parseArg('-o') || parseArg('--out'), parseArg('-t') || parseArg('--target') || 'native', hasFlag('--release') || hasFlag('-r'));
            break;
        case 'run':
            (0, commands_1.cmdRun)(parseArg('-i') || parseArg('--input'), args.slice(args.indexOf('--') + 1));
            break;
        case 'check':
            (0, commands_1.cmdCheck)(parseArg('-i') || parseArg('--input'));
            break;
        case 'test':
            (0, commands_1.cmdTest)(parseArg('-i') || parseArg('--input'));
            break;
        case 'preview':
            (0, commands_1.cmdPreview)(parseArg('-i') || parseArg('--input'), parseArg('-p') || parseArg('--port'));
            break;
        case 'fmt':
            (0, commands_1.cmdFmt)(parseArg('-i') || parseArg('--input'), hasFlag('--check'));
            break;
        case 'lint':
            (0, commands_1.cmdLint)(parseArg('-i') || parseArg('--input'));
            break;
        case 'init':
            (0, commands_1.cmdInit)(parseArg('-n') || parseArg('--name'), parseArg('--template'));
            break;
        case 'add':
            if (args[1]) {
                (0, commands_1.cmdAdd)(args[1]);
            }
            else {
                console.error('Usage: trglc add <dependency>');
                process.exit(1);
            }
            break;
        default:
            console.log(`Tergel+ Compiler v0.1.0

Usage: trglc <command> [options]

Commands:
  build     Build the project
  run       Build and run the project
  check     Type-check without emitting binary
  test      Run local .trgl test suites
  preview   Live React browser preview for a .trgl file
  fmt       Format source files
  lint      Run the linter
  init      Initialize a new package (app/web/game/docs)
  add       Add a dependency

Options:
  -i, --input <path>    Input file path
  -o, --out <path>      Output directory
  -t, --target <target> Target (native, wasm)
  -r, --release         Release mode
  -p, --port <port>     Preview server port (default: 4173)
  -i, --input <path>    For test: file or directory (default: examples + tests)
  --check               Check formatting without modifying
  -n, --name <name>     Package name
  --template <kind>     Init template: app | web | game | docs`);
            break;
    }
}
catch (e) {
    if (e instanceof Error) {
        console.error(`Error: ${e.message}`);
        process.exit(1);
    }
}
//# sourceMappingURL=main.js.map