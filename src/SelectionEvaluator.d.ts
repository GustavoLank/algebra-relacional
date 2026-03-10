import { RelationSchema, type RelationRow, type RelationValue } from "./Relation.js";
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
type Expr = NumberExpr | StringExpr | BinaryExpr | UnaryExpr | AttributeExpr;
declare class Evaluator {
    private expr;
    private attributeNames;
    constructor(input: string);
    validateAtributeNames(schema: RelationSchema): void;
    eval(row: RelationRow): RelationValue;
    getExpr(): Expr;
    private evalExpr;
    static makeElement(expr: Expr, precedence: number): Element;
    private static maybeParenthesizeElement;
}
export default Evaluator;
//# sourceMappingURL=SelectionEvaluator.d.ts.map