import type { Block } from "./Block.js";
export declare class RelationalError extends Error {
    block?: Block | undefined;
    constructor(message: string, block?: Block | undefined);
}
type RelationValue = number | string | boolean | null;
declare class RelationSet {
    private set;
    static fromGenerator(gen: RelationGenerator): RelationSet;
    static generateKey(row: RelationValue[]): string;
    has(row: RelationValue[]): boolean;
    add(row: RelationValue[]): boolean;
    get size(): number;
}
declare class RelationSchema {
    private set;
    private displayNames;
    private index;
    constructor(attributes: Iterable<string>);
    has(name: string): boolean;
    equals(other: RelationSchema): boolean;
    hasAttributesInCommon(other: RelationSchema): boolean;
    union(other: RelationSchema): RelationSchema;
    intersection(other: RelationSchema): RelationSchema;
    getIndex(attr: string): number | undefined;
    getDisplayName(attr: string): string | undefined;
    getSet(): Set<string>;
    get size(): number;
    iterDisplayNames(): MapIterator<string>;
    iter(): SetIterator<string>;
    [Symbol.iterator](): SetIterator<string>;
}
interface RelationGenerator {
    schema: RelationSchema;
    createMathML: (prepends: MathMLElement[], paren: boolean) => MathMLElement;
    [Symbol.iterator](): Iterator<RelationValue[]>;
}
interface RelationRow {
    schema: RelationSchema;
    values: RelationValue[];
}
declare class Relation {
    private set;
    private rows;
    schema: RelationSchema;
    constructor(schema: Iterable<string> | RelationSchema);
    static fromGenerator(gen: RelationGenerator): Relation;
    has(row: RelationValue[]): boolean;
    add(row: RelationValue[]): boolean;
    get(i: number): RelationValue[] | undefined;
    get size(): number;
    get attributeCount(): number;
}
export { Relation, RelationSet, RelationSchema, type RelationGenerator, type RelationValue, type RelationRow };
//# sourceMappingURL=Relation.d.ts.map