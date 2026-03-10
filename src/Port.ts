import { createSvgElement, uuidv4 } from "./util.js";
import type { Block } from "./Block.js";

export type PortId = string;

export class Port {
    id: PortId;
    block: Block;
    name: string;
    connectedBlock: Block | null;
    x: number;
    y: number;


    svgPath: SVGPathElement;
    svgLinePath: SVGPathElement;


    constructor(block: Block, name: string) {
        this.id = uuidv4();
        this.block = block;
        this.name = name;
        this.connectedBlock = null;
        this.x = 0;
        this.y = 0;

        this.svgPath = createSvgElement('path');
        this.svgLinePath = createSvgElement('path');
        block.svgGroup.append(this.svgPath, this.svgLinePath);
    }

    get worldX() { return this.x + this.block.worldX; }
    get worldY() { return this.y + this.block.worldY; }
}
