import BlockRegistry, { type BlockTypeInfo } from "./BlockRegistry.js";
import { BLOCK_OPERANDS_GAP, BLOCK_PORT_RADIUS } from "./constants.js";
import { createSvgElement, uuidv4 } from "./util.js";
import EventBus from "./EventBus.js";
import { Port } from "./Port.js";
import { RelationalError } from "./Relation.js";

export type BlockId = string;

export type BlockSurface = 'workspace' | 'dragspace' | 'toolbox';

export interface BlockTextInput {
    value: string;
    width: number;
    svgGroup: SVGGElement;
    svgRect: SVGRectElement;
    svgText: SVGTextElement;
}

export class Block {
    id: BlockId;
    info: BlockTypeInfo;
    surface: BlockSurface;
    x: number;
    y: number;
    connectedTo: Port | null;
    ports: Port[];
    textInputs: BlockTextInput[];

    // The total width needed by this block, including all the blocks connected to its ports
    totalWidth: number;


    svgGroup: SVGGElement;
    svgPath: SVGPathElement;
    svgLabel: SVGTextElement;


    constructor(type: string, surface: BlockSurface = 'workspace') {
        this.id = uuidv4();
        this.info = BlockRegistry.get(type);
        this.surface = surface;
        this.x = 0;
        this.y = 0;
        this.connectedTo = null;

        this.totalWidth = BlockRegistry.getBlockWidth(type);

        this.svgGroup = createSvgElement('g', 'block');
        this.svgPath = createSvgElement('path', 'block-path');
        this.svgLabel = createSvgElement('text', 'block-text-label');
        this.svgLabel.textContent = this.info.label;
        this.svgGroup.append(this.svgPath, this.svgLabel);

        this.ports = this.info.ports.map((name) => new Port(this, name));

        this.textInputs = [];
        for (let i = 0; i < this.info.textInputCount; i++) {
            const textInput: BlockTextInput = {
                value: '',
                width: BlockRegistry.getBlockWidth(type) - 16,
                svgGroup: createSvgElement('g', 'block-input'),
                svgRect: createSvgElement('rect', 'block-input-rect'),
                svgText: createSvgElement('text', 'block-input-text')
            };
            textInput.svgGroup.setAttribute('data-block-input-index', i.toString());
            textInput.svgGroup.append(
                textInput.svgRect,
                textInput.svgText
            );
            this.svgGroup.appendChild(textInput.svgGroup);

            this.textInputs.push(textInput);
        }

        EventBus.emit('blockAdded', this);
    }

    get worldX(): number { return this.x + (this.connectedTo?.block.worldX ?? 0); }
    get worldY(): number { return this.y + (this.connectedTo?.block.worldY ?? 0); }


    moveTo(x: number, y: number) {
        this.x = x;
        this.y = y;

        EventBus.emit('blockMoved', this);
    }

    getWidth() {
        const defaultWidth = BlockRegistry.getBlockWidth(this.info.id);
        if (this.textInputs.length > 0) {
            return Math.max(Math.max(...this.textInputs.map(i => i.width)) + 8 + 8, defaultWidth);
        }
        return defaultWidth;
    }

    getTextInputWidth() {
        return this.getWidth() - 8 - 8;
    }

    getSurface() {
        return this.surface;
    }

    setSurface(surface: BlockSurface) {
        const oldSurface = this.surface;
        this.surface = surface;

        EventBus.emit('blockSurfaceChanged', {
            block: this,
            oldSurface
        });
    }

    setParentPort(port: Port) {
        const oldConnectedBlock = port.connectedBlock;
        port.connectedBlock = this;
        this.connectedTo = port;

        if (oldConnectedBlock) {
            oldConnectedBlock.moveTo(
                oldConnectedBlock.worldX + 32,
                oldConnectedBlock.worldY - 16
            );

            oldConnectedBlock.connectedTo = null;
        }

        EventBus.emit('connectionChanged', { port, oldConnectedBlock });   
    }

    setInputValue(index: number, value: string) {
        if (index >= this.textInputs.length) return;

        this.textInputs[index]!.value = value;
        EventBus.emit('blockTextInputChanged', {
            block: this,
            index
        });
    }

    disconnectParent() {
        const port = this.connectedTo;

        if (port) {
            this.moveTo(this.worldX, this.worldY);

            port.connectedBlock = null;
            this.connectedTo = null;
            
            EventBus.emit('connectionChanged', {
                port,
                oldConnectedBlock: this
            });
        }
    }

    remove() {
        EventBus.emit('blockRemoved', this);
    }

    // Recalculates total width, ports' positions and the connected blocks' positions of these ports
    recalculate() {
        const width = BlockRegistry.getBlockWidth(this.info.id);
        const height = BlockRegistry.getBlockHeight(this.info.id);

        let operandsWidth = (this.ports.length - 1) * BLOCK_OPERANDS_GAP;
        for (const port of this.ports) {
            operandsWidth += port.connectedBlock?.totalWidth ?? 2*BLOCK_PORT_RADIUS;
        }

        this.totalWidth = Math.max(width, operandsWidth);
        
        let portsY = height + 32 + BLOCK_PORT_RADIUS;
        if (this.ports.length > 1 && this.totalWidth > 1000) {
            portsY += Math.min(this.totalWidth * 0.02, 80);
        }
        
        let xAcc = -operandsWidth / 2;
        for (const port of this.ports) {
            const reservedWidth = port.connectedBlock?.totalWidth ?? 2*BLOCK_PORT_RADIUS;

            port.x = xAcc + reservedWidth / 2;
            port.y = portsY;

            port.connectedBlock && port.connectedBlock.moveTo(port.x, port.y);

            xAcc += reservedWidth + BLOCK_OPERANDS_GAP;
        }
    }

    getRootParent() {
        let res: Block = this;
        while (res.connectedTo) res = res.connectedTo.block;
        return res;
    }

    getResults() {
        try {
            const ports = new Map();
            for (const port of this.ports) {
                if (!port.connectedBlock)
                    throw new RelationalError("Uma ou mais entradas estão vazias");

                    ports.set(port.name, port.connectedBlock.getResults());
            }
            
            return this.info.fn(ports, this.textInputs.map(i => i.value));
        }
        catch (e) {
            // maybe it's not a good idea to mutate an exception?
            if (e instanceof RelationalError && !e.block) {
                e.block = this;
            }
            throw e;
        }
    }
}
