export interface Span {
    start: number;
    end: number;
    file: number;
}
export declare function makeSpan(start: number, end: number, file?: number): Span;
export declare function unknownSpan(): Span;
export declare class TergelError extends Error {
    readonly kind: 'lexical' | 'parse' | 'type' | 'ownership' | 'utility' | 'io';
    readonly span?: Span | undefined;
    constructor(kind: 'lexical' | 'parse' | 'type' | 'ownership' | 'utility' | 'io', message: string, span?: Span | undefined);
}
//# sourceMappingURL=error.d.ts.map