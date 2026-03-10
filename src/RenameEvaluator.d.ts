import { RelationSchema } from "./Relation.js";
declare class Evaluator {
    private lexer;
    constructor(input: string);
    eval(schema: RelationSchema): [RelationSchema, Map<string, string>];
}
export default Evaluator;
//# sourceMappingURL=RenameEvaluator.d.ts.map