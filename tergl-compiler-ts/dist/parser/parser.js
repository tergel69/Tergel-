"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Parser = void 0;
const error_1 = require("../error");
const expressions_1 = require("../ast/expressions");
const statements_1 = require("../ast/statements");
function tv(token) {
    const k = token.kind;
    if ('value' in k)
        return k.value;
    return undefined;
}
class Parser {
    tokens;
    pos = 0;
    constructor(tokens) {
        this.tokens = tokens;
    }
    parseModule() {
        const items = [];
        while (!this.isAtEnd()) {
            if (this.check('Keyword', 'use'))
                items.push({ kind: 'use', value: this.parseUse() });
            else if (this.check('Keyword', 'component'))
                items.push({ kind: 'component', value: this.parseComponent() });
            else if (this.check('Keyword', 'fn'))
                items.push({ kind: 'function', value: this.parseFunction() });
            else if (this.isCStyleFunctionDecl())
                items.push({ kind: 'function', value: this.parseCStyleFunction() });
            else if (this.check('Keyword', 'struct'))
                items.push({ kind: 'struct', value: this.parseStruct() });
            else if (this.check('Keyword', 'enum'))
                items.push({ kind: 'enum', value: this.parseEnum() });
            else if (this.check('Keyword', 'trait'))
                items.push({ kind: 'trait', value: this.parseTrait() });
            else if (this.check('Keyword', 'impl'))
                items.push({ kind: 'impl', value: this.parseImpl() });
            else if (this.check('Keyword', 'mod'))
                items.push({ kind: 'mod', value: this.parseMod() });
            else
                this.advance();
        }
        return { items, fileId: 0, source: '' };
    }
    parseUse() {
        const span = this.currentSpan();
        this.expect('Keyword', 'use');
        const path = [];
        if (this.current().kind.type === 'Ident') {
            path.push(tv(this.current()));
            this.advance();
        }
        else
            throw this.err("Expected identifier after 'use'");
        while (this.check('Operator', '::')) {
            this.advance();
            if (this.check('Delimiter', '{'))
                break;
            if (this.current().kind.type === 'Ident') {
                path.push(tv(this.current()));
                this.advance();
            }
            else
                throw this.err("Expected identifier after '::'");
        }
        let items = null;
        if (this.check('Delimiter', '{')) {
            this.advance();
            const il = [];
            while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
                if (this.current().kind.type === 'Ident') {
                    il.push(tv(this.current()));
                    this.advance();
                }
                if (this.check('Operator', ','))
                    this.advance();
            }
            this.expect('Delimiter', '}');
            items = il;
        }
        let alias = null;
        if (this.check('Keyword', 'as')) {
            this.advance();
            if (this.current().kind.type === 'Ident') {
                alias = tv(this.current());
                this.advance();
            }
        }
        this.expectSemicolon();
        return { path, alias, items, span };
    }
    parseComponent() {
        const span = this.currentSpan();
        this.expect('Keyword', 'component');
        const name = this.parseIdent();
        this.expect('Delimiter', '(');
        const params = [];
        while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
            const ps = this.currentSpan();
            const pn = this.parseIdent();
            this.expect('Operator', ':');
            const pt = this.parseType();
            params.push({ name: pn, ty: { ty: pt, span: ps }, span: ps });
            if (this.check('Operator', ','))
                this.advance();
        }
        this.expect('Delimiter', ')');
        const body = this.parseComponentBody();
        return { name, params, body, span };
    }
    parseComponentBody() {
        this.expect('Delimiter', '{');
        const declarations = [];
        let returnExpr = null;
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            if (this.check('Keyword', 'state')) {
                const s = this.parseState();
                declarations.push((0, statements_1.makeStmtNode)({ kind: 'state', name: s.name, ty: s.ty, initializer: s.initializer }, this.currentSpan()));
            }
            else if (this.check('Keyword', 'computed')) {
                const c = this.parseComputed();
                declarations.push((0, statements_1.makeStmtNode)({ kind: 'computed', name: c.name, ty: c.ty, body: c.body }, this.currentSpan()));
            }
            else if (this.check('Keyword', 'let')) {
                const l = this.parseLet();
                declarations.push((0, statements_1.makeStmtNode)({ kind: 'let', isMut: l.isMut, isConst: l.isConst, pattern: l.pattern, ty: l.ty, initializer: l.initializer }, this.currentSpan()));
            }
            else if (this.check('Keyword', 'fn')) {
                this.parseFunction();
            }
            else if (this.isCStyleFunctionDecl()) {
                this.parseCStyleFunction();
            }
            else if (this.check('Keyword', 'return')) {
                returnExpr = this.parseReturnExpr();
                if (this.check('Operator', ';'))
                    this.advance();
            }
            else {
                const e = this.parseExpression();
                declarations.push((0, statements_1.makeStmtNode)({ kind: 'expr', expr: e }, this.currentSpan()));
                if (this.check('Operator', ';'))
                    this.advance();
            }
        }
        this.expect('Delimiter', '}');
        return { declarations, returnExpr };
    }
    parseState() {
        this.expect('Keyword', 'state');
        let ty = null;
        let name = '';
        if (this.current().kind.type === 'TypeKeyword') {
            ty = { ty: this.parseType(), span: this.currentSpan() };
            name = this.parseIdent();
        }
        else {
            name = this.parseIdent();
        }
        if (!ty && this.check('Operator', ':')) {
            this.advance();
            ty = { ty: this.parseType(), span: this.currentSpan() };
        }
        this.expect('Operator', '=');
        const initializer = this.parseExpression();
        this.expectSemicolon();
        return { name, ty, initializer };
    }
    parseComputed() {
        this.expect('Keyword', 'computed');
        let ty = null;
        let name = '';
        if (this.current().kind.type === 'TypeKeyword') {
            ty = { ty: this.parseType(), span: this.currentSpan() };
            name = this.parseIdent();
        }
        else {
            name = this.parseIdent();
        }
        if (!ty && this.check('Operator', ':')) {
            this.advance();
            ty = { ty: this.parseType(), span: this.currentSpan() };
        }
        this.expect('Operator', '=');
        const body = this.parseExpression();
        this.expectSemicolon();
        return { name, ty, body };
    }
    parseLet() {
        this.expect('Keyword', 'let');
        const isMut = this.check('Keyword', 'mut') && (this.advance(), true);
        let pattern;
        if (this.current().kind.type === 'Ident') {
            pattern = { kind: 'ident', name: tv(this.current()) };
            this.advance();
        }
        else
            throw this.err('Expected identifier in let binding');
        let ty = null;
        if (this.check('Operator', ':')) {
            this.advance();
            ty = { ty: this.parseType(), span: this.currentSpan() };
        }
        let initializer = null;
        if (this.check('Operator', '=')) {
            this.advance();
            initializer = this.parseExpression();
        }
        this.expectSemicolon();
        return { isMut, isConst: false, pattern, ty, initializer };
    }
    parseFunction() {
        const span = this.currentSpan();
        this.expect('Keyword', 'fn');
        const name = this.parseIdent();
        return this.parseFunctionBody(span, name, null);
    }
    parseCStyleFunction() {
        const span = this.currentSpan();
        const returnType = { ty: this.parseType(), span };
        const name = this.parseIdent();
        return this.parseFunctionBody(span, name, returnType);
    }
    parseFunctionBody(span, name, explicitReturnType) {
        this.expect('Delimiter', '(');
        const params = [];
        while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
            const ps = this.currentSpan();
            const pn = this.parseIdent();
            this.expect('Operator', ':');
            const pt = this.parseType();
            params.push({ name: pn, ty: { ty: pt, span: ps }, span: ps });
            if (this.check('Operator', ','))
                this.advance();
        }
        this.expect('Delimiter', ')');
        let returnType = explicitReturnType;
        if (this.check('Operator', '->')) {
            this.advance();
            returnType = { ty: this.parseType(), span: this.currentSpan() };
        }
        const signature = { name, params, returnType, isAsync: false, isPub: false, span };
        const body = this.parseBlockStmts();
        return { signature, body };
    }
    parseStruct() {
        const span = this.currentSpan();
        this.expect('Keyword', 'struct');
        const name = this.parseIdent();
        this.expect('Delimiter', '{');
        const fields = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            const fs = this.currentSpan();
            const fn = this.parseIdent();
            this.expect('Operator', ':');
            const ft = this.parseType();
            fields.push({ name: fn, ty: { ty: ft, span: fs }, span: fs });
            if (this.check('Operator', ','))
                this.advance();
        }
        this.expect('Delimiter', '}');
        return { name, fields, span };
    }
    parseEnum() {
        const span = this.currentSpan();
        this.expect('Keyword', 'enum');
        const name = this.parseIdent();
        this.expect('Delimiter', '{');
        const variants = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            const vs = this.currentSpan();
            const vn = this.parseIdent();
            let data = null;
            if (this.check('Delimiter', '(')) {
                this.advance();
                const types = [];
                while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                    types.push({ ty: this.parseType(), span: this.currentSpan() });
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', ')');
                data = { kind: 'tuple', types };
            }
            else if (this.check('Delimiter', '{')) {
                this.advance();
                const fields = [];
                while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
                    const fs = this.currentSpan();
                    const fn = this.parseIdent();
                    this.expect('Operator', ':');
                    const ft = this.parseType();
                    fields.push({ name: fn, ty: { ty: ft, span: fs }, span: fs });
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', '}');
                data = { kind: 'struct', fields };
            }
            variants.push({ name: vn, data, span: vs });
            if (this.check('Operator', ','))
                this.advance();
        }
        this.expect('Delimiter', '}');
        return { name, variants, span };
    }
    parseTrait() {
        const span = this.currentSpan();
        this.expect('Keyword', 'trait');
        const name = this.parseIdent();
        this.expect('Delimiter', '{');
        const methods = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            if (this.check('Keyword', 'fn')) {
                const fs = this.currentSpan();
                this.advance();
                const fn = this.parseIdent();
                this.expect('Delimiter', '(');
                const params = [];
                while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                    const ps = this.currentSpan();
                    const pn = this.parseIdent();
                    this.expect('Operator', ':');
                    const pt = this.parseType();
                    params.push({ name: pn, ty: { ty: pt, span: ps }, span: ps });
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', ')');
                let rt = null;
                if (this.check('Operator', '->')) {
                    this.advance();
                    rt = { ty: this.parseType(), span: this.currentSpan() };
                }
                methods.push({ name: fn, params, returnType: rt, isAsync: false, isPub: false, span: fs });
                if (this.check('Operator', ';'))
                    this.advance();
            }
            else
                this.advance();
        }
        this.expect('Delimiter', '}');
        return { name, methods, span };
    }
    parseImpl() {
        const span = this.currentSpan();
        this.expect('Keyword', 'impl');
        let target;
        if (this.current().kind.type === 'Ident') {
            const tn = tv(this.current());
            this.advance();
            if (this.check('Keyword', 'for')) {
                this.advance();
                target = { kind: 'trait', traitName: tn, ty: this.parseType() };
            }
            else
                target = { kind: 'type', ty: { kind: 'custom', name: tn } };
        }
        else
            target = { kind: 'type', ty: this.parseType() };
        this.expect('Delimiter', '{');
        const methods = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            if (this.check('Keyword', 'fn'))
                methods.push(this.parseFunction());
            else
                this.advance();
        }
        this.expect('Delimiter', '}');
        return { target, methods, span };
    }
    parseMod() {
        const span = this.currentSpan();
        this.expect('Keyword', 'mod');
        const name = this.parseIdent();
        this.expectSemicolon();
        return { name, span };
    }
    parseReturnExpr() {
        const span = this.currentSpan();
        this.expect('Keyword', 'return');
        let value = null;
        if (!this.check('Operator', ';') && !this.check('Delimiter', '}') && !this.isAtEnd())
            value = this.parseExpression();
        return (0, expressions_1.makeExprNode)({ kind: 'return', value }, span);
    }
    parseType() {
        const t = this.current();
        if (t.kind.type === 'TypeKeyword') {
            const n = tv(t);
            this.advance();
            return { kind: 'primitive', name: n };
        }
        if (t.kind.type === 'Ident') {
            const tn = tv(t);
            this.advance();
            if (this.check('Delimiter', '<')) {
                this.advance();
                const args = [];
                while (!this.check('Delimiter', '>') && !this.isAtEnd()) {
                    args.push(this.parseType());
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', '>');
                return { kind: 'generic', name: tn, args };
            }
            return { kind: 'custom', name: tn };
        }
        throw this.err('Expected type');
    }
    parseExpression() { return this.parseAssignment(); }
    parseAssignment() {
        const left = this.parseOr();
        if (this.check('Operator', '=')) {
            const s = this.currentSpan();
            this.advance();
            const v = this.parseAssignment();
            return (0, expressions_1.makeExprNode)({ kind: 'assignment', target: left, op: 'assign', value: v }, s);
        }
        if (this.check('Operator', '+=')) {
            const s = this.currentSpan();
            this.advance();
            const v = this.parseAssignment();
            return (0, expressions_1.makeExprNode)({ kind: 'assignment', target: left, op: 'addAssign', value: v }, s);
        }
        if (this.check('Operator', '-=')) {
            const s = this.currentSpan();
            this.advance();
            const v = this.parseAssignment();
            return (0, expressions_1.makeExprNode)({ kind: 'assignment', target: left, op: 'subAssign', value: v }, s);
        }
        return left;
    }
    parseOr() { let l = this.parseAnd(); while (this.check('Operator', '||')) {
        const s = this.currentSpan();
        this.advance();
        const r = this.parseAnd();
        l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op: 'or', right: r }, s);
    } return l; }
    parseAnd() { let l = this.parseEquality(); while (this.check('Operator', '&&')) {
        const s = this.currentSpan();
        this.advance();
        const r = this.parseEquality();
        l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op: 'and', right: r }, s);
    } return l; }
    parseEquality() { let l = this.parseComparison(); while (this.check('Operator', '==') || this.check('Operator', '!=')) {
        const s = this.currentSpan();
        const op = this.check('Operator', '==') ? (this.advance(), 'eq') : (this.advance(), 'neq');
        const r = this.parseComparison();
        l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op, right: r }, s);
    } return l; }
    parseComparison() {
        let l = this.parseTerm();
        while (this.check('Operator', '<') || this.check('Operator', '>') || this.check('Operator', '<=') || this.check('Operator', '>=') || this.isAngleComparisonDelimiter('<') || this.isAngleComparisonDelimiter('>')) {
            const s = this.currentSpan();
            let op;
            if (this.check('Operator', '<') || this.isAngleComparisonDelimiter('<')) {
                this.advance();
                op = 'lt';
            }
            else if (this.check('Operator', '>') || this.isAngleComparisonDelimiter('>')) {
                this.advance();
                op = 'gt';
            }
            else if (this.check('Operator', '<=')) {
                this.advance();
                op = 'le';
            }
            else {
                this.advance();
                op = 'ge';
            }
            const r = this.parseTerm();
            l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op, right: r }, s);
        }
        return l;
    }
    parseTerm() { let l = this.parseFactor(); while (this.check('Operator', '+') || this.check('Operator', '-')) {
        const s = this.currentSpan();
        const op = this.check('Operator', '+') ? (this.advance(), 'add') : (this.advance(), 'sub');
        const r = this.parseFactor();
        l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op, right: r }, s);
    } return l; }
    parseFactor() { let l = this.parseUnary(); while (this.check('Operator', '*') || this.check('Operator', '/') || this.check('Operator', '%')) {
        const s = this.currentSpan();
        let op;
        if (this.check('Operator', '*')) {
            this.advance();
            op = 'mul';
        }
        else if (this.check('Operator', '/')) {
            this.advance();
            op = 'div';
        }
        else {
            this.advance();
            op = 'mod';
        }
        const r = this.parseUnary();
        l = (0, expressions_1.makeExprNode)({ kind: 'binary', left: l, op, right: r }, s);
    } return l; }
    parseUnary() { if (this.check('Operator', '-')) {
        const s = this.currentSpan();
        this.advance();
        const o = this.parseUnary();
        return (0, expressions_1.makeExprNode)({ kind: 'unary', op: 'neg', operand: o }, s);
    } if (this.check('Operator', '!')) {
        const s = this.currentSpan();
        this.advance();
        const o = this.parseUnary();
        return (0, expressions_1.makeExprNode)({ kind: 'unary', op: 'not', operand: o }, s);
    } return this.parsePostfix(); }
    parsePostfix() {
        let expr = this.parsePrimary();
        while (true) {
            if (this.check('Operator', '.')) {
                this.advance();
                if (this.current().kind.type === 'Ident') {
                    const field = tv(this.current());
                    this.advance();
                    if (this.check('Delimiter', '(')) {
                        this.advance();
                        const args = [];
                        while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                            args.push(this.parseExpression());
                            if (this.check('Operator', ','))
                                this.advance();
                        }
                        this.expect('Delimiter', ')');
                        expr = (0, expressions_1.makeExprNode)({ kind: 'methodCall', receiver: expr, method: field, args }, expr.span);
                    }
                    else {
                        expr = (0, expressions_1.makeExprNode)({ kind: 'fieldAccess', target: expr, field }, expr.span);
                    }
                }
                else
                    throw this.err("Expected field name after '.'");
            }
            else if (this.check('Delimiter', '[')) {
                this.advance();
                const idx = this.parseExpression();
                this.expect('Delimiter', ']');
                expr = (0, expressions_1.makeExprNode)({ kind: 'index', target: expr, index: idx }, expr.span);
            }
            else if (this.check('Delimiter', '(')) {
                this.advance();
                const args = [];
                while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                    args.push(this.parseExpression());
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', ')');
                expr = (0, expressions_1.makeExprNode)({ kind: 'call', callee: expr, args }, expr.span);
            }
            else if (this.check('Delimiter', '<')) {
                const parsed = this.tryParseAnglePostfix(expr);
                if (!parsed)
                    break;
                expr = parsed;
                continue;
            }
            else
                break;
        }
        return expr;
    }
    parseUtilityValue() {
        if (this.check('Keyword', 'if')) {
            const e = this.parseIfExpr();
            return { kind: 'dynamic', expr: e };
        }
        if (this.check('Delimiter', '{')) {
            const e = this.parseBlock();
            return { kind: 'dynamic', expr: e };
        }
        if (this.current().kind.type === 'UtilityKey' && this.peekSignificant()?.kind.type === 'Operator' && (this.peekSignificant()?.kind).value === ':') {
            const key = tv(this.current());
            this.advance();
            this.expect('Operator', ':');
            return { kind: 'nested', key, value: this.parseUtilityValue() };
        }
        if (this.current().kind.type === 'Ident') {
            const v = tv(this.current());
            this.advance();
            return { kind: 'static', value: v };
        }
        if (this.current().kind.type === 'UtilityValue') {
            const v = tv(this.current());
            this.advance();
            return { kind: 'static', value: v };
        }
        if (this.current().kind.type === 'IntLiteral') {
            const v = this.current().kind.value.toString();
            this.advance();
            return { kind: 'static', value: v };
        }
        return { kind: 'dynamic', expr: this.parseExpression() };
    }
    parsePrimary() {
        const span = this.currentSpan();
        const t = this.current();
        switch (t.kind.type) {
            case 'IntLiteral': {
                const v = t.kind.value;
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'literal', value: { kind: 'int', value: v } }, span);
            }
            case 'FloatLiteral': {
                const v = t.kind.value;
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'literal', value: { kind: 'float', value: v } }, span);
            }
            case 'BoolLiteral': {
                const v = t.kind.value;
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'literal', value: { kind: 'bool', value: v } }, span);
            }
            case 'CharLiteral': {
                const v = t.kind.value;
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'literal', value: { kind: 'char', value: v } }, span);
            }
            case 'StringLiteral': {
                const v = t.kind.value;
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'literal', value: { kind: 'string', value: v } }, span);
            }
            case 'Ident': {
                const n = tv(t);
                this.advance();
                return (0, expressions_1.makeExprNode)({ kind: 'ident', name: n }, span);
            }
            case 'Delimiter':
                if (t.kind.value === '(') {
                    this.advance();
                    const e = this.parseExpression();
                    this.expect('Delimiter', ')');
                    return e;
                }
                if (t.kind.value === '{')
                    return this.parseBlock();
                if (t.kind.value === '[') {
                    this.advance();
                    const elements = [];
                    while (!this.check('Delimiter', ']') && !this.isAtEnd()) {
                        elements.push(this.parseExpression());
                        if (this.check('Operator', ','))
                            this.advance();
                    }
                    this.expect('Delimiter', ']');
                    return (0, expressions_1.makeExprNode)({ kind: 'array', elements }, span);
                }
                break;
            case 'Keyword':
                if (t.kind.value === 'if')
                    return this.parseIfExpr();
                if (t.kind.value === 'for')
                    return this.parseForExpr();
                if (t.kind.value === 'while')
                    return this.parseWhileExpr();
                if (t.kind.value === 'match')
                    return this.parseMatchExpr();
                if (t.kind.value === 'return')
                    return this.parseReturnExpr();
                break;
        }
        throw this.err(`Unexpected token: ${t.kind.type}`);
    }
    parseLayoutTag() {
        const span = this.currentSpan();
        let tagName = '';
        if (this.current().kind.type === 'Ident') {
            tagName = tv(this.current());
            this.advance();
        }
        else
            throw this.err("Expected tag name");
        const utilities = [];
        if (this.check('Delimiter', '<')) {
            this.advance();
            while (!this.check('Delimiter', '>') && !this.isAtEnd()) {
                if (this.current().kind.type === 'UtilityKey') {
                    const key = tv(this.current());
                    const us = this.currentSpan();
                    this.advance();
                    this.expect('Operator', ':');
                    const value = this.parseUtilityValue();
                    utilities.push({ key, value, span: us });
                }
                else
                    break;
                if (this.check('Operator', ','))
                    this.advance();
            }
            this.expect('Delimiter', '>');
        }
        const children = [];
        if (this.check('Delimiter', '{')) {
            this.advance();
            while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
                if (this.check('Operator', ';')) {
                    this.advance();
                    continue;
                }
                if (this.current().kind.type === 'Ident')
                    children.push(this.parseLayoutTag());
                else {
                    const e = this.parseExpression();
                    children.push(e);
                    if (this.check('Operator', ';'))
                        this.advance();
                }
            }
            this.expect('Delimiter', '}');
        }
        return (0, expressions_1.makeExprNode)({ kind: 'layoutTag', tagName, utilities, children, eventHandlers: [] }, span);
    }
    parseIfExpr() {
        const span = this.currentSpan();
        this.expect('Keyword', 'if');
        const condition = this.parseExpression();
        const thenBranch = this.parseBlock();
        let elseBranch = null;
        if (this.check('Keyword', 'else')) {
            this.advance();
            elseBranch = this.check('Keyword', 'if') ? this.parseIfExpr() : this.parseBlock();
        }
        return (0, expressions_1.makeExprNode)({ kind: 'if', condition, thenBranch, elseBranch }, span);
    }
    parseForExpr() {
        const span = this.currentSpan();
        this.expect('Keyword', 'for');
        let pattern = '';
        if (this.current().kind.type === 'Ident') {
            pattern = tv(this.current());
            this.advance();
        }
        else
            throw this.err('Expected identifier in for loop');
        this.expect('Keyword', 'in');
        const iterable = this.parseExpression();
        const body = this.parseBlock();
        return (0, expressions_1.makeExprNode)({ kind: 'forLoop', pattern, iterable, body }, span);
    }
    parseWhileExpr() {
        const span = this.currentSpan();
        this.expect('Keyword', 'while');
        const condition = this.parseExpression();
        const body = this.parseBlock();
        return (0, expressions_1.makeExprNode)({ kind: 'whileLoop', condition, body }, span);
    }
    parseMatchExpr() {
        const span = this.currentSpan();
        this.expect('Keyword', 'match');
        const scrutinee = this.parseExpression();
        this.expect('Delimiter', '{');
        const arms = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            const pattern = this.parsePattern();
            let guard = null;
            if (this.check('Keyword', 'if')) {
                this.advance();
                guard = this.parseExpression();
            }
            this.expect('Operator', '=>');
            const body = this.parseExpression();
            if (this.check('Operator', ','))
                this.advance();
            arms.push({ pattern, guard, body });
        }
        this.expect('Delimiter', '}');
        return (0, expressions_1.makeExprNode)({ kind: 'match', scrutinee, arms }, span);
    }
    parsePattern() {
        if (this.current().kind.type === 'Ident') {
            const n = tv(this.current());
            this.advance();
            return n === '_' ? { kind: 'wildcard' } : { kind: 'ident', name: n };
        }
        throw this.err('Expected pattern');
    }
    parseBlock() {
        const span = this.currentSpan();
        this.expect('Delimiter', '{');
        const stmts = [];
        let tail = null;
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            if (this.check('Keyword', 'let')) {
                const l = this.parseLet();
                stmts.push((0, statements_1.makeStmtNode)({ kind: 'let', isMut: l.isMut, isConst: l.isConst, pattern: l.pattern, ty: l.ty, initializer: l.initializer }, this.currentSpan()));
            }
            else if (this.check('Keyword', 'return')) {
                tail = this.parseReturnExpr();
                if (this.check('Operator', ';'))
                    this.advance();
            }
            else {
                const e = this.parseExpression();
                if (this.check('Operator', ';')) {
                    this.advance();
                    stmts.push((0, statements_1.makeStmtNode)({ kind: 'expr', expr: e }, this.currentSpan()));
                }
                else if (!this.check('Delimiter', '}'))
                    tail = e;
                else
                    tail = e;
            }
        }
        this.expect('Delimiter', '}');
        return (0, expressions_1.makeExprNode)({ kind: 'block', stmts, tail }, span);
    }
    parseBlockStmts() {
        this.expect('Delimiter', '{');
        const stmts = [];
        while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
            if (this.check('Keyword', 'let')) {
                const l = this.parseLet();
                stmts.push((0, statements_1.makeStmtNode)({ kind: 'let', isMut: l.isMut, isConst: l.isConst, pattern: l.pattern, ty: l.ty, initializer: l.initializer }, this.currentSpan()));
            }
            else if (this.check('Keyword', 'return')) {
                const r = this.parseReturnExpr();
                stmts.push((0, statements_1.makeStmtNode)({ kind: 'expr', expr: r }, this.currentSpan()));
                if (this.check('Operator', ';'))
                    this.advance();
            }
            else {
                const e = this.parseExpression();
                stmts.push((0, statements_1.makeStmtNode)({ kind: 'expr', expr: e }, this.currentSpan()));
                if (this.check('Operator', ';'))
                    this.advance();
            }
        }
        this.expect('Delimiter', '}');
        return stmts;
    }
    parseIdent() {
        if (this.current().kind.type === 'Ident') {
            const n = tv(this.current());
            this.advance();
            return n;
        }
        throw this.err('Expected identifier');
    }
    tryParseAnglePostfix(baseExpr) {
        if (!this.check('Delimiter', '<'))
            return null;
        const startPos = this.pos;
        const span = this.currentSpan();
        this.advance();
        // Support generic-style calls such as launch<MainApp>().
        // Type arguments are parsed for syntax validation but are not currently stored in the AST.
        if (this.current().kind.type === 'Ident' || this.current().kind.type === 'TypeKeyword') {
            const genericArgs = [];
            try {
                while (!this.check('Delimiter', '>') && !this.isAtEnd()) {
                    genericArgs.push(this.parseType());
                    if (this.check('Operator', ','))
                        this.advance();
                    else if (!this.check('Delimiter', '>')) {
                        this.pos = startPos;
                        return null;
                    }
                }
            }
            catch {
                this.pos = startPos;
                return null;
            }
            if (!this.check('Delimiter', '>')) {
                this.pos = startPos;
                return null;
            }
            this.advance();
            if (this.check('Delimiter', '(')) {
                this.advance();
                const args = [];
                while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                    args.push(this.parseExpression());
                    if (this.check('Operator', ','))
                        this.advance();
                }
                this.expect('Delimiter', ')');
                return (0, expressions_1.makeExprNode)({ kind: 'call', callee: baseExpr, args }, span);
            }
            this.pos = startPos;
            return null;
        }
        const utilities = [];
        if (this.current().kind.type === 'UtilityKey') {
            while (!this.check('Delimiter', '>') && !this.isAtEnd()) {
                if (this.current().kind.type !== 'UtilityKey') {
                    this.pos = startPos;
                    return null;
                }
                const key = tv(this.current());
                const us = this.currentSpan();
                this.advance();
                if (!this.check('Operator', ':')) {
                    this.pos = startPos;
                    return null;
                }
                this.advance();
                const value = this.parseUtilityValue();
                utilities.push({ key, value, span: us });
                if (this.check('Operator', ','))
                    this.advance();
            }
        }
        else {
            this.pos = startPos;
            return null;
        }
        if (!this.check('Delimiter', '>')) {
            this.pos = startPos;
            return null;
        }
        this.advance();
        if (this.check('Delimiter', '(')) {
            this.advance();
            const args = [];
            while (!this.check('Delimiter', ')') && !this.isAtEnd()) {
                args.push(this.parseExpression());
                if (this.check('Operator', ','))
                    this.advance();
            }
            this.expect('Delimiter', ')');
            return (0, expressions_1.makeExprNode)({ kind: 'call', callee: baseExpr, args }, span);
        }
        if (baseExpr.expr.kind !== 'ident') {
            this.pos = startPos;
            return null;
        }
        const children = [];
        if (this.check('Delimiter', '{')) {
            this.advance();
            while (!this.check('Delimiter', '}') && !this.isAtEnd()) {
                if (this.check('Operator', ';')) {
                    this.advance();
                    continue;
                }
                if (this.current().kind.type === 'Ident' || this.current().kind.type === 'UtilityKey')
                    children.push(this.parseLayoutTag());
                else {
                    const e = this.parseExpression();
                    children.push(e);
                    if (this.check('Operator', ';'))
                        this.advance();
                }
            }
            this.expect('Delimiter', '}');
        }
        return (0, expressions_1.makeExprNode)({ kind: 'layoutTag', tagName: baseExpr.expr.name, utilities, children, eventHandlers: [] }, span);
    }
    isCStyleFunctionDecl() {
        const first = this.current();
        if (first.kind.type !== 'TypeKeyword')
            return false;
        const second = this.peekSignificant(1);
        const third = this.peekSignificant(2);
        return !!second && !!third && second.kind.type === 'Ident' && third.kind.type === 'Delimiter' && third.kind.value === '(';
    }
    isAngleComparisonDelimiter(value) {
        if (!this.check('Delimiter', value))
            return false;
        const next = this.peekSignificant(1);
        if (!next)
            return false;
        return this.isExpressionStart(next);
    }
    isExpressionStart(token) {
        const kind = token.kind;
        if (kind.type === 'Ident' || kind.type === 'IntLiteral' || kind.type === 'FloatLiteral' || kind.type === 'StringLiteral' || kind.type === 'CharLiteral' || kind.type === 'BoolLiteral') {
            return true;
        }
        if (kind.type === 'Delimiter') {
            return kind.value === '(' || kind.value === '{' || kind.value === '[';
        }
        if (kind.type === 'Keyword') {
            return kind.value === 'if' || kind.value === 'match' || kind.value === 'for' || kind.value === 'while' || kind.value === 'return';
        }
        return false;
    }
    peekSignificant(offset = 1) {
        let idx = this.pos;
        let seen = 0;
        while (idx + 1 < this.tokens.length) {
            idx++;
            const token = this.tokens[idx];
            if (token.kind.type === 'Newline' || token.kind.type === 'Whitespace' || token.kind.type === 'Comment')
                continue;
            seen++;
            if (seen === offset)
                return token;
        }
        return null;
    }
    current() {
        while (this.pos < this.tokens.length) {
            const t = this.tokens[this.pos];
            if (t.kind.type !== 'Newline' && t.kind.type !== 'Whitespace' && t.kind.type !== 'Comment')
                return t;
            this.pos++;
        }
        return this.tokens[this.tokens.length - 1];
    }
    advance() {
        if (!this.isAtEnd()) {
            this.pos++;
            this.current();
        }
    }
    isAtEnd() {
        return this.pos >= this.tokens.length || this.current().kind.type === 'Eof';
    }
    check(type, value) {
        if (this.isAtEnd())
            return false;
        const k = this.current().kind;
        if (k.type !== type)
            return false;
        if (value !== undefined && 'value' in k)
            return k.value === value;
        return true;
    }
    expect(type, value) {
        if (this.check(type, value))
            this.advance();
        else
            throw this.err(`Expected ${value || type}, found ${this.current().kind.type}`);
    }
    expectSemicolon() { this.expect('Operator', ';'); }
    currentSpan() { return this.current().span; }
    err(message) { return new error_1.TergelError('parse', message, this.currentSpan()); }
}
exports.Parser = Parser;
//# sourceMappingURL=parser.js.map