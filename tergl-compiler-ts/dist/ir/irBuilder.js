"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IrBuilder = void 0;
const irTypes_1 = require("./irTypes");
class IrBuilder {
    module;
    tempCounter = 0;
    constructor() {
        this.module = (0, irTypes_1.makeIrModule)();
    }
    build(ast) {
        for (const item of ast.items) {
            switch (item.kind) {
                case 'component':
                    this.module.components.push(this.buildComponent(item.value));
                    break;
                case 'function':
                    this.module.functions.push(this.buildFunction(item.value));
                    break;
                case 'struct': {
                    const fields = item.value.fields.map(f => [f.name, this.mapType(f.ty.ty)]);
                    this.module.types.push({ kind: 'struct', name: item.value.name, fields });
                    break;
                }
                case 'enum': {
                    const variants = item.value.variants.map(v => ({
                        name: v.name,
                        data: v.data ? this.buildEnumVariantData(v.data) : null,
                    }));
                    this.module.types.push({ kind: 'enum', name: item.value.name, variants });
                    break;
                }
                case 'trait':
                    this.module.types.push({ kind: 'trait', name: item.value.name, methods: item.value.methods.map(m => m.name) });
                    break;
            }
        }
        return this.module;
    }
    buildComponent(comp) {
        const params = comp.params.map(p => [p.name, this.mapType(p.ty.ty)]);
        const states = [];
        const computeds = [];
        let layout = null;
        for (const decl of comp.body.declarations) {
            if (decl.stmt.kind === 'state') {
                const s = decl.stmt;
                const ty = s.ty ? this.mapType(s.ty.ty) : { kind: 'infer' };
                states.push({ name: s.name, ty });
            }
            else if (decl.stmt.kind === 'computed') {
                const c = decl.stmt;
                const ty = c.ty ? this.mapType(c.ty.ty) : { kind: 'infer' };
                computeds.push({ name: c.name, ty });
            }
        }
        if (comp.body.returnExpr) {
            layout = this.buildExpr(comp.body.returnExpr.expr);
        }
        return { name: comp.name, params, states, computeds, layout };
    }
    buildFunction(func) {
        const params = func.signature.params.map(p => [p.name, this.mapType(p.ty.ty)]);
        const returnType = func.signature.returnType ? this.mapType(func.signature.returnType.ty) : { kind: 'void' };
        const body = func.body.map(s => this.buildStmt(s));
        return { name: func.signature.name, params, returnType, body, isAsync: func.signature.isAsync };
    }
    buildStmt(stmt) {
        if (stmt.stmt.kind === 'let') {
            const s = stmt.stmt;
            const initializer = s.initializer ? this.buildExpr(s.initializer.expr) : null;
            const ty = s.ty ? this.mapType(s.ty.ty) : { kind: 'infer' };
            const name = s.pattern.kind === 'ident' ? s.pattern.name : this.genTemp();
            return { kind: 'let', name, ty, initializer, isMut: s.isMut };
        }
        if (stmt.stmt.kind === 'expr') {
            return { kind: 'expr', expr: this.buildExpr(stmt.stmt.expr.expr) };
        }
        return { kind: 'nop' };
    }
    buildExpr(expr) {
        switch (expr.kind) {
            case 'literal':
                return { kind: 'literal', value: this.buildLiteral(expr.value) };
            case 'array':
                return { kind: 'array', elements: expr.elements.map(element => this.buildExpr(element.expr)) };
            case 'ident':
                return { kind: 'var', name: expr.name };
            case 'binary':
                return { kind: 'binary', left: this.buildExpr(expr.left.expr), op: expr.op, right: this.buildExpr(expr.right.expr) };
            case 'unary':
                return { kind: 'unary', op: expr.op, operand: this.buildExpr(expr.operand.expr) };
            case 'if':
                return { kind: 'if', condition: this.buildExpr(expr.condition.expr), thenBranch: this.buildExpr(expr.thenBranch.expr), elseBranch: expr.elseBranch ? this.buildExpr(expr.elseBranch.expr) : null };
            case 'call':
                return { kind: 'call', callee: this.buildExpr(expr.callee.expr), args: expr.args.map(a => this.buildExpr(a.expr)) };
            case 'methodCall':
                return { kind: 'methodCall', receiver: this.buildExpr(expr.receiver.expr), method: expr.method, args: expr.args.map(a => this.buildExpr(a.expr)) };
            case 'assignment':
                return { kind: 'assign', target: this.buildExpr(expr.target.expr), op: expr.op, value: this.buildExpr(expr.value.expr) };
            case 'layoutTag':
                return { kind: 'layoutTag', tagName: expr.tagName, utilities: expr.utilities.map(u => this.buildUtility(u)), children: expr.children.map(c => this.buildExpr(c.expr)) };
            case 'block':
                return { kind: 'block', stmts: expr.stmts.map(s => this.buildStmt(s)), tail: expr.tail ? this.buildExpr(expr.tail.expr) : null };
            case 'return':
                return { kind: 'return', value: expr.value ? this.buildExpr(expr.value.expr) : null };
            case 'forLoop':
                return { kind: 'for', pattern: expr.pattern, iterable: this.buildExpr(expr.iterable.expr), body: this.buildExpr(expr.body.expr) };
            case 'whileLoop':
                return { kind: 'while', condition: this.buildExpr(expr.condition.expr), body: this.buildExpr(expr.body.expr) };
            case 'loop':
                return { kind: 'loop', body: this.buildExpr(expr.body.expr) };
            case 'match':
                return { kind: 'match', scrutinee: this.buildExpr(expr.scrutinee.expr), arms: expr.arms.map(a => this.buildMatchArm(a)) };
            case 'fieldAccess':
                return { kind: 'fieldAccess', target: this.buildExpr(expr.target.expr), field: expr.field };
            case 'index':
                return { kind: 'index', target: this.buildExpr(expr.target.expr), index: this.buildExpr(expr.index.expr) };
            case 'typeCast':
                return { kind: 'typeCast', expr: this.buildExpr(expr.expr.expr), targetType: this.mapType(expr.targetType.ty) };
            case 'try':
                return { kind: 'try', expr: this.buildExpr(expr.expr.expr) };
            case 'await':
                return { kind: 'await', expr: this.buildExpr(expr.expr.expr) };
            case 'closure':
                return { kind: 'closure', params: expr.params.map(p => [p.name, p.ty ? this.mapType(p.ty.ty) : null]), body: this.buildExpr(expr.body.expr) };
            case 'interpolation':
                return { kind: 'interpolation', expr: this.buildExpr(expr.expr.expr) };
        }
    }
    buildLiteral(lit) {
        switch (lit.kind) {
            case 'int': return { kind: 'int', value: lit.value };
            case 'float': return { kind: 'float', value: lit.value };
            case 'bool': return { kind: 'bool', value: lit.value };
            case 'char': return { kind: 'char', value: lit.value };
            case 'string': return { kind: 'string', value: lit.value };
            case 'template': return { kind: 'string', value: '[template]' };
        }
    }
    buildUtility(util) {
        return { key: util.key, value: this.buildUtilityValue(util.value) };
    }
    buildUtilityValue(value) {
        if (value.kind === 'static') {
            return { kind: 'static', value: value.value };
        }
        if (value.kind === 'dynamic') {
            return { kind: 'dynamic', expr: this.buildExpr(value.expr.expr) };
        }
        if (value.kind === 'nested') {
            return { kind: 'nested', key: value.key, value: this.buildUtilityValue(value.value) };
        }
        return {
            kind: 'responsive',
            breakpoints: value.breakpoints.map(r => ({
                breakpoint: r.breakpoint,
                value: this.buildUtilityValue(r.value),
            })),
        };
    }
    buildMatchArm(arm) {
        return { pattern: this.buildPattern(arm.pattern), guard: arm.guard ? this.buildExpr(arm.guard.expr) : null, body: this.buildExpr(arm.body.expr) };
    }
    buildPattern(pattern) {
        switch (pattern.kind) {
            case 'wildcard': return { kind: 'wildcard' };
            case 'ident': return { kind: 'ident', name: pattern.name };
            case 'literal': return { kind: 'literal', value: this.buildLiteral(pattern.value) };
            case 'tuple': return { kind: 'tuple', patterns: pattern.patterns.map(p => this.buildPattern(p)) };
            case 'struct': return { kind: 'struct', name: pattern.name, fields: pattern.fields.map(f => [f.name, this.buildPattern(f.pattern)]) };
            case 'enum': return { kind: 'enum', name: pattern.name, variant: pattern.variant, data: pattern.data ? this.buildPattern(pattern.data) : null };
            case 'or': return { kind: 'or', patterns: pattern.patterns.map(p => this.buildPattern(p)) };
            case 'range': return { kind: 'range', start: this.buildExpr(pattern.start.expr), end: this.buildExpr(pattern.end.expr) };
        }
    }
    buildEnumVariantData(data) {
        switch (data.kind) {
            case 'tuple': return { kind: 'tuple', types: data.types.map(t => this.mapType(t.ty)) };
            case 'struct': return { kind: 'struct', fields: data.fields.map(f => [f.name, this.mapType(f.ty.ty)]) };
        }
    }
    mapType(ty) {
        if (ty.kind === 'primitive')
            return { kind: ty.name };
        if (ty.kind === 'generic')
            return { kind: 'generic', name: ty.name, args: ty.args.map(a => this.mapType(a)) };
        if (ty.kind === 'ref')
            return { kind: 'ref', inner: this.mapType(ty.inner) };
        if (ty.kind === 'mutRef')
            return { kind: 'mutRef', inner: this.mapType(ty.inner) };
        if (ty.kind === 'rawPtr')
            return { kind: 'rawPtr', inner: this.mapType(ty.inner) };
        if (ty.kind === 'gc')
            return { kind: 'gc', inner: this.mapType(ty.inner) };
        if (ty.kind === 'option')
            return { kind: 'option', inner: this.mapType(ty.inner) };
        if (ty.kind === 'result')
            return { kind: 'result', ok: this.mapType(ty.ok), err: this.mapType(ty.err) };
        if (ty.kind === 'fn')
            return { kind: 'fn', params: ty.params.map(p => this.mapType(p)), ret: this.mapType(ty.ret) };
        if (ty.kind === 'tuple')
            return { kind: 'tuple', types: ty.types.map(t => this.mapType(t)) };
        if (ty.kind === 'custom')
            return { kind: 'custom', name: ty.name };
        if (ty.kind === 'never')
            return { kind: 'never' };
        return { kind: 'infer' };
    }
    genTemp() {
        return `_t${this.tempCounter++}`;
    }
}
exports.IrBuilder = IrBuilder;
//# sourceMappingURL=irBuilder.js.map