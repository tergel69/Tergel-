"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TypeChecker = exports.SignalGraph = void 0;
const error_1 = require("../error");
const scope_1 = require("./scope");
const tokenRegistry_1 = require("./tokenRegistry");
class SignalGraph {
    signals = [];
    addSignal(name, ty) {
        this.signals.push({ name, ty, dependents: [] });
    }
    addDependency(signal, dependent) {
        const node = this.signals.find(s => s.name === signal);
        if (node && !node.dependents.includes(dependent)) {
            node.dependents.push(dependent);
        }
    }
}
exports.SignalGraph = SignalGraph;
class TypeChecker {
    scope;
    signalGraph;
    errors = [];
    tokenRegistry;
    constructor() {
        this.scope = scope_1.Scope.root();
        this.signalGraph = new SignalGraph();
        this.tokenRegistry = new tokenRegistry_1.DesignTokenRegistry();
    }
    checkModule(module) {
        for (const item of module.items) {
            switch (item.kind) {
                case 'component':
                    this.checkComponent(item.value);
                    break;
                case 'function':
                    this.checkFunction(item.value);
                    break;
                case 'struct':
                    for (const field of item.value.fields) {
                        this.scope.insert(field.name, field.ty.ty);
                    }
                    break;
                case 'enum':
                    this.scope.insert(item.value.name, { kind: 'custom', name: item.value.name });
                    break;
                case 'trait':
                    this.scope.insert(item.value.name, { kind: 'custom', name: item.value.name });
                    break;
            }
        }
        if (this.errors.length > 0) {
            const detailLimit = 5;
            const details = this.errors
                .slice(0, detailLimit)
                .map(err => {
                const span = err.span ? ` @${err.span.start}-${err.span.end}` : '';
                return `- [${err.kind}] ${err.message}${span}`;
            })
                .join('\n');
            const remaining = this.errors.length - detailLimit;
            const more = remaining > 0 ? `\n- ...and ${remaining} more` : '';
            throw new error_1.TergelError('type', `Found ${this.errors.length} type error(s)\n${details}${more}`, this.errors[0]?.span);
        }
    }
    checkComponent(comp) {
        const componentScope = this.scope.child();
        for (const param of comp.params) {
            componentScope.insert(param.name, param.ty.ty);
        }
        const checker = new TypeChecker();
        checker.scope = componentScope;
        for (const decl of comp.body.declarations) {
            switch (decl.stmt.kind) {
                case 'state': {
                    const state = decl.stmt;
                    const ty = state.ty ? state.ty.ty : checker.inferExpr(state.initializer.expr) || { kind: 'infer' };
                    checker.scope.insert(state.name, ty);
                    checker.signalGraph.addSignal(state.name, ty);
                    break;
                }
                case 'computed': {
                    const compStmt = decl.stmt;
                    const ty = compStmt.ty ? compStmt.ty.ty : checker.inferExpr(compStmt.body.expr) || { kind: 'infer' };
                    checker.scope.insert(compStmt.name, ty);
                    break;
                }
                case 'let': {
                    const letStmt = decl.stmt;
                    if (letStmt.initializer) {
                        const ty = letStmt.ty ? letStmt.ty.ty : checker.inferExpr(letStmt.initializer.expr) || { kind: 'infer' };
                        if (letStmt.pattern.kind === 'ident') {
                            checker.scope.insert(letStmt.pattern.name, ty);
                        }
                    }
                    break;
                }
                case 'expr':
                    checker.checkExprNode(decl.stmt.expr);
                    break;
            }
        }
        if (comp.body.returnExpr) {
            checker.checkExprNode(comp.body.returnExpr);
        }
        this.errors.push(...checker.errors);
    }
    checkFunction(func) {
        const funcScope = this.scope.child();
        for (const param of func.signature.params) {
            funcScope.insert(param.name, param.ty.ty);
        }
        const checker = new TypeChecker();
        checker.scope = funcScope;
        for (const stmt of func.body) {
            checker.checkStmtNode(stmt);
        }
        this.errors.push(...checker.errors);
    }
    checkStmtNode(stmt) {
        switch (stmt.stmt.kind) {
            case 'let': {
                const letStmt = stmt.stmt;
                let resolvedTy = letStmt.ty ? letStmt.ty.ty : { kind: 'infer' };
                if (letStmt.initializer) {
                    const initTy = this.inferExpr(letStmt.initializer.expr);
                    if (initTy)
                        resolvedTy = letStmt.ty ? letStmt.ty.ty : initTy;
                    if (letStmt.ty && initTy && !this.typesEqual(letStmt.ty.ty, initTy)) {
                        this.errors.push(new error_1.TergelError('type', `Let binding type mismatch: expected '${this.typeName(letStmt.ty.ty)}', got '${this.typeName(initTy)}'`, stmt.span));
                    }
                }
                if (letStmt.pattern.kind === 'ident') {
                    this.scope.insert(letStmt.pattern.name, resolvedTy);
                }
                break;
            }
            case 'expr':
                this.checkExprNode(stmt.stmt.expr);
                break;
        }
    }
    checkExprNode(expr) {
        this.inferExpr(expr.expr);
    }
    inferExpr(expr) {
        try {
            if (expr.kind === 'literal') {
                switch (expr.value.kind) {
                    case 'int': return { kind: 'primitive', name: 'int' };
                    case 'float': return { kind: 'primitive', name: 'f64' };
                    case 'bool': return { kind: 'primitive', name: 'bool' };
                    case 'char': return { kind: 'primitive', name: 'char' };
                    case 'string': return { kind: 'primitive', name: 'string' };
                    case 'template': return { kind: 'primitive', name: 'string' };
                }
            }
            if (expr.kind === 'ident') {
                const ty = this.scope.lookup(expr.name);
                if (!ty) {
                    this.errors.push(new error_1.TergelError('type', `Undefined variable: '${expr.name}'`, (0, error_1.unknownSpan)()));
                    return null;
                }
                return ty;
            }
            if (expr.kind === 'array') {
                if (expr.elements.length === 0) {
                    return { kind: 'generic', name: 'Array', args: [{ kind: 'infer' }] };
                }
                const firstTy = this.inferExpr(expr.elements[0].expr) || { kind: 'infer' };
                for (let i = 1; i < expr.elements.length; i++) {
                    const elementTy = this.inferExpr(expr.elements[i].expr) || { kind: 'infer' };
                    if (!this.typesEqual(firstTy, elementTy)) {
                        this.errors.push(new error_1.TergelError('type', 'Array elements must have matching types', (0, error_1.unknownSpan)()));
                        return { kind: 'generic', name: 'Array', args: [{ kind: 'infer' }] };
                    }
                }
                return { kind: 'generic', name: 'Array', args: [firstTy] };
            }
            if (expr.kind === 'binary') {
                const leftTy = this.inferExpr(expr.left.expr);
                const rightTy = this.inferExpr(expr.right.expr);
                if (!leftTy || !rightTy)
                    return null;
                if (['add', 'sub', 'mul', 'div', 'mod'].includes(expr.op)) {
                    if (this.typesEqual(leftTy, rightTy))
                        return leftTy;
                    this.errors.push(new error_1.TergelError('type', `Cannot apply arithmetic operator to '${this.typeName(leftTy)}' and '${this.typeName(rightTy)}'`, (0, error_1.unknownSpan)()));
                    return null;
                }
                if (['eq', 'neq', 'lt', 'gt', 'le', 'ge'].includes(expr.op)) {
                    return { kind: 'primitive', name: 'bool' };
                }
                if (expr.op === 'and' || expr.op === 'or') {
                    const boolTy = { kind: 'primitive', name: 'bool' };
                    if (this.typesEqual(leftTy, boolTy) && this.typesEqual(rightTy, boolTy))
                        return boolTy;
                    this.errors.push(new error_1.TergelError('type', 'Logical operators require bool operands', (0, error_1.unknownSpan)()));
                    return null;
                }
                return null;
            }
            if (expr.kind === 'unary') {
                const operandTy = this.inferExpr(expr.operand.expr);
                if (!operandTy)
                    return null;
                if (expr.op === 'neg') {
                    if (['int', 'f64', 'f32', 'i8', 'i16', 'i32', 'i64'].includes(this.typeName(operandTy)))
                        return operandTy;
                    this.errors.push(new error_1.TergelError('type', 'Cannot negate non-numeric type', (0, error_1.unknownSpan)()));
                    return null;
                }
                if (expr.op === 'not') {
                    if (this.typeName(operandTy) === 'bool')
                        return operandTy;
                    this.errors.push(new error_1.TergelError('type', 'Cannot negate non-bool type', (0, error_1.unknownSpan)()));
                    return null;
                }
                return operandTy;
            }
            if (expr.kind === 'if') {
                const condTy = this.inferExpr(expr.condition.expr);
                if (condTy && this.typeName(condTy) !== 'bool') {
                    this.errors.push(new error_1.TergelError('type', 'If condition must be bool', (0, error_1.unknownSpan)()));
                }
                const thenTy = this.inferExpr(expr.thenBranch.expr);
                if (expr.elseBranch) {
                    const elseTy = this.inferExpr(expr.elseBranch.expr);
                    if (thenTy && elseTy && this.typesEqual(thenTy, elseTy))
                        return thenTy;
                }
                return thenTy || { kind: 'primitive', name: 'void' };
            }
            if (expr.kind === 'block') {
                const blockScope = this.scope.child();
                const prevScope = this.scope;
                this.scope = blockScope;
                for (const stmt of expr.stmts) {
                    this.checkStmtNode(stmt);
                }
                const result = expr.tail ? this.inferExpr(expr.tail.expr) : { kind: 'primitive', name: 'void' };
                this.scope = prevScope;
                return result;
            }
            if (expr.kind === 'call') {
                const calleeTy = this.inferExpr(expr.callee.expr);
                if (calleeTy && calleeTy.kind === 'fn')
                    return calleeTy.ret;
                return { kind: 'infer' };
            }
            if (expr.kind === 'methodCall') {
                const receiverTy = this.inferExpr(expr.receiver.expr);
                if (receiverTy && receiverTy.kind === 'generic' && receiverTy.name === 'Array') {
                    if (expr.method === 'len')
                        return { kind: 'primitive', name: 'int' };
                    if (expr.method === 'push') {
                        if (expr.args.length === 1 && receiverTy.args.length > 0) {
                            const argTy = this.inferExpr(expr.args[0].expr);
                            if (argTy && !this.typesEqual(argTy, receiverTy.args[0])) {
                                this.errors.push(new error_1.TergelError('type', 'Array push argument type mismatch', (0, error_1.unknownSpan)()));
                            }
                        }
                        return { kind: 'primitive', name: 'void' };
                    }
                    if (expr.method === 'pop')
                        return receiverTy.args[0] || { kind: 'infer' };
                }
                return { kind: 'infer' };
            }
            if (expr.kind === 'fieldAccess') {
                this.inferExpr(expr.target.expr);
                return { kind: 'infer' };
            }
            if (expr.kind === 'assignment') {
                return this.inferExpr(expr.value.expr);
            }
            if (expr.kind === 'layoutTag') {
                const isComponentTag = /^[A-Z]/.test(expr.tagName);
                for (const util of expr.utilities) {
                    if (this.tokenRegistry.isEventHandler(util.key))
                        continue;
                    if (isComponentTag && !this.tokenRegistry.hasUtility(util.key)) {
                        this.validateComponentPropValue(util.value);
                        continue;
                    }
                    this.validateUtilityValue(util.key, util.value, util.span);
                }
                for (const child of expr.children) {
                    this.checkExprNode(child);
                }
                return { kind: 'custom', name: 'LayoutNode' };
            }
            if (expr.kind === 'return') {
                if (expr.value)
                    return this.inferExpr(expr.value.expr);
                return { kind: 'primitive', name: 'void' };
            }
            if (expr.kind === 'forLoop') {
                const iterableTy = this.inferExpr(expr.iterable.expr);
                const loopScope = this.scope.child();
                const prevScope = this.scope;
                this.scope = loopScope;
                if (iterableTy && iterableTy.kind === 'generic' && iterableTy.name === 'Array' && iterableTy.args.length > 0) {
                    this.scope.insert(expr.pattern, iterableTy.args[0]);
                }
                else {
                    this.scope.insert(expr.pattern, { kind: 'infer' });
                }
                this.inferExpr(expr.body.expr);
                this.scope = prevScope;
                return { kind: 'primitive', name: 'void' };
            }
            if (expr.kind === 'whileLoop') {
                const condTy = this.inferExpr(expr.condition.expr);
                if (condTy && this.typeName(condTy) !== 'bool') {
                    this.errors.push(new error_1.TergelError('type', 'While condition must be bool', (0, error_1.unknownSpan)()));
                }
                this.inferExpr(expr.body.expr);
                return { kind: 'primitive', name: 'void' };
            }
            if (expr.kind === 'match') {
                this.inferExpr(expr.scrutinee.expr);
                let armTy = null;
                for (const arm of expr.arms) {
                    const ty = this.inferExpr(arm.body.expr);
                    if (!armTy)
                        armTy = ty;
                }
                return armTy || { kind: 'never' };
            }
            if (expr.kind === 'closure') {
                this.inferExpr(expr.body.expr);
                return { kind: 'infer' };
            }
            if (expr.kind === 'typeCast') {
                return expr.targetType.ty;
            }
            if (expr.kind === 'try') {
                return this.inferExpr(expr.expr.expr);
            }
            if (expr.kind === 'await') {
                return this.inferExpr(expr.expr.expr);
            }
            if (expr.kind === 'index') {
                const targetTy = this.inferExpr(expr.target.expr);
                this.inferExpr(expr.index.expr);
                if (targetTy && targetTy.kind === 'generic' && targetTy.name === 'Array' && targetTy.args.length > 0) {
                    return targetTy.args[0];
                }
                return { kind: 'infer' };
            }
            if (expr.kind === 'loop') {
                this.inferExpr(expr.body.expr);
                return { kind: 'never' };
            }
            if (expr.kind === 'interpolation') {
                return { kind: 'primitive', name: 'string' };
            }
        }
        catch (e) {
            if (e instanceof error_1.TergelError) {
                this.errors.push(e);
            }
        }
        return null;
    }
    typesEqual(a, b) {
        if (a.kind !== b.kind)
            return false;
        if (a.kind === 'primitive' && b.kind === 'primitive')
            return a.name === b.name;
        if (a.kind === 'custom' && b.kind === 'custom')
            return a.name === b.name;
        if (a.kind === 'generic' && b.kind === 'generic') {
            if (a.name !== b.name || a.args.length !== b.args.length)
                return false;
            for (let i = 0; i < a.args.length; i++) {
                if (!this.typesEqual(a.args[i], b.args[i]))
                    return false;
            }
            return true;
        }
        if (a.kind === 'infer' || b.kind === 'infer')
            return true;
        return false;
    }
    typeName(ty) {
        if (ty.kind === 'primitive')
            return ty.name;
        if (ty.kind === 'custom')
            return ty.name;
        return ty.kind;
    }
    validateUtilityValue(key, value, span) {
        if (value.kind === 'static') {
            const err = this.tokenRegistry.validateUtility(key, value.value);
            if (err)
                this.errors.push(new error_1.TergelError('utility', err, span));
            return;
        }
        if (value.kind === 'dynamic') {
            this.validateDynamicUtilityExpr(key, value.expr);
            return;
        }
        if (value.kind === 'nested') {
            const nestedKeyErr = this.tokenRegistry.validateUtility(key, value.key);
            if (nestedKeyErr) {
                this.errors.push(new error_1.TergelError('utility', nestedKeyErr, span));
                return;
            }
            this.validateUtilityValue(value.key, value.value, span);
            return;
        }
        for (const breakpoint of value.breakpoints) {
            this.validateUtilityValue(key, breakpoint.value, span);
        }
    }
    validateDynamicUtilityExpr(key, expr) {
        const node = expr.expr;
        if (node.kind === 'ident') {
            const utilityValueError = this.tokenRegistry.validateUtility(key, node.name);
            if (!utilityValueError)
                return;
        }
        if (node.kind === 'if') {
            const condTy = this.inferExpr(node.condition.expr);
            if (condTy && this.typeName(condTy) !== 'bool') {
                this.errors.push(new error_1.TergelError('type', 'If condition must be bool', expr.span));
            }
            this.validateDynamicUtilityExpr(key, node.thenBranch);
            if (node.elseBranch)
                this.validateDynamicUtilityExpr(key, node.elseBranch);
            return;
        }
        if (node.kind === 'block') {
            for (const stmt of node.stmts) {
                this.checkStmtNode(stmt);
            }
            if (node.tail)
                this.validateDynamicUtilityExpr(key, node.tail);
            return;
        }
        this.inferExpr(node);
    }
    validateComponentPropValue(value) {
        if (value.kind === 'dynamic') {
            this.inferExpr(value.expr.expr);
            return;
        }
        if (value.kind === 'nested') {
            this.validateComponentPropValue(value.value);
            return;
        }
        if (value.kind === 'responsive') {
            for (const bp of value.breakpoints) {
                this.validateComponentPropValue(bp.value);
            }
        }
    }
}
exports.TypeChecker = TypeChecker;
//# sourceMappingURL=typeChecker.js.map