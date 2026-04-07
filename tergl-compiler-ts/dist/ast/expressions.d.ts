import { Span } from '../error';
import { TypeAnnotation } from './types';
import { StmtNode } from './statements';
export type Literal = {
    kind: 'int';
    value: number;
} | {
    kind: 'float';
    value: number;
} | {
    kind: 'bool';
    value: boolean;
} | {
    kind: 'char';
    value: string;
} | {
    kind: 'string';
    value: string;
} | {
    kind: 'template';
    parts: StringTemplatePart[];
};
export type StringTemplatePart = {
    kind: 'literal';
    value: string;
} | {
    kind: 'expr';
    expr: ExprNode;
};
export type BinaryOp = 'add' | 'sub' | 'mul' | 'div' | 'mod' | 'eq' | 'neq' | 'lt' | 'gt' | 'le' | 'ge' | 'and' | 'or';
export type UnaryOp = 'neg' | 'not' | 'deref' | 'addressOf';
export type AssignmentOp = 'assign' | 'addAssign' | 'subAssign' | 'mulAssign' | 'divAssign';
export type Expr = {
    kind: 'literal';
    value: Literal;
} | {
    kind: 'array';
    elements: ExprNode[];
} | {
    kind: 'ident';
    name: string;
} | {
    kind: 'binary';
    left: ExprNode;
    op: BinaryOp;
    right: ExprNode;
} | {
    kind: 'unary';
    op: UnaryOp;
    operand: ExprNode;
} | {
    kind: 'call';
    callee: ExprNode;
    args: ExprNode[];
} | {
    kind: 'methodCall';
    receiver: ExprNode;
    method: string;
    args: ExprNode[];
} | {
    kind: 'index';
    target: ExprNode;
    index: ExprNode;
} | {
    kind: 'fieldAccess';
    target: ExprNode;
    field: string;
} | {
    kind: 'block';
    stmts: StmtNode[];
    tail: ExprNode | null;
} | {
    kind: 'if';
    condition: ExprNode;
    thenBranch: ExprNode;
    elseBranch: ExprNode | null;
} | {
    kind: 'match';
    scrutinee: ExprNode;
    arms: MatchArm[];
} | {
    kind: 'forLoop';
    pattern: string;
    iterable: ExprNode;
    body: ExprNode;
} | {
    kind: 'whileLoop';
    condition: ExprNode;
    body: ExprNode;
} | {
    kind: 'loop';
    body: ExprNode;
} | {
    kind: 'return';
    value: ExprNode | null;
} | {
    kind: 'assignment';
    target: ExprNode;
    op: AssignmentOp;
    value: ExprNode;
} | {
    kind: 'interpolation';
    expr: ExprNode;
} | {
    kind: 'layoutTag';
    tagName: string;
    utilities: UtilityEntry[];
    children: ExprNode[];
    eventHandlers: EventHandler[];
} | {
    kind: 'closure';
    params: ClosureParam[];
    body: ExprNode;
} | {
    kind: 'typeCast';
    expr: ExprNode;
    targetType: TypeAnnotation;
} | {
    kind: 'try';
    expr: ExprNode;
} | {
    kind: 'await';
    expr: ExprNode;
};
export interface ExprNode {
    expr: Expr;
    span: Span;
}
export interface MatchArm {
    pattern: Pattern;
    guard: ExprNode | null;
    body: ExprNode;
}
export type Pattern = {
    kind: 'wildcard';
} | {
    kind: 'ident';
    name: string;
} | {
    kind: 'literal';
    value: Literal;
} | {
    kind: 'tuple';
    patterns: Pattern[];
} | {
    kind: 'struct';
    name: string;
    fields: {
        name: string;
        pattern: Pattern;
    }[];
} | {
    kind: 'enum';
    name: string;
    variant: string | null;
    data: Pattern | null;
} | {
    kind: 'or';
    patterns: Pattern[];
} | {
    kind: 'range';
    start: ExprNode;
    end: ExprNode;
};
export interface UtilityEntry {
    key: string;
    value: UtilityValue;
    span: Span;
}
export type UtilityValue = {
    kind: 'static';
    value: string;
} | {
    kind: 'dynamic';
    expr: ExprNode;
} | {
    kind: 'nested';
    key: string;
    value: UtilityValue;
} | {
    kind: 'responsive';
    breakpoints: ResponsiveUtility[];
};
export interface ResponsiveUtility {
    breakpoint: string | null;
    value: UtilityValue;
}
export interface EventHandler {
    event: string;
    handler: ExprNode;
    span: Span;
}
export interface ClosureParam {
    name: string;
    ty: TypeAnnotation | null;
}
export declare function makeExprNode(expr: Expr, span: Span): ExprNode;
//# sourceMappingURL=expressions.d.ts.map