import { Type } from '../ast/types';
export declare class Scope {
    private parent;
    private variables;
    static root(): Scope;
    child(): Scope;
    insert(name: string, ty: Type): void;
    lookup(name: string): Type | null;
    contains(name: string): boolean;
}
//# sourceMappingURL=scope.d.ts.map