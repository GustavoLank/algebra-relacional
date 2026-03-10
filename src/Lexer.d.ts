interface Token {
    kind: 'number' | 'string' | 'identifier' | 'operator' | 'punctuation' | 'unknown';
    value: string;
}
declare class Lexer {
    private input;
    private cursor;
    private peekedToken;
    constructor(input: string);
    reset(input: string): void;
    next(): Token | undefined;
    peek(): Token | undefined;
    private ended;
    private skipWhitespace;
    private number;
    private identifier;
    private operator;
    private string;
}
export default Lexer;
//# sourceMappingURL=Lexer.d.ts.map