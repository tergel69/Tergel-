export type IrType = {
    kind: 'int';
} | {
    kind: 'u8';
} | {
    kind: 'u16';
} | {
    kind: 'u32';
} | {
    kind: 'u64';
} | {
    kind: 'i8';
} | {
    kind: 'i16';
} | {
    kind: 'i32';
} | {
    kind: 'i64';
} | {
    kind: 'f32';
} | {
    kind: 'f64';
} | {
    kind: 'bool';
} | {
    kind: 'char';
} | {
    kind: 'string';
} | {
    kind: 'void';
} | {
    kind: 'generic';
    name: string;
    args: IrType[];
} | {
    kind: 'ref';
    inner: IrType;
} | {
    kind: 'mutRef';
    inner: IrType;
} | {
    kind: 'rawPtr';
    inner: IrType;
} | {
    kind: 'gc';
    inner: IrType;
} | {
    kind: 'option';
    inner: IrType;
} | {
    kind: 'result';
    ok: IrType;
    err: IrType;
} | {
    kind: 'fn';
    params: IrType[];
    ret: IrType;
} | {
    kind: 'tuple';
    types: IrType[];
} | {
    kind: 'custom';
    name: string;
} | {
    kind: 'never';
} | {
    kind: 'infer';
} | {
    kind: 'struct';
    name: string;
    fields: [string, IrType][];
} | {
    kind: 'enum';
    name: string;
    variants: IrEnumVariant[];
} | {
    kind: 'trait';
    name: string;
    methods: string[];
};
export interface IrEnumVariant {
    name: string;
    data: IrEnumVariantData | null;
}
export type IrEnumVariantData = {
    kind: 'tuple';
    types: IrType[];
} | {
    kind: 'struct';
    fields: [string, IrType][];
};
export interface IrModule {
    components: IrComponent[];
    functions: IrFunction[];
    types: IrType[];
}
export interface IrComponent {
    name: string;
    params: [string, IrType][];
    states: IrState[];
    computeds: IrComputed[];
    layout: IrExpr | null;
}
export interface IrState {
    name: string;
    ty: IrType;
}
export interface IrComputed {
    name: string;
    ty: IrType;
}
export interface IrFunction {
    name: string;
    params: [string, IrType][];
    returnType: IrType;
    body: IrStmt[];
    isAsync: boolean;
}
export type IrStmt = {
    kind: 'let';
    name: string;
    ty: IrType;
    initializer: IrExpr | null;
    isMut: boolean;
} | {
    kind: 'expr';
    expr: IrExpr;
} | {
    kind: 'nop';
};
export type IrExpr = {
    kind: 'literal';
    value: IrLiteral;
} | {
    kind: 'array';
    elements: IrExpr[];
} | {
    kind: 'var';
    name: string;
} | {
    kind: 'binary';
    left: IrExpr;
    op: IrBinaryOp;
    right: IrExpr;
} | {
    kind: 'unary';
    op: IrUnaryOp;
    operand: IrExpr;
} | {
    kind: 'if';
    condition: IrExpr;
    thenBranch: IrExpr;
    elseBranch: IrExpr | null;
} | {
    kind: 'call';
    callee: IrExpr;
    args: IrExpr[];
} | {
    kind: 'methodCall';
    receiver: IrExpr;
    method: string;
    args: IrExpr[];
} | {
    kind: 'assign';
    target: IrExpr;
    op: IrAssignOp;
    value: IrExpr;
} | {
    kind: 'layoutTag';
    tagName: string;
    utilities: IrUtility[];
    children: IrExpr[];
} | {
    kind: 'block';
    stmts: IrStmt[];
    tail: IrExpr | null;
} | {
    kind: 'return';
    value: IrExpr | null;
} | {
    kind: 'for';
    pattern: string;
    iterable: IrExpr;
    body: IrExpr;
} | {
    kind: 'while';
    condition: IrExpr;
    body: IrExpr;
} | {
    kind: 'loop';
    body: IrExpr;
} | {
    kind: 'match';
    scrutinee: IrExpr;
    arms: IrMatchArm[];
} | {
    kind: 'fieldAccess';
    target: IrExpr;
    field: string;
} | {
    kind: 'index';
    target: IrExpr;
    index: IrExpr;
} | {
    kind: 'typeCast';
    expr: IrExpr;
    targetType: IrType;
} | {
    kind: 'try';
    expr: IrExpr;
} | {
    kind: 'await';
    expr: IrExpr;
} | {
    kind: 'closure';
    params: [string, IrType | null][];
    body: IrExpr;
} | {
    kind: 'template';
    parts: IrStringTemplatePart[];
} | {
    kind: 'interpolation';
    expr: IrExpr;
};
export type IrLiteral = {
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
};
export type IrBinaryOp = 'add' | 'sub' | 'mul' | 'div' | 'mod' | 'eq' | 'neq' | 'lt' | 'gt' | 'le' | 'ge' | 'and' | 'or';
export type IrUnaryOp = 'neg' | 'not' | 'deref' | 'addressOf';
export type IrAssignOp = 'assign' | 'addAssign' | 'subAssign' | 'mulAssign' | 'divAssign';
export interface IrUtility {
    key: string;
    value: IrUtilityValue;
}
export type IrUtilityValue = {
    kind: 'static';
    value: string;
} | {
    kind: 'dynamic';
    expr: IrExpr;
} | {
    kind: 'nested';
    key: string;
    value: IrUtilityValue;
} | {
    kind: 'responsive';
    breakpoints: IrResponsiveUtility[];
};
export interface IrResponsiveUtility {
    breakpoint: string | null;
    value: IrUtilityValue;
}
export interface IrMatchArm {
    pattern: IrPattern;
    guard: IrExpr | null;
    body: IrExpr;
}
export type IrPattern = {
    kind: 'wildcard';
} | {
    kind: 'ident';
    name: string;
} | {
    kind: 'literal';
    value: IrLiteral;
} | {
    kind: 'tuple';
    patterns: IrPattern[];
} | {
    kind: 'struct';
    name: string;
    fields: [string, IrPattern][];
} | {
    kind: 'enum';
    name: string;
    variant: string | null;
    data: IrPattern | null;
} | {
    kind: 'or';
    patterns: IrPattern[];
} | {
    kind: 'range';
    start: IrExpr;
    end: IrExpr;
};
export type IrStringTemplatePart = {
    kind: 'literal';
    value: string;
} | {
    kind: 'expr';
    expr: IrExpr;
};
export declare function makeIrModule(): IrModule;
//# sourceMappingURL=irTypes.d.ts.map