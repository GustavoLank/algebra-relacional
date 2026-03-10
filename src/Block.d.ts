import { type BlockTypeInfo } from "./BlockRegistry.js";
import { Port } from "./Port.js";
export type BlockId = string;
export type BlockSurface = 'workspace' | 'dragspace' | 'toolbox';
export interface BlockTextInput {
    value: string;
    width: number;
    svgGroup: SVGGElement;
    svgRect: SVGRectElement;
    svgText: SVGTextElement;
}
export declare class Block {
    id: BlockId;
    info: BlockTypeInfo;
    surface: BlockSurface;
    x: number;
    y: number;
    connectedTo: Port | null;
    ports: Port[];
    textInputs: BlockTextInput[];
    totalWidth: number;
    svgGroup: SVGGElement;
    svgPath: SVGPathElement;
    svgLabel: SVGTextElement;
    constructor(type: string, surface?: BlockSurface);
    get worldX(): number;
    get worldY(): number;
    moveTo(x: number, y: number): void;
    getWidth(): number;
    getTextInputWidth(): number;
    getSurface(): BlockSurface;
    setSurface(surface: BlockSurface): void;
    setParentPort(port: Port): void;
    setInputValue(index: number, value: string): void;
    disconnectParent(): void;
    remove(): void;
    recalculate(): void;
    getRootParent(): Block;
    getResults(): import("./Relation.js").RelationGenerator;
}
//# sourceMappingURL=Block.d.ts.map