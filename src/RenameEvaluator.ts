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

    eval(schema: RelationSchema): [RelationSchema, Map<string, string>] {
        const outColumns: string[] = [...schema.iterDisplayNames()];
        const oldToNewDisplayNames = new Map<string, string>();

        while (true) {
            let tok = this.lexer.next();
            if (!tok || tok.kind !== 'identifier') {
                throw new MalformedExpressionError("esperado nome de atributo para renomear");
            }
            
            const index = schema.getIndex(tok.value.toLocaleLowerCase());
            if (index === undefined) {
                throw new MalformedExpressionError(`o atributo '${tok.value}' não existe na relação`);
            }
            
            const oldName = tok.value;
            
            tok = this.lexer.next();
            if (!tok || tok.kind !== 'operator' || tok.value !== '->') {
                throw new MalformedExpressionError(`esperado '→' após o atributo '${oldName}'`);
            }
            
            tok = this.lexer.next();
            if (!tok || tok.kind !== 'identifier') {
                throw new MalformedExpressionError(`esperado novo nome para o atributo '${oldName}' após '→'`);
            }

            outColumns[index] = tok.value;
            oldToNewDisplayNames.set(
                schema.getDisplayName(oldName.toLocaleLowerCase())!,
                tok.value
            );

            tok = this.lexer.next();
            if (!tok) {
                if (new Set(outColumns.map(a => a.toLocaleLowerCase())).size !== schema.size) {
                    throw new MalformedExpressionError("as renomeações causaram atributos duplicados");
                }

                return [new RelationSchema(outColumns), oldToNewDisplayNames];
            }

            if (!(tok.kind === 'punctuation' && tok.value === ',')) {
                throw new MalformedExpressionError("esperado ',' entre renomeações de atributos");
            }
        }
    }
}


export default Evaluator;
