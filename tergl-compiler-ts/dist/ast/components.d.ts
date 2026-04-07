import { Span } from '../error';
import { FunctionSignature, TypeAnnotation } from './types';
import { ExprNode } from './expressions';
import { StmtNode } from './statements';
export interface ComponentParam {
    name: string;
    ty: TypeAnnotation;
    span: Span;
}
export interface ComponentBody {
    declarations: StmtNode[];
    returnExpr: ExprNode | null;
}
export interface Component {
    name: string;
    params: ComponentParam[];
    body: ComponentBody;
    span: Span;
}
export interface StructField {
    name: string;
    ty: TypeAnnotation;
    span: Span;
}
export interface StructDef {
    name: string;
    fields: StructField[];
    span: Span;
}
export type EnumVariantData = {
    kind: 'tuple';
    types: TypeAnnotation[];
} | {
    kind: 'struct';
    fields: StructField[];
};
export interface EnumVariant {
    name: string;
    data: EnumVariantData | null;
    span: Span;
}
export interface EnumDef {
    name: string;
    variants: EnumVariant[];
    span: Span;
}
export interface TraitDef {
    name: string;
    methods: FunctionSignature[];
    span: Span;
}
export type ImplTarget = {
    kind: 'type';
    ty: import('./types').Type;
} | {
    kind: 'trait';
    traitName: string;
    ty: import('./types').Type;
};
export interface ImplBlock {
    target: ImplTarget;
    methods: FunctionDef[];
    span: Span;
}
export interface FunctionDef {
    signature: FunctionSignature;
    body: StmtNode[];
}
//# sourceMappingURL=components.d.ts.map