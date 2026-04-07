export interface Span {
  start: number;
  end: number;
  file: number;
}

export function makeSpan(start: number, end: number, file: number = 0): Span {
  return { start, end, file };
}

export function unknownSpan(): Span {
  return { start: 0, end: 0, file: 0 };
}

export class TergelError extends Error {
  constructor(
    public readonly kind: 'lexical' | 'parse' | 'type' | 'ownership' | 'utility' | 'io',
    message: string,
    public readonly span?: Span,
  ) {
    super(message);
    this.name = `Tergel${kind.charAt(0).toUpperCase() + kind.slice(1)}Error`;
  }
}
