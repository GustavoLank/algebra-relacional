import Lexer from "./Lexer.js";
import { RelationalError, RelationSchema, type RelationRow, type RelationValue } from "./Relation.js";
import { caseInsensitiveEquals, createMathMLElement } from "./util.js";

class MalformedExpressionError extends RelationalError {
    constructor(extra: string) {
        super(`Expressão malformada: ${extra}`);
    }
}

interface NumberExpr {
    kind: 'number';
    value: number;
}

interface StringExpr {
    kind: 'string';
    value: string;
}

interface BinaryExpr {
    kind: 'binary';
    op: '=' | '!=' | '>' | '>=' | '<' | '<=' | '&&' | '||';
    lhs: Expr;
    rhs: Expr;
}

interface UnaryExpr {
    kind: 'unary';
    op: '!';
    expr: Expr;
}

interface AttributeExpr {
    kind: 'attribute';
    name: string;
}

type Expr =
    NumberExpr
    | StringExpr
    | BinaryExpr
    | UnaryExpr
    | AttributeExpr;


const PRIORITY: Record<string, number> = {
    '||': 1,
    '&&': 2,
    '=': 3,
    '!=': 3,
    '<': 4,
    '<=': 4,
    '>': 4,
    '>=': 4,

    '!': 10,
};

class Parser {
    private lexer: Lexer;
    private attributeNames: Set<string>;

    constructor(input: string) {
        this.lexer = new Lexer(input);
        this.attributeNames = new Set();
    }

    // Returns the parsed expressions and all attribute names that appear in it
    parse(): [Expr, Set<string>] {
        return [this.binaryExpr(0), this.attributeNames];
    }

    simpleExpr(): Expr {
        const tok = this.lexer.next();
        if (!tok) {
            throw new MalformedExpressionError("esperada uma expressão");
        }

        switch (tok.kind) {
            case 'number':
                return {
                    kind: 'number',
                    value: parseFloat(tok.value)
                };
            case 'string':
                return {
                    kind: 'string',
                    value: tok.value
                };
            case 'identifier':
                this.attributeNames.add(tok.value.toLocaleLowerCase());
                return {
                    kind: 'attribute',
                    name: tok.value
                };
            case 'punctuation':
                if (tok.value !== '(') {
                    throw new MalformedExpressionError("esperada uma expressão");
                }

                const expr = this.binaryExpr(0);
                const nextTok = this.lexer.next();
                if (!nextTok || nextTok.kind !== 'punctuation' || nextTok.value !== ')') {
                    throw new MalformedExpressionError("parênteses não fechado");
                }
                return expr;
            default:
                throw new MalformedExpressionError("esperada uma expressão");
        }
    }

    unaryExpr(): Expr {
        const tok = this.lexer.peek();

        if (tok && tok.kind === 'operator' && tok.value === '!') {
            this.lexer.next();

            return {
                kind: 'unary',
                op: '!',
                expr: this.unaryExpr()
            };
        }

        return this.simpleExpr();
    }

    binaryExpr(minPriority: number) {
        let lhs = this.unaryExpr();

        while (true) {
            const op = this.lexer.peek();
            if (op === undefined || op.kind !== 'operator') {
                break;
            }

            const priority = PRIORITY[op.value]!;
            if (priority < minPriority) { 
                break;
            }
            this.lexer.next();
            const rhs = this.binaryExpr(priority);
            lhs = {
                kind: 'binary',
                lhs,
                rhs,
                op: op.value as BinaryExpr['op']
            };
        }

        return lhs;
    }
}

const OPERATOR_DISPLAY_CHARACTERS = {
    '||': '∨',
    '&&': '∧',
    '=': '=',
    '!=': '≠',
    '<': '<',
    '<=': '≤',
    '>': '>',
    '>=': '≥',
    '!': '¬'
};

class Evaluator {
    private expr: Expr;
    private attributeNames: Set<string>;

    constructor(input: string) {
        [this.expr, this.attributeNames] = new Parser(input).parse();
    }

