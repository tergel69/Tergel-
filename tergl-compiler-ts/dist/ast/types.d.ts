import { Span } from '../error';
export type PrimitiveType = 'int' | 'u8' | 'u16' | 'u32' | 'u64' | 'i8' | 'i16' | 'i32' | 'i64' | 'f32' | 'f64' | 'bool' | 'char' | 'string' | 'void';
export type Type = {
    kind: 'primitive';
    name: PrimitiveType;
} | {
    kind: 'generic';
    name: string;
    args: Type[];
} | {
    kind: 'ref';
    inner: Type;
} | {
    kind: 'mutRef';
    inner: Type;
} | {
    kind: 'rawPtr';
    inner: Type;
} | {
    kind: 'gc';
    inner: Type;
} | {
    kind: 'option';
    inner: Type;
} | {
    kind: 'result';
    ok: Type;
    err: Type;
} | {
    kind: 'fn';
    params: Type[];
    ret: Type;
} | {
    kind: 'tuple';
    types: Type[];
} | {
    kind: 'custom';
    name: string;
} | {
    kind: 'never';
} | {
    kind: 'infer';
};
export interface TypeAnnotation {
    ty: Type;
    span: Span;
}
export interface Param {
    name: string;
    ty: TypeAnnotation;
    span: Span;
}
export interface FunctionSignature {
    name: string;
    params: Param[];
    returnType: TypeAnnotation | null;
    isAsync: boolean;
    isPub: boolean;
    span: Span;
}
export declare function typeToString(ty: Type): string;
//# sourceMappingURL=types.d.ts.map