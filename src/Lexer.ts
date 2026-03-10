import { isIdentifier, isIdentifierStart } from "./util.js";

interface Token {
    kind: 'number' | 'string' | 'identifier' | 'operator' | 'punctuation' | 'unknown';
    value: string;
}

const UNKNOWN_TOKEN: Token = Object.freeze({
    kind: 'unknown',
    value: ''
});

function isNumberDigit(c: string) {
    return c >= '0' && c <= '9';
}

class Lexer {
    private input: string;
    private cursor: number;
    private peekedToken: Token | undefined;

    constructor(input: string) {
        this.input = input;
        this.cursor = 0;
    }

    reset(input: string) {
        this.input = input;
        this.cursor = 0;
        this.peekedToken = undefined;
    }

    next(): Token | undefined {
        if (this.peekedToken) {
            const token = this.peekedToken;
            this.peekedToken = undefined;
            return token;
        }

        this.skipWhitespace();

        if (this.ended()) {
            return undefined;
        }

        const c = this.input[this.cursor]!;

        if (isNumberDigit(c)) {
            return this.number();
        }
        else if (isIdentifierStart(c)) {
            return this.identifier();
        }
        else if (c === '"' || c === '\'') {
            return this.string();
        }
        else if (c === '=' || c === '!' || c === '>' || c === '<' || c === '&' || c === '|' || c === '-') {
            return this.operator();
        }
        else if (c === '(' || c === ')' || c === ',') {
            this.cursor++;
            return {
                kind: 'punctuation',
                value: c
            };
        }

        return UNKNOWN_TOKEN;
    }

    peek(): Token | undefined {
        if (!this.peekedToken) {
            this.peekedToken = this.next();
        }

        return this.peekedToken;
    }


    private ended() {
        return this.cursor >= this.input.length;
    }

    private skipWhitespace() {
        while (true) {
            if (this.ended()) {
                return;
            }

            switch (this.input[this.cursor]) {
                case ' ':
                case '\n':
                case '\r':
                case '\t':
                    this.cursor++;
                    break;
                default:
                    return;
            }
        }
    }

    private number(): Token {
        const start = this.cursor;
        this.cursor++;

        let foundDecimalPoint = false;

        while (true) {
            if (this.ended()) {
                break;
            }

            const c = this.input[this.cursor]!;

            if (c === '.' && !foundDecimalPoint) {
                foundDecimalPoint = true;
            }
            else if (!isNumberDigit(c)) {
                break;
            }

            this.cursor++;
        }

        const end = this.cursor;

        return {
            kind: 'number',
            value: this.input.substring(start, end)
        };
    }

    private identifier(): Token {
        const start = this.cursor;
        this.cursor++;

        while (true) {
            if (this.ended()) {
                break;
            }

            const c = this.input[this.cursor]!;

            if (!isIdentifier(c)) {
                break;
            }

            this.cursor++;
        }

        const end = this.cursor;
        const value = this.input.substring(start, end);

        switch (value.toLocaleLowerCase()) {
            case "and":
                return {
                    kind: 'operator',
                    value: '&&'
                };
            case "or":
                return {
                    kind: 'operator',
                    value: '||'
                };
            case "not":
                return {
                    kind: 'operator',
                    value: '!'
                };
            default:
                return {
                    kind: 'identifier',
                    value
                };
        }
    }

    private operator(): Token {
        const c = this.input[this.cursor];
        this.cursor++;
        
        if (c === '=') {
            if (!this.ended() && this.input[this.cursor] === '=') {
                this.cursor++;
            }

            return {
                kind: 'operator',
                value: '='
            };
        }
        else if (c === '!') {
            if (!this.ended() && this.input[this.cursor] === '=') {
                this.cursor++;
                return {
                    kind: 'operator',
                    value: '!='
                };
            }

            return {
                kind: 'operator',
                value: '!'
            };
        }
        else if (c === '>') {
            if (!this.ended() && this.input[this.cursor] === '=') {
                this.cursor++;

                return {
                    kind: 'operator',
                    value: '>='
                };
            }

            return {
                kind: 'operator',
                value: '>'
            };
        }
        else if (c === '<') {
            if (!this.ended() && this.input[this.cursor] === '=') {
                this.cursor++;
                
                return {
                    kind: 'operator',
                    value: '<='
                };
            }

            return {
                kind: 'operator',
                value: '<'
            };
        }
        else if (c === '&' && !this.ended() && this.input[this.cursor] === '&') {
            this.cursor++;

            return {
                kind: 'operator',
                value: '&&'
            };
        }
        else if (c === '|' && !this.ended() && this.input[this.cursor] === '|') {
            this.cursor++;

            return {
                kind: 'operator',
                value: '||'
            };
        }
        else if (c === '-' && !this.ended() && this.input[this.cursor] === '>') {
            this.cursor++;

            return {
                kind: 'operator',
                value: '->'
            };
        }

        return UNKNOWN_TOKEN;
    }

    private string(): Token {
        const quote = this.input[this.cursor];
        this.cursor++;

        const start = this.cursor;

        if (this.ended()) {
            return UNKNOWN_TOKEN;
        }

        let c = this.input[this.cursor]!;
        this.cursor++;
        while (c !== quote) {
            if (this.ended()) {
                return UNKNOWN_TOKEN;
            }

            c = this.input[this.cursor]!;
            this.cursor++;
        }

        const end = this.cursor - 1;

        return {
            kind: 'string',
            value: this.input.substring(start, end)
        };
    }
}

export default Lexer;
