"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TergelError = void 0;
exports.makeSpan = makeSpan;
exports.unknownSpan = unknownSpan;
function makeSpan(start, end, file = 0) {
    return { start, end, file };
}
function unknownSpan() {
    return { start: 0, end: 0, file: 0 };
}
class TergelError extends Error {
    kind;
    span;
    constructor(kind, message, span) {
        super(message);
        this.kind = kind;
        this.span = span;
        this.name = `Tergel${kind.charAt(0).toUpperCase() + kind.slice(1)}Error`;
    }
}
exports.TergelError = TergelError;
//# sourceMappingURL=error.js.map