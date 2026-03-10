import { BLOCK_MIN_TOTAL_WIDTH } from "./constants.js";
import EventBus from "./EventBus.js";
import { RelationalError, RelationSchema, RelationSet, type RelationGenerator } from "./Relation.js";
import SelectionEvaluator from "./SelectionEvaluator.js";
import ProjectionEvaluator from "./ProjectionEvaluator.js";
import RenameEvaluator from "./RenameEvaluator.js";
import { createMathMLElement, createSvgElement, getTextWidth, isValidIdentifier } from "./util.js";

interface BlockTypeInfo {
    id: string;
    label: string;
    colors: {
        fill: string;
        input?: string;
        dark?: {
            fill: string;
            input?: string;
        };
    };
    ports: string[];
    textInputCount: number;
    fn: (ports: Map<string, RelationGenerator>, textInputs: string[]) => RelationGenerator;
}

interface BlockWidthCache {
    label: number;
    block: number;
}

class BlockRegistryImpl {
    registry: Map<string, BlockTypeInfo>;
    widthCache: Map<string, BlockWidthCache>;

    constructor() {
        this.registry = new Map();
        this.widthCache = new Map();
    }

    private getBlockWidthData(id: string) {
        const info = this.get(id);
        const data = this.widthCache.get(id);
        if (data === undefined) {
            let blockWidth = 2*12;

            const el = createSvgElement('text', 'block-text-label');
            document.body.appendChild(el);
            el.textContent = info.label;
            const labelWidth = getTextWidth(el);
            el.remove();

            blockWidth += labelWidth;
            blockWidth = Math.max(blockWidth, BLOCK_MIN_TOTAL_WIDTH);

            const newData = {
                label: labelWidth,
                block: blockWidth
            };
            this.widthCache.set(info.id, newData);
            return newData;
        }
        return data;
    }

    get(id: string) {
        const info = this.registry.get(id);
        if (info) return info;
        throw new Error(`Block type '${id}' is not registered`);
    }

    register(info: BlockTypeInfo) {
        if (this.registry.has(info.id))
            throw new Error(`Block type '${info.id}' is already registered`);

        this.registry.set(info.id, info);

        EventBus.emit('blockTypeRegistered', info);
    }

    getBlockLabelWidth(id: string) {
        return this.getBlockWidthData(id).label;
    }

    getBlockWidth(id: string) {   
        return this.getBlockWidthData(id).block;
    }

    getBlockHeight(id: string) {
        const info = this.get(id);
        let height = 32;
        height += (8 + 24) * info.textInputCount;
        return height;
    }

    getTotalBlockHeight(id: string) {
        const info = this.get(id);
        let height = 32 + 16;
        if (info.ports.length > 0) height += 50;
        height += (8 + 16) * info.textInputCount;
        return height;
    }

