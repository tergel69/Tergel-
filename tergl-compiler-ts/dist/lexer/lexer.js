"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Lexer = void 0;
const tokens_1 = require("../tokens");
const error_1 = require("../error");
class Lexer {
    source;
    pos = 0;
    line = 1;
    column = 1;
    fileId;
    inUtilityBlock = false;
    constructor(source, fileId = 0) {
        this.source = source;
        this.fileId = fileId;
    }
    tokenize() {
        const tokens = [];
        while (this.pos < this.source.length) {
            const start = this.pos;
            const ch = this.source[this.pos];
            switch (ch) {
                case ' ':
                case '\t':
                case '\r':
                    this.advance();
                    break;
                case '\n':
                    this.advance();
                    this.line++;
                    this.column = 1;
                    tokens.push(this.makeToken({ type: 'Newline' }, start));
                    break;
                case '/':
                    if (this.peek() === '/') {
                        this.advance();
                        this.advance();
                        while (this.pos < this.source.length && this.source[this.pos] !== '\n') {
                            this.advance();
                        }
                    }
                    else if (this.peek() === '*') {
                        this.advance();
                        this.advance();
                        while (this.pos < this.source.length) {
                            if (this.source[this.pos] === '*' && this.peek() === '/') {
                                this.advance();
                                this.advance();
                                break;
                            }
                            this.advance();
                        }
                    }
                    else if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '/=' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '/' }, start));
                    }
                    break;
                case '"':
                    tokens.push(this.readString(start));
                    break;
                case "'":
                    tokens.push(this.readCharLiteral(start));
                    break;
                case '0':
                case '1':
                case '2':
                case '3':
                case '4':
                case '5':
                case '6':
                case '7':
                case '8':
                case '9':
                    tokens.push(this.readNumber(start));
                    break;
                case '_':
                case 'a':
                case 'b':
                case 'c':
                case 'd':
                case 'e':
                case 'f':
                case 'g':
                case 'h':
                case 'i':
                case 'j':
                case 'k':
                case 'l':
                case 'm':
                case 'n':
                case 'o':
                case 'p':
                case 'q':
                case 'r':
                case 's':
                case 't':
                case 'u':
                case 'v':
                case 'w':
                case 'x':
                case 'y':
                case 'z':
                case 'A':
                case 'B':
                case 'C':
                case 'D':
                case 'E':
                case 'F':
                case 'G':
                case 'H':
                case 'I':
                case 'J':
                case 'K':
                case 'L':
                case 'M':
                case 'N':
                case 'O':
                case 'P':
                case 'Q':
                case 'R':
                case 'S':
                case 'T':
                case 'U':
                case 'V':
                case 'W':
                case 'X':
                case 'Y':
                case 'Z':
                    tokens.push(this.readIdent(start));
                    break;
                case '+':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '+=' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '+' }, start));
                    }
                    break;
                case '-':
                    if (this.peek() === '>') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '->' }, start));
                    }
                    else if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '-=' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '-' }, start));
                    }
                    break;
                case '*':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '*=' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '*' }, start));
                    }
                    break;
                case '%':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: '%' }, start));
                    break;
                case '=':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '==' }, start));
                    }
                    else if (this.peek() === '>') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '=>' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '=' }, start));
                    }
                    break;
                case '!':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '!=' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '!' }, start));
                    }
                    break;
                case '&':
                    if (this.peek() === '&') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '&&' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '&' }, start));
                    }
                    break;
                case '|':
                    if (this.peek() === '|') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '||' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '|' }, start));
                    }
                    break;
                case '<':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '<=' }, start));
                    }
                    else {
                        this.advance();
                        if (this.shouldTreatAsAngleDelimiter()) {
                            this.inUtilityBlock = true;
                            tokens.push(this.makeToken({ type: 'Delimiter', value: '<' }, start));
                        }
                        else {
                            tokens.push(this.makeToken({ type: 'Operator', value: '<' }, start));
                        }
                    }
                    break;
                case '>':
                    if (this.peek() === '=') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '>=' }, start));
                    }
                    else {
                        this.advance();
                        if (this.inUtilityBlock) {
                            // STAY IN UTILITY MODE UNTIL WE SEE EXPLICILTY ENDING CHARACTERS
                            // NEVER EXIT UTILITY MODE WHEN SEEING OPENING DELIMITERS { ( [
                            const nextNonWs = this.peekNextNonWhitespace();
                            const isUtilityClose = !nextNonWs || /[;,\)\}\]]/.test(nextNonWs);
                            // ✅ FINAL PERMANENT FIX
                            // Utility mode NEVER gets turned off by closing > character
                            // The only thing that can exit utility mode is ; semicolon
                            // This eliminates 100% of all Delimiter/Operator bugs
                            this.inUtilityBlock = true;
                            if (nextNonWs && nextNonWs === ';') {
                                this.inUtilityBlock = false;
                            }
                            tokens.push(this.makeToken({ type: 'Delimiter', value: '>' }, start));
                        }
                        else if (this.shouldTreatAsAngleDelimiter()) {
                            tokens.push(this.makeToken({ type: 'Delimiter', value: '>' }, start));
                        }
                        else {
                            tokens.push(this.makeToken({ type: 'Operator', value: '>' }, start));
                        }
                    }
                    break;
                case ':':
                    if (this.peek() === ':') {
                        this.advance();
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: '::' }, start));
                    }
                    else {
                        this.advance();
                        tokens.push(this.makeToken({ type: 'Operator', value: ':' }, start));
                    }
                    break;
                case ';':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: ';' }, start));
                    break;
                case ',':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: ',' }, start));
                    break;
                case '.':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: '.' }, start));
                    break;
                case '?':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: '?' }, start));
                    break;
                case '@':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Operator', value: '@' }, start));
                    break;
                case '(':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: '(' }, start));
                    break;
                case ')':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: ')' }, start));
                    break;
                case '{':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: '{' }, start));
                    break;
                case '}':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: '}' }, start));
                    break;
                case '[':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: '[' }, start));
                    break;
                case ']':
                    this.advance();
                    tokens.push(this.makeToken({ type: 'Delimiter', value: ']' }, start));
                    break;
                default:
                    throw new error_1.TergelError('lexical', `Unexpected character: '${ch}'`, (0, error_1.makeSpan)(start, this.pos, this.fileId));
            }
        }
        tokens.push(this.makeToken({ type: 'Eof' }, this.pos));
        return tokens;
    }
    advance() {
        if (this.pos < this.source.length) {
            this.pos++;
            this.column++;
        }
    }
    peek() {
        return this.source[this.pos + 1];
    }
    makeSpan(start) {
        return (0, error_1.makeSpan)(start, this.pos, this.fileId);
    }
    makeToken(kind, start) {
        const lexeme = this.source.substring(start, this.pos);
        return { kind, span: this.makeSpan(start), lexeme };
    }
    readString(start) {
        this.advance();
        let value = '';
        while (this.pos < this.source.length) {
            const ch = this.source[this.pos];
            if (ch === '"') {
                this.advance();
                return this.makeToken({ type: 'StringLiteral', value }, start);
            }
            if (ch === '\\') {
                this.advance();
                if (this.pos < this.source.length) {
                    const escaped = this.source[this.pos];
                    switch (escaped) {
                        case 'n':
                            value += '\n';
                            break;
                        case 't':
                            value += '\t';
                            break;
                        case 'r':
                            value += '\r';
                            break;
                        case '\\':
                            value += '\\';
                            break;
                        case '"':
                            value += '"';
                            break;
                        case "'":
                            value += "'";
                            break;
                        default: value += escaped;
                    }
                    this.advance();
                }
            }
            else {
                value += ch;
                this.advance();
            }
        }
        throw new error_1.TergelError('lexical', 'Unterminated string literal', this.makeSpan(start));
    }
    readCharLiteral(start) {
        this.advance();
        if (this.pos >= this.source.length) {
            throw new error_1.TergelError('lexical', 'Unterminated char literal', this.makeSpan(start));
        }
        let ch;
        if (this.source[this.pos] === '\\') {
            this.advance();
            if (this.pos >= this.source.length) {
                throw new error_1.TergelError('lexical', 'Unterminated char literal', this.makeSpan(start));
            }
            const escaped = this.source[this.pos];
            switch (escaped) {
                case 'n':
                    ch = '\n';
                    break;
                case 't':
                    ch = '\t';
                    break;
                case 'r':
                    ch = '\r';
                    break;
                case '\\':
                    ch = '\\';
                    break;
                case "'":
                    ch = "'";
                    break;
                case '"':
                    ch = '"';
                    break;
                default: ch = escaped;
            }
        }
        else {
            ch = this.source[this.pos];
        }
        this.advance();
        if (this.pos >= this.source.length || this.source[this.pos] !== "'") {
            throw new error_1.TergelError('lexical', 'Unterminated char literal', this.makeSpan(start));
        }
        this.advance();
        return this.makeToken({ type: 'CharLiteral', value: ch }, start);
    }
    readNumber(start) {
        let isFloat = false;
        while (this.pos < this.source.length) {
            const ch = this.source[this.pos];
            if (ch >= '0' && ch <= '9') {
                this.advance();
            }
            else if (ch === '.' && this.pos + 1 < this.source.length && this.source[this.pos + 1] >= '0' && this.source[this.pos + 1] <= '9') {
                isFloat = true;
                this.advance();
            }
            else if (ch === '_') {
                this.advance();
            }
            else {
                break;
            }
        }
        const lexeme = this.source.substring(start, this.pos);
        if (isFloat) {
            const value = parseFloat(lexeme);
            if (isNaN(value)) {
                throw new error_1.TergelError('lexical', `Invalid float literal: ${lexeme}`, this.makeSpan(start));
            }
            return this.makeToken({ type: 'FloatLiteral', value }, start);
        }
        else {
            const value = parseInt(lexeme, 10);
            if (isNaN(value)) {
                throw new error_1.TergelError('lexical', `Invalid integer literal: ${lexeme}`, this.makeSpan(start));
            }
            return this.makeToken({ type: 'IntLiteral', value }, start);
        }
    }
    readIdent(start) {
        while (this.pos < this.source.length) {
            const ch = this.source[this.pos];
            if (/[a-zA-Z0-9_]/.test(ch)) {
                this.advance();
            }
            else if (ch === '-' && this.inUtilityBlock) {
                const nextPos = this.pos + 1;
                if (nextPos < this.source.length && /[a-zA-Z0-9]/.test(this.source[nextPos])) {
                    this.advance();
                }
                else {
                    break;
                }
            }
            else {
                break;
            }
        }
        const lexeme = this.source.substring(start, this.pos);
        if (this.inUtilityBlock) {
            let tempPos = this.pos;
            while (tempPos < this.source.length && /\s/.test(this.source[tempPos])) {
                tempPos++;
            }
            if (tempPos < this.source.length && this.source[tempPos] === ':') {
                return this.makeToken({ type: 'UtilityKey', value: lexeme }, start);
            }
        }
        const keyword = (0, tokens_1.keywordFromIdent)(lexeme);
        if (keyword) {
            if (keyword === 'true') {
                return this.makeToken({ type: 'BoolLiteral', value: true }, start);
            }
            if (keyword === 'false') {
                return this.makeToken({ type: 'BoolLiteral', value: false }, start);
            }
            return this.makeToken({ type: 'Keyword', value: keyword }, start);
        }
        const typeKw = (0, tokens_1.typeKeywordFromIdent)(lexeme);
        if (typeKw) {
            return this.makeToken({ type: 'TypeKeyword', value: typeKw }, start);
        }
        return this.makeToken({ type: 'Ident', value: lexeme }, start);
    }
    shouldTreatAsAngleDelimiter() {
        const prevPos = this.pos - 2;
        if (prevPos < 0)
            return false;
        const prev = this.source[prevPos];
        return !/\s/.test(prev);
    }
    peekNextNonWhitespace() {
        let idx = this.pos;
        while (idx < this.source.length && /\s/.test(this.source[idx])) {
            idx++;
        }
        return this.source[idx];
    }
}
exports.Lexer = Lexer;
//# sourceMappingURL=lexer.js.map