import { Span } from './error';

export interface Token {
  kind: TokenKind;
  span: Span;
  lexeme: string;
}

export type TokenKind =
  | { type: 'IntLiteral'; value: number }
  | { type: 'FloatLiteral'; value: number }
  | { type: 'StringLiteral'; value: string }
  | { type: 'CharLiteral'; value: string }
  | { type: 'BoolLiteral'; value: boolean }
  | { type: 'Ident'; value: string }
  | { type: 'UtilityKey'; value: string }
  | { type: 'UtilityValue'; value: string }
  | { type: 'Keyword'; value: Keyword }
  | { type: 'TypeKeyword'; value: TypeKeyword }
  | { type: 'Operator'; value: Operator }
  | { type: 'Delimiter'; value: Delimiter }
  | { type: 'Eof' }
  | { type: 'Newline' }
  | { type: 'Whitespace' }
  | { type: 'Comment' };

export type Keyword =
  | 'let' | 'mut' | 'const' | 'auto'
  | 'fn' | 'component' | 'state' | 'computed'
  | 'trait' | 'impl' | 'struct' | 'enum'
  | 'match' | 'if' | 'else' | 'for' | 'in' | 'while' | 'loop'
  | 'break' | 'continue' | 'return'
  | 'use' | 'unsafe' | 'async' | 'await'
  | 'pub' | 'mod' | 'as' | 'true' | 'false';

export type TypeKeyword =
  | 'int' | 'u8' | 'u16' | 'u32' | 'u64'
  | 'i8' | 'i16' | 'i32' | 'i64'
  | 'f32' | 'f64' | 'bool' | 'char' | 'string' | 'void';

export type Operator =
  | '+' | '-' | '*' | '/' | '%'
  | '=' | '==' | '!=' | '<' | '>' | '<=' | '>='
  | '&&' | '||' | '!'
  | '+=' | '-=' | '*=' | '/='
  | '->' | '=>' | ':' | '::' | ';' | ',' | '.' | '?' | '@';

export type Delimiter =
  | '(' | ')' | '{' | '}' | '[' | ']' | '<' | '>';

export function keywordFromIdent(ident: string): Keyword | undefined {
  const keywords: Keyword[] = [
    'let', 'mut', 'const', 'auto', 'fn', 'component', 'state', 'computed',
    'trait', 'impl', 'struct', 'enum', 'match', 'if', 'else', 'for', 'in',
    'while', 'loop', 'break', 'continue', 'return', 'use', 'unsafe', 'async',
    'await', 'pub', 'mod', 'as', 'true', 'false',
  ];
  if (keywords.includes(ident as Keyword)) return ident as Keyword;
  return undefined;
}

export function typeKeywordFromIdent(ident: string): TypeKeyword | undefined {
  const types: TypeKeyword[] = [
    'int', 'u8', 'u16', 'u32', 'u64', 'i8', 'i16', 'i32', 'i64',
    'f32', 'f64', 'bool', 'char', 'string', 'void',
  ];
  if (types.includes(ident as TypeKeyword)) return ident as TypeKeyword;
  return undefined;
}

export function tokenKindToString(kind: TokenKind): string {
  switch (kind.type) {
    case 'IntLiteral': return `int(${kind.value})`;
    case 'FloatLiteral': return `float(${kind.value})`;
    case 'StringLiteral': return `string("${kind.value}")`;
    case 'CharLiteral': return `char('${kind.value}')`;
    case 'BoolLiteral': return `bool(${kind.value})`;
    case 'Ident': return `ident(${kind.value})`;
    case 'UtilityKey': return `util_key(${kind.value})`;
    case 'UtilityValue': return `util_val(${kind.value})`;
    case 'Keyword': return `kw(${kind.value})`;
    case 'TypeKeyword': return `type(${kind.value})`;
    case 'Operator': return `op(${kind.value})`;
    case 'Delimiter': return `delim(${kind.value})`;
    case 'Eof': return 'eof';
    case 'Newline': return 'newline';
    case 'Whitespace': return 'whitespace';
    case 'Comment': return 'comment';
  }
}

export function isTokenKind(kind: TokenKind, expected: string): boolean {
  switch (kind.type) {
    case 'Keyword': return kind.value === expected;
    case 'TypeKeyword': return kind.value === expected;
    case 'Operator': return kind.value === expected;
    case 'Delimiter': return kind.value === expected;
    case 'Ident': return kind.value === expected;
    default: return kind.type === expected;
  }
}
