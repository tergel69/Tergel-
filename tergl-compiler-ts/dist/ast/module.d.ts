import { Span } from '../error';
import { Component, EnumDef, FunctionDef, ImplBlock, StructDef, TraitDef } from './components';
import { ExprNode } from './expressions';
export interface UseStmt {
    path: string[];
    alias: string | null;
    items: string[] | null;
    span: Span;
}
export interface ModStmt {
    name: string;
    span: Span;
}
export type ModuleItem = {
    kind: 'component';
    value: Component;
} | {
    kind: 'function';
    value: FunctionDef;
} | {
    kind: 'struct';
    value: StructDef;
} | {
    kind: 'enum';
    value: EnumDef;
} | {
    kind: 'trait';
    value: TraitDef;
} | {
    kind: 'impl';
    value: ImplBlock;
} | {
    kind: 'use';
    value: UseStmt;
} | {
    kind: 'mod';
    value: ModStmt;
} | {
    kind: 'expr';
    value: ExprNode;
};
export interface Module {
    items: ModuleItem[];
    fileId: number;
    source: string;
}
//# sourceMappingURL=module.d.ts.map