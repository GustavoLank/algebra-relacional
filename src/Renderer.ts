import { BLOCK_CORNER_RADIUS, BLOCK_CONNECTION_RADIUS, BLOCK_PORT_RADIUS, BLOCK_CONNECTION_WIDTH } from "./constants.js";
import { createSvgElement, getTextWidth } from "./util.js";
import { Block } from "./Block.js";
import BlockController from "./BlockController.js";
import EventBus, { type Events } from "./EventBus.js";
import Workspace from "./Workspace.js";
import BlockRegistry from "./BlockRegistry.js";
import Interface from "./Interface.js";
import Coords from "./Coords.js";


class RendererImpl {
    private readonly connectionIndicator: SVGCircleElement;

    constructor() {
        this.connectionIndicator = createSvgElement('circle', 'connection-indicator');
        this.connectionIndicator.setAttribute('cx', '0');
        this.connectionIndicator.setAttribute('cy', '0');
        this.connectionIndicator.setAttribute('r', '22');
        Interface.dragspaceSvg.appendChild(this.connectionIndicator);


        this.onBlockAdded = this.onBlockAdded.bind(this);
        this.onBlockRemoved = this.onBlockRemoved.bind(this);
        this.onConnectionChanged = this.onConnectionChanged.bind(this);
        this.onBlockSelected = this.onBlockSelected.bind(this);
        this.onBlockDeselected = this.onBlockDeselected.bind(this);
        this.onBlockSurfaceChanged = this.onBlockSurfaceChanged.bind(this);
        this.onBlockMoved = this.onBlockMoved.bind(this);
        this.onTextInputChanged = this.onTextInputChanged.bind(this);
        this.onBlockEvaluationError = this.onBlockEvaluationError.bind(this);

        this.setupEventListeners();
    }

    private setupEventListeners() {
        EventBus.on('blockAdded', this.onBlockAdded);
        EventBus.on('blockRemoved', this.onBlockRemoved);
        EventBus.on('connectionChanged', this.onConnectionChanged);
        EventBus.on('blockSelected', this.onBlockSelected);
        EventBus.on('blockDeselected', this.onBlockDeselected);
        EventBus.on('blockSurfaceChanged', this.onBlockSurfaceChanged);
        EventBus.on('blockMoved', this.onBlockMoved);
        EventBus.on('blockTextInputChanged', this.onTextInputChanged);
        EventBus.on('blockEvaluationError', this.onBlockEvaluationError);
    }

    private onBlockAdded(block: Events['blockAdded']) {
        switch (block.getSurface()) {
            case 'workspace':
                Interface.cameraSvg.appendChild(block.svgGroup);
                break;
            case 'dragspace':
                Interface.dragspaceSvg.appendChild(block.svgGroup);
                block.svgGroup.classList.add('dragging');
                break;
            case 'toolbox':
                Interface.toolboxSvg.appendChild(block.svgGroup);
                break;
        }
        
        this.prepareToRender(block);
        this.firstRenderBlock(block);
    }

    private onBlockRemoved(block: Events['blockRemoved']) {
        if (!block.connectedTo) {
            block.svgGroup.classList.remove('dragging');
            block.svgGroup.classList.remove('error');
            block.svgGroup.classList.add('pre-exit');

            // The `pre-exit` class sets the `transition` property, but it doesn't
            // seem to take effect immediately.
            requestAnimationFrame(() => {
                block.svgGroup.classList.add('exit');
                block.svgGroup.setAttribute(
                    'transform',
                    `${block.svgGroup.getAttribute('transform')} scale(0.8)`
                );

                block.svgGroup.addEventListener('transitionend', () => {
                    block.svgGroup.remove();
                }, { once: true });
            });
        }
    }

    private onConnectionChanged(data: Events['connectionChanged']) {
        const { port, oldConnectedBlock } = data;

        if (oldConnectedBlock) {
            if (oldConnectedBlock.svgGroup.parentElement as Element !== Interface.dragspaceSvg as Element)
                Interface.viewportSvg.insertBefore(oldConnectedBlock.svgGroup, port.block.getRootParent().svgGroup);
            this.setBlockPosition(oldConnectedBlock);
        }

        port.connectedBlock && port.block.svgGroup.appendChild(port.connectedBlock.svgGroup);
        
        this.prepareToRender(port.block);

        const rootParent = port.block.getRootParent();
        this.renderBlock(rootParent);
        this.renderConnections(rootParent);
    }

    private onBlockSelected(block: Events['blockSelected']) {
        block.svgGroup.classList.add('selected');
        block.svgGroup.classList.remove('error');
    }

    private onBlockDeselected(block: Events['blockDeselected']) {
        block.svgGroup.classList.remove('selected');
    }

    private onBlockEvaluationError(block: Events['blockEvaluationError']) {
        block.svgGroup.classList.add('error');
    }

    private onBlockSurfaceChanged(data: Events['blockSurfaceChanged']) {
        const {
            block,
            oldSurface
        } = data;

        block.svgGroup.classList.remove('error');

        if (oldSurface === 'dragspace') {
            this.connectionIndicator.classList.remove('active');
            block.svgGroup.classList.remove('dragging');
        }

        if (block.getSurface() === 'dragspace') {
            Interface.dragspaceSvg.appendChild(block.svgGroup);
            block.svgGroup.classList.add('dragging');
        }
        else if (block.getSurface() === 'workspace') {
            // The block may have just been appended to its parent,
            // so check if it is in the drag space first
            if (block.svgGroup.parentElement as Element === Interface.dragspaceSvg)
                Interface.cameraSvg.appendChild(block.svgGroup);
        }
        else if (block.getSurface() === 'toolbox') {
            Interface.toolboxSvg.appendChild(block.svgGroup);
        }
    }

