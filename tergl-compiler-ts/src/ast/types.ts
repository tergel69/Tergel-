import { Span } from '../error';

export type PrimitiveType =
  | 'int' | 'u8' | 'u16' | 'u32' | 'u64'
  | 'i8' | 'i16' | 'i32' | 'i64'
  | 'f32' | 'f64' | 'bool' | 'char' | 'string' | 'void';

export type Type =
  | { kind: 'primitive'; name: PrimitiveType }
  | { kind: 'generic'; name: string; args: Type[] }
  | { kind: 'ref'; inner: Type }
  | { kind: 'mutRef'; inner: Type }
  | { kind: 'rawPtr'; inner: Type }
  | { kind: 'gc'; inner: Type }
  | { kind: 'option'; inner: Type }
  | { kind: 'result'; ok: Type; err: Type }
  | { kind: 'fn'; params: Type[]; ret: Type }
  | { kind: 'tuple'; types: Type[] }
  | { kind: 'custom'; name: string }
  | { kind: 'never' }
  | { kind: 'infer' };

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

export function typeToString(ty: Type): string {
  switch (ty.kind) {
    case 'primitive': return ty.name;
    case 'generic':
      return ty.args.length === 0 ? ty.name : `${ty.name}<${ty.args.map(typeToString).join(', ')}>`;
    case 'ref': return `Ref<${typeToString(ty.inner)}>`;
    case 'mutRef': return `MutRef<${typeToString(ty.inner)}>`;
    case 'rawPtr': return `RawPtr<${typeToString(ty.inner)}>`;
    case 'gc': return `Gc<${typeToString(ty.inner)}>`;
    case 'option': return `Option<${typeToString(ty.inner)}>`;
    case 'result': return `Result<${typeToString(ty.ok)}, ${typeToString(ty.err)}>`;
    case 'fn': return `fn(${ty.params.map(typeToString).join(', ')}) -> ${typeToString(ty.ret)}`;
    case 'tuple': return `(${ty.types.map(typeToString).join(', ')})`;
    case 'custom': return ty.name;
    case 'never': return '!';
    case 'infer': return '_';
  }
}