    init() {
        this.register({
            id: 'projection',
            label: "Projeção",
            colors: {
                fill: "#3A86FF",
                input: "#81b3f5"
            },
            ports: ['operand'],
            textInputCount: 1,
            fn: (ports, textInputs) => {
                const operand = ports.get('operand')!;
                const [newSchema, newSchemaIndex] = new ProjectionEvaluator(textInputs[0]!).eval(operand.schema);

                return {
                    schema: newSchema,

                    // π_{attributes} ({relation})
                    createMathML: (prepends) => createMathMLElement('mrow', [
                        createMathMLElement('msub', [
                            createMathMLElement('mo', 'π'),
                            createMathMLElement('mrow', 
                                newSchema
                                    .iter()
                                    .map(attrName => createMathMLElement('mi', attrName))
                                    .flatMap((item, i) => i === 0 ? [item] : [createMathMLElement('mo', ','), item])
                            )
                        ]),
                        createMathMLElement('mrow', [
                            createMathMLElement('mo', '('),
                            operand.createMathML(prepends, false),
                            createMathMLElement('mo', ')'),
                        ])
                    ]),

                    *[Symbol.iterator]() {
                        for (const row of operand) {
                            yield newSchemaIndex.map(i => row[i]!);
                        }
                    }
                }
            },
        });

        this.register({
            id: 'selection',
            label: "Seleção",
            colors: {
                fill: "#2ECC71",
                input: "#69eb9d",
            },
            ports: ["operand"],
            textInputCount: 1,
            fn: (ports, textInputs) => {
                const operand = ports.get('operand')!;
                const evaluator = new SelectionEvaluator(textInputs[0]!);

                evaluator.validateAtributeNames(operand.schema);

                const expr = evaluator.getExpr();
                
                return {
                    schema: operand.schema,

                    createMathML: (prepends) => createMathMLElement('mrow', [
                        createMathMLElement('msub', [
                            createMathMLElement('mo', 'σ'),
                            SelectionEvaluator.makeElement(expr, 0)
                        ]),
                        createMathMLElement('mrow', [
                            createMathMLElement('mo', '('),
                            operand.createMathML(prepends, false),
                            createMathMLElement('mo', ')'),
                        ])
                    ]),

                    *[Symbol.iterator]() {
                        for (const row of operand) {
                            if (evaluator.eval({ schema: operand.schema, values: row })) {
                                yield row;
                            }
                        }
                    }
                }
            },
        });
        
        this.register({
            id: 'cartesian_product',
            label: "Produto Cartesiano",
            colors: {
                fill: "#8338EC"
            },
            ports: ["lhs", "rhs"],
            textInputCount: 0,
            fn: (ports) => {
                const lhs = ports.get('lhs')!;
                const rhs = ports.get('rhs')!;

                if (lhs.schema.hasAttributesInCommon(rhs.schema)) {
                    throw new RelationalError("Duas relações tem uma ou mais colunas com nomes iguais");
                }

                const newSchema = lhs.schema.union(rhs.schema);

                return {
                    schema: newSchema,
                    createMathML: createBinaryOperationTextGenerator('×', lhs, rhs),
                    *[Symbol.iterator]() {
                        for (const lhsRow of lhs) {
                            for (const rhsRow of rhs) {
                                yield [...lhsRow, ...rhsRow];
                            }
                        }
                    }
                };
            },
        });

        this.register({
            id: 'natural_join',
            label: "Junção Natural",
            colors: {
                fill: "#118AB2"
            },
            ports: ["lhs", "rhs"],
            textInputCount: 0,
            fn: (ports) => {
                const lhs = ports.get('lhs')!;
                const rhs = ports.get('rhs')!;
                const shared = lhs.schema.intersection(rhs.schema);

                if (shared.size === 0) {
                    throw new RelationalError("As duas relações não têm nenhuma coluna em comum");
                }

                const newSchema = lhs.schema.union(rhs.schema);

                return {
                    schema: newSchema,
                    createMathML: createBinaryOperationTextGenerator('⋈', lhs, rhs),
                    *[Symbol.iterator]() {
                        for (const lhsRow of lhs) {
                            for (const rhsRow of rhs) {
                                if (!shared.iter().every(attr => lhsRow[lhs.schema.getIndex(attr)!]! === rhsRow[rhs.schema.getIndex(attr)!]!)) {
                                    continue;
                                }

                                const newRow = [...lhsRow];

                                for (const attr of rhs.schema) {
                                    if (shared.has(attr)) continue;
                                    newRow.push(rhsRow[rhs.schema.getIndex(attr)!]!);
                                }

                                yield newRow;
                            }
                        }
                    }
                };
            },
        });

        this.register({
            id: 'union',
            label: "União",
            colors: {
                fill: "#FFBE0B"
            },
            ports: ["lhs", "rhs"],
            textInputCount: 0,
            fn: (ports) => {
                const lhs = ports.get('lhs')!;
                const rhs = ports.get('rhs')!;

                if (!lhs.schema.equals(rhs.schema)) {
                    throw new RelationalError("As duas relações não têm colunas iguais");
                }

                return {
                    schema: lhs.schema,
                    createMathML: createBinaryOperationTextGenerator('∪', lhs, rhs),
                    *[Symbol.iterator]() {
                        for (const row of lhs) {
                            yield row;
                        }
                        for (const row of rhs) {
                            yield row;
                        }
                    }
                };
            },
        });

        this.register({
            id: 'intersection',
            label: "Interseção",
            colors: {
                fill: "#D7263D"
            },
            ports: ["lhs", "rhs"],
            textInputCount: 0,
            fn: (ports) => {
                const lhs = ports.get('lhs')!;
                const rhs = ports.get('rhs')!;

                if (!lhs.schema.equals(rhs.schema)) {
                    throw new RelationalError("As duas relações não têm colunas iguais");
                }

                const rhsSet = RelationSet.fromGenerator(rhs);

                return {
                    schema: lhs.schema,
                    createMathML: createBinaryOperationTextGenerator('∩', lhs, rhs),
                    *[Symbol.iterator]() {
                        for (const row of lhs) {
                            if (rhsSet.has(row)) {
                                yield row;
                            }
                        }
                    }
                };
            },
        });

        this.register({
            id: 'difference',
            label: "Diferença",
            colors: {
                fill: "#FB8500"
            },
            ports: ["lhs", "rhs"],
            textInputCount: 0,
            fn: (ports) => {
                const lhs = ports.get('lhs')!;
                const rhs = ports.get('rhs')!;

                if (!lhs.schema.equals(rhs.schema)) {
                    throw new RelationalError("As duas relações não têm colunas iguais");
                }

                const rhsSet = RelationSet.fromGenerator(rhs);

                return {
                    schema: lhs.schema,
                    createMathML: createBinaryOperationTextGenerator('−', lhs, rhs),
                    *[Symbol.iterator]() {
                        for (const row of lhs) {
                            if (!rhsSet.has(row)) {
                                yield row;
                            }
                        }
                    }
                };
            },
        });

        this.register({
            id: 'rename',
            label: "Renomear Atributos",
            colors: {
                fill: "#343b41",
                input: "#617485"
            },
            ports: ['operand'],
            textInputCount: 1,
            fn: (ports, textInputs) => {
                const operand = ports.get('operand')!;
                const [newSchema, oldToNewDisplayNames] = new RenameEvaluator(textInputs[0]!).eval(operand.schema);

                return {
                    schema: newSchema,

                    // ρ_{oldAttr -> newAttr, ...} ({relation})
                    createMathML: (prepends) => createMathMLElement('mrow', [
                        createMathMLElement('msub', [
                            createMathMLElement('mo', 'ρ'),
                            createMathMLElement('mrow',
                                oldToNewDisplayNames
                                    .entries()
                                    .map(([oldAttr, newAttr]) => createMathMLElement('mrow', [
                                        createMathMLElement('mi', oldAttr),
                                        createMathMLElement('mo', "→"),
                                        createMathMLElement('mi', newAttr)
                                    ]))
                                    .flatMap((item, i) => i === 0 ? [item] : [createMathMLElement('mo', ','), item])
                            )
                        ]),
                        createMathMLElement('mrow', [
                            createMathMLElement('mo', '('),
                            operand.createMathML(prepends, false),
                            createMathMLElement('mo', ')'),
                        ])
                    ]),

                    *[Symbol.iterator]() {
                        for (const row of operand) {
                            yield row;
                        }
                    }
                }
            },
        });

        this.register({
            id: 'rename_relation',
            label: "Renomear Relação",
            colors: {
                fill: "#502e2e",
                input: "#856161"
            },
            ports: ['operand'],
            textInputCount: 1,
            fn: (ports, textInputs) => {
                const operand = ports.get('operand')!;
                const relationName = textInputs[0]!.trim();

                if (!isValidIdentifier(relationName)) {
                    throw new RelationalError("O novo nome da relação é inválido");
                }

                return {
                    schema: operand.schema,

                    createMathML: (prepends) => {
                        const expr = operand.createMathML(prepends, false);

                        if (relationName) {
                            prepends.push(createMathMLElement('mrow', [
                                createMathMLElement('mi', relationName),
                                createMathMLElement('mo', '='),
                                expr
                            ]));
                            return createMathMLElement('mi', relationName);
                        }
                        return expr;
                    },

                    *[Symbol.iterator]() {
                        for (const row of operand) {
                            yield row;
                        }
                    }
                }
            },
        });

        this.register({
            id: 'table1',
            label: "Tabela 1",
            colors: {
                fill: "#6C757D"
            },
            ports: [],
            textInputCount: 0,
            fn: () => {
                return {
                    schema: new RelationSchema(["id", "nameA", "ageA"]),
                    createMathML: () => createMathMLElement('mi', "Tabela 1"),
                    *[Symbol.iterator]() {
                        yield [0, "abcd", 10];
                        yield [1, "efgh", 11];
                        yield [2, "ijkl", 12];
                        yield [3, "mnop", 13];
                        yield [4, "qrst", 14];
                        yield [5, "uvwx", 15];
                    }
                };
            },
        });

        this.register({
            id: 'table2',
            label: "Tabela 2",
            colors: {
                fill: "#6C757D"
            },
            ports: [],
            textInputCount: 0,
            fn: () => {
                return {
                    schema: new RelationSchema(["ID", "nameB", "ageB"]),
                    createMathML: () => createMathMLElement('mi', "Tabela 2"),
                    *[Symbol.iterator]() {
                        yield [0, "ijkl", 20];
                        yield [1, "mnop", 21];
                        yield [2, "abcd", 22];
                        yield [3, "qrst", 23];
                        yield [4, "efgh", 24];
                        yield [5, "uvwx", 25];
                    }
                };
            },
        });

        this.register({
            id: 'table3',
            label: "Tabela 3",
            colors: {
                fill: "#6C757D"
            },
            ports: [],
            textInputCount: 0,
            fn: () => {
                return {
                    schema: new RelationSchema(["idB", "nameB", "ageB"]),
                    createMathML: () => createMathMLElement('mi', "Tabela 3"),
                    *[Symbol.iterator]() {
                        yield [0, "abcd", 30];
                        yield [1, "efgh", 31];
                        yield [2, "ijkl", 32];
                        yield [3, "mnop", 33];
                        yield [4, "qrst", 34];
                        yield [5, "uvwx", 35];
                    }
                };
            },
        });

        this.register({
            id: 'numbers',
            label: "Números",
            colors: {
                fill: "#6C757D"
            },
            ports: [],
            textInputCount: 0,
            fn: () => {
                return {
                    schema: new RelationSchema(["a", "b"]),
                    createMathML: () => createMathMLElement('mi', "Números"),
                    *[Symbol.iterator]() {
                        for (let i = 0; i < 1000; i++) yield [i, i];
                    }
                };
            },
        });
    }
}



function createBinaryOperationTextGenerator(op: string, lhs: RelationGenerator, rhs: RelationGenerator) {
    return (prepends: MathMLElement[], paren: boolean) => {
        const el = createMathMLElement('mrow', [
            lhs.createMathML(prepends, true),
            createMathMLElement('mo',  op),
            rhs.createMathML(prepends, true),
        ]);
        return paren
            ? createMathMLElement('mrow', [
                createMathMLElement('mo', '('),
                el,
                createMathMLElement('mo', ')')
            ])
            : el;
    };
}



const BlockRegistry = new BlockRegistryImpl();

export {
    type BlockTypeInfo,
    BlockRegistry
};

export default BlockRegistry;
