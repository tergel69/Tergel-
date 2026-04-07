import { Type } from '../ast/types';

export class Scope {
  private parent: Scope | null = null;
  private variables: Map<string, Type> = new Map();

  static root(): Scope {
    const scope = new Scope();
    scope.variables.set('true', { kind: 'primitive', name: 'bool' });
    scope.variables.set('false', { kind: 'primitive', name: 'bool' });
    scope.variables.set('launch', { kind: 'fn', params: [], ret: { kind: 'primitive', name: 'void' } });
    return scope;
  }

  child(): Scope {
    const child = new Scope();
    child.parent = this;
    return child;
  }

  insert(name: string, ty: Type): void {
    this.variables.set(name, ty);
  }

  lookup(name: string): Type | null {
    if (this.variables.has(name)) {
      return this.variables.get(name) || null;
    }
    if (this.parent) {
      return this.parent.lookup(name);
    }
    return null;
  }

  contains(name: string): boolean {
    if (this.variables.has(name)) return true;
    if (this.parent) return this.parent.contains(name);
    return false;
  }
}