    validateAtributeNames(schema: RelationSchema) {
        const diff = this.attributeNames.difference(schema.getSet());

        if (diff.size === 1) {
            throw new MalformedExpressionError(`o atributo '${diff.values().next().value}' não existe na relação`);
        }
        else if (diff.size > 0) {
            throw new MalformedExpressionError(`os atributos ${diff.values().map(attr => `'${attr}'`).toArray().join(', ')} não existe na relação`);
        }
    }

    eval(row: RelationRow) {
        return this.evalExpr(this.expr, row);
    }

    getExpr(): Expr {
        return this.expr;
    }

    private evalExpr(expr: Expr, row: RelationRow): RelationValue {
        switch (expr.kind) {
            case 'number':
            case 'string':
                return expr.value;
            case 'attribute':
                for (const attr of row.schema) {
                    if (caseInsensitiveEquals(attr, expr.name)) {
                        return row.values[row.schema.getIndex(attr)!]!;
                    }
                }
                throw new RelationalError(`o atributo '${expr.name}' não existe na relação`);
            case 'binary':
                // Don't evaluate both sides immediately to enable short-circuiting
                const lhs = this.evalExpr(expr.lhs, row);

                switch (expr.op) {
                    case '=':
                        return lhs === this.evalExpr(expr.rhs, row);
                    case '!=':
                        return lhs !== this.evalExpr(expr.rhs, row);
                    case '&&':
                        return lhs && this.evalExpr(expr.rhs, row);
                    case '||':
                        return lhs || this.evalExpr(expr.rhs, row);

                    // These values may actually be null
                    case '>':
                        return lhs! > this.evalExpr(expr.rhs, row)!;
                    case '>=':
                        return lhs! >= this.evalExpr(expr.rhs, row)!;
                    case '<':
                        return lhs! < this.evalExpr(expr.rhs, row)!;
                    case '<=':
                        return lhs! <= this.evalExpr(expr.rhs, row)!;
                }
            case 'unary':
                const operandExpr = this.evalExpr(expr.expr, row);

                switch (expr.op) {
                    case '!':
                        return !operandExpr;
                }
        }
    }



    static makeElement(expr: Expr, precedence: number): Element {
        switch (expr.kind) {
            case 'attribute':
                return createMathMLElement('mi', expr.name);
            case 'number':
                return createMathMLElement('mn', expr.value.toString());
            case 'string':
                return createMathMLElement('mtext', expr.value);
            case 'binary': {
                const el = createMathMLElement('mrow', [
                    Evaluator.makeElement(expr.lhs, PRIORITY[expr.op]!),
                    createMathMLElement('mo', OPERATOR_DISPLAY_CHARACTERS[expr.op]),
                    Evaluator.makeElement(expr.rhs, PRIORITY[expr.op]!)
                ]);
                return (expr.op === '&&' || expr.op === '||')
                    ? Evaluator.maybeParenthesizeElement(
                        el,
                        PRIORITY[expr.op]!,
                        precedence
                    )
                    : el;
            }
            case 'unary': {
                const el = Evaluator.makeElement(expr.expr, PRIORITY[expr.op]!);

                if (expr.expr.kind === 'binary') {
                    return createMathMLElement('mrow', [
                        createMathMLElement('mo', OPERATOR_DISPLAY_CHARACTERS[expr.op]),
                        createMathMLElement('mo', '('),
                        el,
                        createMathMLElement('mo', ')')
                    ]);
                }
                else {
                    return createMathMLElement('mrow', [
                        createMathMLElement('mo', OPERATOR_DISPLAY_CHARACTERS[expr.op]),
                        el,
                    ]);
                }
            }
        }
    }

    private static maybeParenthesizeElement(el: Element, this_precedence: number, precedence: number) {
        if (precedence && this_precedence > precedence) {
            return createMathMLElement('mrow', [
                createMathMLElement('mo', '('),
                el,
                createMathMLElement('mo', ')')
            ]);
        }
        return el;
    }
}


export default Evaluator;
