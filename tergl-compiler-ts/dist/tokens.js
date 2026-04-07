"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keywordFromIdent = keywordFromIdent;
exports.typeKeywordFromIdent = typeKeywordFromIdent;
exports.tokenKindToString = tokenKindToString;
exports.isTokenKind = isTokenKind;
function keywordFromIdent(ident) {
    const keywords = [
        'let', 'mut', 'const', 'auto', 'fn', 'component', 'state', 'computed',
        'trait', 'impl', 'struct', 'enum', 'match', 'if', 'else', 'for', 'in',
        'while', 'loop', 'break', 'continue', 'return', 'use', 'unsafe', 'async',
        'await', 'pub', 'mod', 'as', 'true', 'false',
    ];
    if (keywords.includes(ident))
        return ident;
    return undefined;
}
function typeKeywordFromIdent(ident) {
    const types = [
        'int', 'u8', 'u16', 'u32', 'u64', 'i8', 'i16', 'i32', 'i64',
        'f32', 'f64', 'bool', 'char', 'string', 'void',
    ];
    if (types.includes(ident))
        return ident;
    return undefined;
}
function tokenKindToString(kind) {
    switch (kind.type) {
        case 'IntLiteral': return `int(${kind.value})`;
        case 'FloatLiteral': return `float(${kind.value})`;
        case 'StringLiteral': return `string("${kind.value}")`;
        case 'CharLiteral': return `char('${kind.value}')`;
        case 'BoolLiteral': return `bool(${kind.value})`;
        case 'Ident': return `ident(${kind.value})`;
        case 'UtilityKey': return `util_key(${kind.value})`;
        case 'UtilityValue': return `util_val(${kind.value})`;
        case 'Keyword': return `kw(${kind.value})`;
        case 'TypeKeyword': return `type(${kind.value})`;
        case 'Operator': return `op(${kind.value})`;
        case 'Delimiter': return `delim(${kind.value})`;
        case 'Eof': return 'eof';
        case 'Newline': return 'newline';
        case 'Whitespace': return 'whitespace';
        case 'Comment': return 'comment';
    }
}
function isTokenKind(kind, expected) {
    switch (kind.type) {
        case 'Keyword': return kind.value === expected;
        case 'TypeKeyword': return kind.value === expected;
        case 'Operator': return kind.value === expected;
        case 'Delimiter': return kind.value === expected;
        case 'Ident': return kind.value === expected;
        default: return kind.type === expected;
    }
}
//# sourceMappingURL=tokens.js.map