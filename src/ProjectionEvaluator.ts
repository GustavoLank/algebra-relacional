import Lexer from "./Lexer.js";
import { RelationalError, RelationSchema } from "./Relation.js";

class MalformedExpressionError extends RelationalError {
    constructor(extra: string) {
        super(`Expressão malformada: ${extra}`);
    }
}

class Evaluator {
    private lexer: Lexer;

    constructor(input: string) {
        this.lexer = new Lexer(input);
    }

    eval(schema: RelationSchema): [RelationSchema, number[]] {
        const outColumns: string[] = [];
        const outColumnsIndex: number[] = [];

        while (true) {
            const tok = this.lexer.next();
            if (!tok || tok.kind !== 'identifier') {
                throw new MalformedExpressionError("esperado um nome de atributo");
            }

            const lower = tok.value.toLocaleLowerCase();
            const index = schema.getIndex(lower);
            if (index === undefined) {
                throw new MalformedExpressionError(`o atributo '${tok.value}' não existe na relação`);
            }

            if (outColumns.some(a => a.toLocaleLowerCase() === lower)) {
                throw new MalformedExpressionError(`o atributo '${tok.value}' já foi especificado na projeção`);
            }

            outColumns.push(schema.getDisplayName(lower)!);
            outColumnsIndex.push(index);

            const nextTok = this.lexer.next();

            if (!nextTok) {
                return [new RelationSchema(outColumns), outColumnsIndex];
            }

            if (!(nextTok.kind === 'punctuation' && nextTok.value === ',')) {
                throw new MalformedExpressionError("esperado ',' entre nomes de atributos");
            }
        }
    }
}


export default Evaluator;
