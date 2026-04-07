"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Scope = void 0;
class Scope {
    parent = null;
    variables = new Map();
    static root() {
        const scope = new Scope();
        scope.variables.set('true', { kind: 'primitive', name: 'bool' });
        scope.variables.set('false', { kind: 'primitive', name: 'bool' });
        scope.variables.set('launch', { kind: 'fn', params: [], ret: { kind: 'primitive', name: 'void' } });
        return scope;
    }
    child() {
        const child = new Scope();
        child.parent = this;
        return child;
    }
    insert(name, ty) {
        this.variables.set(name, ty);
    }
    lookup(name) {
        if (this.variables.has(name)) {
            return this.variables.get(name) || null;
        }
        if (this.parent) {
            return this.parent.lookup(name);
        }
        return null;
    }
    contains(name) {
        if (this.variables.has(name))
            return true;
        if (this.parent)
            return this.parent.contains(name);
        return false;
    }
}
exports.Scope = Scope;
//# sourceMappingURL=scope.js.map