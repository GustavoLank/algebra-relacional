import { v4 as uuidv4 } from "uuid";
export { uuidv4 };
export declare function createSvgElement<T extends SVGElement>(tag: string, classes?: string): T;
export declare function createMathMLElement<T extends MathMLElement>(tag: string, content?: string | Element | Iterable<Element>): T;
export declare const getTextWidth: (el: Element) => number;
export declare function isIdentifierStart(c: string): boolean;
export declare function isIdentifier(c: string): boolean;
export declare function isValidIdentifier(s: string): boolean;
export declare function distance(x1: number, y1: number, x2: number, y2: number): number;
export declare function squareDistance(x1: number, y1: number, x2: number, y2: number): number;
export declare function clamp(value: number, min: number, max: number): number;
export declare function caseInsensitiveEquals(a: string, b: string): boolean;
export declare function areSetsEqual<T>(a: Set<T>, b: Set<T>): boolean;
export declare function forEachLimit<T>(it: Iterator<T>, n: number, cb: (item: T, index: number) => void): boolean;
//# sourceMappingURL=util.d.ts.map