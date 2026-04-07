import { Span } from '../error';
import { TypeAnnotation } from './types';
import { ExprNode } from './expressions';
export type Pattern = {
    kind: 'ident';
    name: string;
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
    kind: 'wildcard';
};
export type Stmt = {
    kind: 'let';
    isMut: boolean;
    isConst: boolean;
    pattern: Pattern;
    ty: TypeAnnotation | null;
    initializer: ExprNode | null;
} | {
    kind: 'expr';
    expr: ExprNode;
} | {
    kind: 'state';
    name: string;
    ty: TypeAnnotation | null;
    initializer: ExprNode;
} | {
    kind: 'computed';
    name: string;
    ty: TypeAnnotation | null;
    body: ExprNode;
};
export interface StmtNode {
    stmt: Stmt;
    span: Span;
}
export declare function makeStmtNode(stmt: Stmt, span: Span): StmtNode;
//# sourceMappingURL=statements.d.ts.map