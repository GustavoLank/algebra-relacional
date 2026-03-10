import type { Block } from "./Block.js";
import { areSetsEqual } from "./util.js";

export class RelationalError extends Error {
    constructor(message: string, public block?: Block) {
        super(message);
    }
}

type RelationValue = number | string | boolean | null;

class RelationSet {
    private set: Set<string> = new Set();

    static fromGenerator(gen: RelationGenerator) {
        const ret = new RelationSet();
        for (const row of gen) {
            ret.set.add(RelationSet.generateKey(row));
        }
        return ret;
    }

    // This function generates ambiguity like
    // [1, "2", "3"]  -> '1|"2"|"3"|'
    // [1, "2\"|\"3"] -> '1|"2"|"3"|'
    //
    // But since all rows have the same length I think it's ok
    static generateKey(row: RelationValue[]) {
        let key = "";
        for (let i = 0; i < row.length; i++) {
            const v = row[i];
            switch (typeof v) {
            case "number":
                key += v + "|";
                break;
            case "string":
                key += "\"" + v + "\"|";
                break;
            case "boolean":
                key += v ? "true|" : "false|";
                break;
            default:
                key += "null|";
            }
        }
        return key;
    }

    has(row: RelationValue[]) {
        const key = RelationSet.generateKey(row);
        return this.set.has(key);
    }

    // Returns whether the row already existed before or not
    add(row: RelationValue[]) {
        const key = RelationSet.generateKey(row);
        const exists = this.set.has(key);
        if (!exists) {
            this.set.add(key);
        }
        return exists;
    }

    get size() {
        return this.set.size;
    }
}

class RelationSchema {
    private set: Set<string>;
    private displayNames: Map<string, string>;
    private index: Map<string, number>;

    constructor(attributes: Iterable<string>) {
        this.set = new Set();
        this.displayNames = new Map();
        this.index = new Map();
        
        let i = 0;
        for (const attr of attributes) {
            const lower = attr.toLocaleLowerCase();
            this.set.add(lower);
            this.displayNames.set(lower, attr);
            this.index.set(lower, i);
            i++;
        }
    }

    has(name: string) {
        return this.set.has(name);
    }

    equals(other: RelationSchema) {
        return areSetsEqual(this.set, other.set);
    }

    hasAttributesInCommon(other: RelationSchema) {
        return this.set.intersection(other.set).size !== 0;
    }

    union(other: RelationSchema) {
        const res = new Map(this.displayNames);
        other.displayNames.forEach((value, key) => res.has(key) || res.set(key, value));
        return new RelationSchema(res.values());
    }

    intersection(other: RelationSchema) {
        const res: string[] = [];
        this.set.intersection(other.set).forEach((key) => res.push(this.displayNames.get(key) ?? other.displayNames.get(key)!));
        return new RelationSchema(res);
    }

    getIndex(attr: string) {
        return this.index.get(attr);
    }

    getDisplayName(attr: string) {
        return this.displayNames.get(attr);
    }

    getSet() {
        return this.set;
    }

    get size() {
        return this.set.size;
    }

    iterDisplayNames() {
        return this.displayNames.values();
    }

    iter() {
        return this.set.values();
    }

    [Symbol.iterator]() {
        return this.iter();
    }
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

class Relation {
    private set: RelationSet;
    private rows: RelationValue[][];
    schema: RelationSchema;

    constructor(schema: Iterable<string> | RelationSchema) {
        this.set = new RelationSet();
        this.schema = schema instanceof RelationSchema ? schema : new RelationSchema(schema);
        this.rows = [];
    }

    static fromGenerator(gen: RelationGenerator) {
        const ret = new Relation(gen.schema);
        for (const row of gen) {
            ret.add(row);
        }
        return ret;
    }

    has(row: RelationValue[]) {
        return this.set.has(row);
    }

    add(row: RelationValue[]) {
        if (!this.set.add(row)) {
            this.rows.push(row);
            return false;
        }
        return true;
    }

    get(i: number) {
        return this.rows[i];
    }

    get size() {
        return this.set.size;
    }

    get attributeCount() {
        return this.schema.size;
    }
}

export { Relation, RelationSet, RelationSchema, type RelationGenerator, type RelationValue, type RelationRow };
