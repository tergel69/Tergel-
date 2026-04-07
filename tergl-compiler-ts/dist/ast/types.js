"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeToString = typeToString;
function typeToString(ty) {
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
//# sourceMappingURL=types.js.map