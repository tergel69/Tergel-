"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.cmdBuild = cmdBuild;
exports.cmdRun = cmdRun;
exports.cmdCheck = cmdCheck;
exports.cmdTest = cmdTest;
exports.cmdPreview = cmdPreview;
exports.cmdFmt = cmdFmt;
exports.cmdLint = cmdLint;
exports.cmdInit = cmdInit;
exports.cmdAdd = cmdAdd;
const lexer_1 = require("../lexer/lexer");
const parser_1 = require("../parser/parser");
const typeChecker_1 = require("../semantic/typeChecker");
const irBuilder_1 = require("../ir/irBuilder");
const error_1 = require("../error");
const reactPreview_1 = require("../preview/reactPreview");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function readSource(input) {
    const filePath = input || 'src/main.trgl';
    const source = fs.readFileSync(filePath, 'utf-8');
    return { source, filePath };
}
function compile(source, fileId = 0) {
    const lexer = new lexer_1.Lexer(source, fileId);
    const tokens = lexer.tokenize();
    const parser = new parser_1.Parser(tokens);
    const module = parser.parseModule();
    const checker = new typeChecker_1.TypeChecker();
    checker.checkModule(module);
    const irBuilder = new irBuilder_1.IrBuilder();
    const ir = irBuilder.build(module);
    return { module, ir, checker };
}
function collectTrglFiles(inputPath) {
    if (!fs.existsSync(inputPath))
        return [];
    const stat = fs.statSync(inputPath);
    if (stat.isFile()) {
        return inputPath.endsWith('.trgl') ? [inputPath] : [];
    }
    const files = [];
    for (const entry of fs.readdirSync(inputPath, { withFileTypes: true })) {
        const fullPath = path.join(inputPath, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectTrglFiles(fullPath));
        }
        else if (entry.isFile() && entry.name.endsWith('.trgl')) {
            files.push(fullPath);
        }
    }
    return files;
}
function cmdBuild(input, out, target, release) {
    const { source, filePath } = readSource(input);
    console.log(`Compiling ${filePath}...`);
    const { ir, checker } = compile(source);
    console.log(`Generated IR with ${ir.components.length} components, ${ir.functions.length} functions`);
    console.log(`Design token registry loaded with ${checker.tokenRegistry.tokens.size} utilities`);
    console.log('Build successful!');
}
function cmdRun(input, args) {
    cmdBuild(input, undefined, 'native', false);
    console.log('Running...');
}
function cmdCheck(input) {
    const { source, filePath } = readSource(input);
    console.log(`Checking ${filePath}...`);
    compile(source);
    console.log('Check passed!');
}
function cmdTest(input) {
    const targets = input ? [input] : ['examples', 'tests'];
    const files = Array.from(new Set(targets.flatMap(target => collectTrglFiles(target)))).sort((a, b) => a.localeCompare(b));
    if (files.length === 0) {
        throw new error_1.TergelError('io', `No .trgl test files found in: ${targets.join(', ')}`);
    }
    let passed = 0;
    const failures = [];
    for (const file of files) {
        const source = fs.readFileSync(file, 'utf-8');
        const shouldFail = file.endsWith('.fail.trgl');
        try {
            compile(source);
            if (shouldFail) {
                failures.push({ file, message: 'Expected failure, but check passed' });
            }
            else {
                passed++;
                console.log(`PASS ${file}`);
            }
        }
        catch (e) {
            if (shouldFail) {
                passed++;
                console.log(`PASS ${file} (expected failure)`);
            }
            else {
                const message = e instanceof Error ? e.message : String(e);
                failures.push({ file, message });
            }
        }
    }
    const total = files.length;
    const failed = failures.length;
    console.log(`\nTest summary: ${passed}/${total} passed`);
    if (failed > 0) {
        for (const failure of failures) {
            console.error(`FAIL ${failure.file}`);
            console.error(`  ${failure.message}`);
        }
        throw new error_1.TergelError('type', `${failed} test(s) failed`);
    }
}
function cmdPreview(input, portArg) {
    const { source, filePath } = readSource(input);
    const { module } = compile(source);
    const previewHtml = (0, reactPreview_1.createReactPreviewHtml)(module, source);
    const outDir = path.resolve('.trgl-preview');
    const port = portArg ? Number(portArg) : 4173;
    if (Number.isNaN(port) || port <= 0) {
        throw new error_1.TergelError('io', `Invalid port: '${portArg}'`);
    }
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), previewHtml);
    console.log(`Preview built from ${filePath}`);
    console.log(`Output directory: ${outDir}`);
    (0, reactPreview_1.startPreviewServer)(outDir, port);
}
function cmdFmt(input, check) {
    console.log('Formatter not yet implemented');
}
function cmdLint(input) {
    console.log('Linter not yet implemented');
}
function templateSource(template) {
    if (template === 'web' || template === 'docs') {
        return `use tergl::ui::{Window, Container, Text, Button};

component DocsApp() {
    state int selected = 0;
    state int tries = 0;
    state int score = 0;

    computed string section = if selected == 0 {
        "Getting Started"
    } else if selected == 1 {
        "Core Syntax"
    } else if selected == 2 {
        "Loops + Arrays"
    } else {
        "Game + Web Patterns"
    };

    computed int progress = if tries > 0 { (score * 100) / tries } else { 0 };

    return Window<title: "Tergel+ Docs", width: 1280, height: 800> {
        Container<flex: col, gap: 5, pad: 8, bg: slate-950> {
            Text<content: "Tergel+ Documentation", color: white, font: 34, weight: bold>;
            Text<content: "Learn C++-style logic + React/Tailwind UI", color: slate-300, font: 14>;

            Container<flex: row, gap: 2> {
                Button<on_click: { selected = 0; }, bg: if selected == 0 { blue-600 } else { slate-700 }, hover: bg: slate-600, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Start", color: white, font: 13>;
                };
                Button<on_click: { selected = 1; }, bg: if selected == 1 { blue-600 } else { slate-700 }, hover: bg: slate-600, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Syntax", color: white, font: 13>;
                };
                Button<on_click: { selected = 2; tries += 1; score += 1; }, bg: if selected == 2 { blue-600 } else { slate-700 }, hover: bg: slate-600, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Loops", color: white, font: 13>;
                };
                Button<on_click: { selected = 3; tries += 1; }, bg: if selected == 3 { blue-600 } else { slate-700 }, hover: bg: slate-600, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Patterns", color: white, font: 13>;
                };
            };

            Container<pad: 6, bg: slate-900, rounded: lg, border: 1, border_color: slate-700> {
                Text<content: "Section: {section}", color: white, font: 22, weight: semibold>;
                Text<content: "Progress score: {progress}%", color: emerald-400, font: 14>;
                Text<content: "Tip: Open examples/pong.trgl and run preview.", color: slate-400, font: 12>;
            };

            Button<on_click: { selected = 0; tries = 0; score = 0; }, bg: rose-600, hover: bg: rose-500, pad_x: 4, pad_y: 2, rounded: md> {
                Text<content: "Reset Session", color: white, font: 13>;
            };
        };
    };
}

int main() {
    launch<DocsApp>();
    return 0;
}
`;
    }
    if (template === 'game') {
        return `use tergl::ui::{Window, Container, Text, Button};

component GameApp() {
    state int player_x = 10;
    state int score = 0;

    computed string status = if score >= 20 {
        "Victory"
    } else {
        "Collect points"
    };

    return Window<title: "Tergel+ Game Starter", width: 960, height: 640> {
        Container<flex: col, gap: 4, pad: 6, bg: slate-950> {
            Text<content: "Player X: {player_x}", color: slate-100, font: 18>;
            Text<content: "Score: {score} - {status}", color: emerald-300, font: 14>;

            Container<flex: row, gap: 3> {
                Button<on_click: { player_x -= 2; }, bg: slate-700, hover: bg: slate-600, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Left", color: white, font: 14>;
                };
                Button<on_click: { player_x += 2; score += 1; }, bg: emerald-600, hover: bg: emerald-500, pad_x: 4, pad_y: 2, rounded: md> {
                    Text<content: "Move + Point", color: white, font: 14>;
                };
            };
        };
    };
}

int main() {
    launch<GameApp>();
    return 0;
}
`;
    }
    return `use tergl::ui::{Window, Text};

component Main() {
    return Window<title: "My Tergel+ App", width: 800, height: 600> {
        Text<content: "Hello, Tergel+!", font: 24, weight: bold, color: slate-100>;
    };
}

int main() {
    launch<Main>();
    return 0;
}
`;
}
function cmdInit(name, template) {
    const pkgName = name || 'my-tergl-app';
    const selectedTemplate = template === 'web' || template === 'game' || template === 'docs' ? template : 'app';
    const basePath = path.resolve(pkgName);
    if (fs.existsSync(basePath)) {
        throw new error_1.TergelError('io', `Directory '${pkgName}' already exists`);
    }
    fs.mkdirSync(path.join(basePath, 'src'), { recursive: true });
    const terglToml = `[package]
name = "${pkgName}"
version = "0.1.0"
edition = "2024"

[dependencies]
`;
    fs.writeFileSync(path.join(basePath, 'tergl.toml'), terglToml);
    const mainTrgl = templateSource(selectedTemplate);
    fs.writeFileSync(path.join(basePath, 'src', 'main.trgl'), mainTrgl);
    console.log(`Initialized ${selectedTemplate} package '${pkgName}' at ${basePath}`);
}
function cmdAdd(name) {
    console.log('Dependency management not yet implemented');
}
//# sourceMappingURL=commands.js.map