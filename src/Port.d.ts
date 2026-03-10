import type { Block } from "./Block.js";
export type PortId = string;
export declare class Port {
    id: PortId;
    block: Block;
    name: string;
    connectedBlock: Block | null;
    x: number;
    y: number;
    svgPath: SVGPathElement;
    svgLinePath: SVGPathElement;
    constructor(block: Block, name: string);
    get worldX(): number;
    get worldY(): number;
}
//# sourceMappingURL=Port.d.ts.map