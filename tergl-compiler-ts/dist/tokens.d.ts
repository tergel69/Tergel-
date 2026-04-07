import { Span } from './error';
export interface Token {
    kind: TokenKind;
    span: Span;
    lexeme: string;
}
export type TokenKind = {
    type: 'IntLiteral';
    value: number;
} | {
    type: 'FloatLiteral';
    value: number;
} | {
    type: 'StringLiteral';
    value: string;
} | {
    type: 'CharLiteral';
    value: string;
} | {
    type: 'BoolLiteral';
    value: boolean;
} | {
    type: 'Ident';
    value: string;
} | {
    type: 'UtilityKey';
    value: string;
} | {
    type: 'UtilityValue';
    value: string;
} | {
    type: 'Keyword';
    value: Keyword;
} | {
    type: 'TypeKeyword';
    value: TypeKeyword;
} | {
    type: 'Operator';
    value: Operator;
} | {
    type: 'Delimiter';
    value: Delimiter;
} | {
    type: 'Eof';
} | {
    type: 'Newline';
} | {
    type: 'Whitespace';
} | {
    type: 'Comment';
};
export type Keyword = 'let' | 'mut' | 'const' | 'auto' | 'fn' | 'component' | 'state' | 'computed' | 'trait' | 'impl' | 'struct' | 'enum' | 'match' | 'if' | 'else' | 'for' | 'in' | 'while' | 'loop' | 'break' | 'continue' | 'return' | 'use' | 'unsafe' | 'async' | 'await' | 'pub' | 'mod' | 'as' | 'true' | 'false';
export type TypeKeyword = 'int' | 'u8' | 'u16' | 'u32' | 'u64' | 'i8' | 'i16' | 'i32' | 'i64' | 'f32' | 'f64' | 'bool' | 'char' | 'string' | 'void';
export type Operator = '+' | '-' | '*' | '/' | '%' | '=' | '==' | '!=' | '<' | '>' | '<=' | '>=' | '&&' | '||' | '!' | '+=' | '-=' | '*=' | '/=' | '->' | '=>' | ':' | '::' | ';' | ',' | '.' | '?' | '@';
export type Delimiter = '(' | ')' | '{' | '}' | '[' | ']' | '<' | '>';
export declare function keywordFromIdent(ident: string): Keyword | undefined;
export declare function typeKeywordFromIdent(ident: string): TypeKeyword | undefined;
export declare function tokenKindToString(kind: TokenKind): string;
export declare function isTokenKind(kind: TokenKind, expected: string): boolean;
//# sourceMappingURL=tokens.d.ts.map