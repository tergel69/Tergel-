import { Module } from '../ast/module';
import { Expr, ExprNode } from '../ast/expressions';
import { StmtNode } from '../ast/statements';
import { Type } from '../ast/types';
import { TergelError } from '../error';
import { Scope } from './scope';
import { DesignTokenRegistry } from './tokenRegistry';
export interface SignalNode {
    name: string;
    ty: Type;
    dependents: string[];
}
export declare class SignalGraph {
    signals: SignalNode[];
    addSignal(name: string, ty: Type): void;
    addDependency(signal: string, dependent: string): void;
}
export declare class TypeChecker {
    scope: Scope;
    signalGraph: SignalGraph;
    errors: TergelError[];
    tokenRegistry: DesignTokenRegistry;
    constructor();
    checkModule(module: Module): void;
    private checkComponent;
    private checkFunction;
    checkStmtNode(stmt: StmtNode): void;
    checkExprNode(expr: ExprNode): void;
    inferExpr(expr: Expr): Type | null;
    private typesEqual;
    private typeName;
    private validateUtilityValue;
    private validateDynamicUtilityExpr;
    private validateComponentPropValue;
}
//# sourceMappingURL=typeChecker.d.ts.map