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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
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
exports.Expr = exports.makeStmtNode = exports.IrBuilder = exports.DesignTokenRegistry = exports.TypeChecker = exports.Parser = exports.Lexer = void 0;
var lexer_1 = require("./lexer/lexer");
Object.defineProperty(exports, "Lexer", { enumerable: true, get: function () { return lexer_1.Lexer; } });
var parser_1 = require("./parser/parser");
Object.defineProperty(exports, "Parser", { enumerable: true, get: function () { return parser_1.Parser; } });
var typeChecker_1 = require("./semantic/typeChecker");
Object.defineProperty(exports, "TypeChecker", { enumerable: true, get: function () { return typeChecker_1.TypeChecker; } });
var tokenRegistry_1 = require("./semantic/tokenRegistry");
Object.defineProperty(exports, "DesignTokenRegistry", { enumerable: true, get: function () { return tokenRegistry_1.DesignTokenRegistry; } });
var irBuilder_1 = require("./ir/irBuilder");
Object.defineProperty(exports, "IrBuilder", { enumerable: true, get: function () { return irBuilder_1.IrBuilder; } });
__exportStar(require("./ast/types"), exports);
var statements_1 = require("./ast/statements");
Object.defineProperty(exports, "makeStmtNode", { enumerable: true, get: function () { return statements_1.makeStmtNode; } });
__exportStar(require("./ast/components"), exports);
__exportStar(require("./ast/module"), exports);
__exportStar(require("./ir/irTypes"), exports);
__exportStar(require("./error"), exports);
__exportStar(require("./tokens"), exports);
const Expr = __importStar(require("./ast/expressions"));
exports.Expr = Expr;
//# sourceMappingURL=index.js.map