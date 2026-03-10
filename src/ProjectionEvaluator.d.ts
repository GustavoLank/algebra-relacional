import { RelationSchema } from "./Relation.js";
declare class Evaluator {
    private lexer;
    constructor(input: string);
    eval(schema: RelationSchema): [RelationSchema, number[]];
}
export default Evaluator;
//# sourceMappingURL=ProjectionEvaluator.d.ts.map