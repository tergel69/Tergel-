import { Token } from '../tokens';
export declare class Lexer {
    private source;
    private pos;
    private line;
    private column;
    private fileId;
    private inUtilityBlock;
    constructor(source: string, fileId?: number);
    tokenize(): Token[];
    private advance;
    private peek;
    private makeSpan;
    private makeToken;
    private readString;
    private readCharLiteral;
    private readNumber;
    private readIdent;
    private shouldTreatAsAngleDelimiter;
    private peekNextNonWhitespace;
}
//# sourceMappingURL=lexer.d.ts.map