    private onBlockMoved(block: Events['blockMoved']) {
        this.setBlockPosition(block);

        if (BlockController.isDragging(block)) {
            const port = Workspace.getClosestAvailableConnection(block);
            if (port) {
                const [indicatorX, indicatorY] = Coords.workspaceToDragspace(port.worldX, port.worldY);

                this.connectionIndicator.classList.add('active');
                this.connectionIndicator.setAttribute(
                    'transform',
                    `translate(${indicatorX}, ${indicatorY})`
                );
            }
            else {
                this.connectionIndicator.classList.remove('active');
            }
        }
    }

    private onTextInputChanged({ block, index }: Events['blockTextInputChanged']) {
        block.svgGroup.classList.remove('error');

        const el = createSvgElement('text', 'block-text-label');
        document.body.appendChild(el);
        el.textContent = block.textInputs[index]!.value;
        const textWidth = getTextWidth(el) + 16;
        el.remove();

        const blockDefaultWidth = BlockRegistry.getBlockWidth(block.info.id);
        
        block.textInputs[index]!.width = Math.max(textWidth, blockDefaultWidth - 8 - 8);
        block.textInputs[index]!.svgText.textContent = block.textInputs[index]!.value;

        this.renderBlock(block);
    }


    private setBlockPosition(block: Block) {
        block.svgGroup.setAttribute('transform', `translate(${block.x},${block.y})`);
    }

    private prepareToRender(block: Block) {
        block.recalculate();
        while (block.connectedTo) {
            block = block.connectedTo.block;
            block.recalculate();
        }
    }

    // Init all the attributes that may or may not be changed later.
    private firstRenderBlock(block: Block) {
        block.svgGroup.setAttribute('data-block-id', block.id);

        block.svgPath.setAttribute('fill', block.info.colors.fill);
        this.setBlockPosition(block);

        block.svgLabel.setAttribute('text-anchor', 'middle');
        block.svgLabel.setAttribute('dominant-baseline', 'central');
        block.svgLabel.setAttribute('y', '16');

        for (const port of block.ports) {
            port.svgPath.setAttribute('stroke', block.info.colors.fill);
            port.svgPath.setAttribute('stroke-width', BLOCK_CONNECTION_WIDTH.toString());
            
            port.svgLinePath.setAttribute('stroke', block.info.colors.fill);
            port.svgLinePath.setAttribute('stroke-width', BLOCK_CONNECTION_WIDTH.toString());
            port.svgLinePath.setAttribute('transform', `translate(0,-${BLOCK_CONNECTION_WIDTH / 2})`);
        }

        for (let i = 0; i < block.textInputs.length; i++) {
            const textInput = block.textInputs[i]!;

            textInput.svgRect.setAttribute('transform', `translate(${-(textInput.width / 2)}, ${32 * (i + 1)})`);

            textInput.svgRect.setAttribute('width', `${block.textInputs[i]!.width}`);
            textInput.svgRect.setAttribute('height', '24');
            textInput.svgRect.setAttribute('rx', '4');
            textInput.svgRect.setAttribute('fill', block.info.colors.input ?? '');

            textInput.svgText.setAttribute('text-anchor', 'middle');
            textInput.svgText.setAttribute('dominant-baseline', 'central');
            textInput.svgText.setAttribute('transform', `translate(0, ${32 * (i + 1) + 12})`);
        }

        this.renderBlock(block);
        this.renderConnections(block);
    }

    private renderBlock(block: Block) {
        const width = block.getWidth();
        const height = BlockRegistry.getBlockHeight(block.info.id);
        const halfWidth = width / 2;

        block.svgPath.setAttribute('d', `M-${halfWidth},8 a8,8 0 0,1 8,-8 h${(width - 2*BLOCK_CONNECTION_RADIUS - 2*BLOCK_CORNER_RADIUS) / 2} a16,16 0 0,1 32,0 h${(width - 2*BLOCK_CONNECTION_RADIUS - 2*BLOCK_CORNER_RADIUS) / 2} a8,8 0 0,1 8,8 v${height - 16} a8,8 0 0,1 -8,8 h-${width - 2*BLOCK_CORNER_RADIUS} a8,8 0 0,1 -8,-8 z`);


        const textInputWidth = block.getTextInputWidth();

        for (let i = 0; i < block.textInputs.length; i++) {
            const textInput = block.textInputs[i]!;
            textInput.svgRect.setAttribute('transform', `translate(${-(textInputWidth / 2)}, ${32 * (i + 1)})`);
            textInput.svgRect.setAttribute('width', `${textInputWidth}`);
        }
    }

    private renderConnections(block: Block) {
        const width = block.getWidth();
        const height = BlockRegistry.getBlockHeight(block.info.id);
        const halfWidth = width / 2;

        const linesSpace = width / (block.ports.length + 1);
        const y1 = height;
        
        for (const [i, port] of block.ports.entries()) {
            const x1 = -halfWidth + linesSpace * (i + 1);
            const x2 = port.x;
            const y2 = port.y - BLOCK_PORT_RADIUS;
            const k = 0.6;
            const dy = y2 - y1;
            const cy1 = y1 + dy * k;
            const cy2 = y2 - dy * k;

            port.svgPath.setAttribute('d', `M${x2 - BLOCK_PORT_RADIUS},${y2 + BLOCK_PORT_RADIUS} a18,18 0 0,1 36,0`);
            port.svgLinePath.setAttribute('d', `M${x1},${y1} C${x1},${cy1} ${x2},${cy2} ${x2},${y2 + 0.25}`);

            port.connectedBlock && this.renderConnections(port.connectedBlock);
        }
    }
}

const Renderer = new RendererImpl();

export default Renderer;
