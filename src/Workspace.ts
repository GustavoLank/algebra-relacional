import { BLOCK_CONNECTION_RADIUS_SQUARED } from "./constants.js";
import { squareDistance } from "./util.js";
import type { Block, BlockId } from "./Block.js";
import Coords from "./Coords.js";
import type { Events } from "./EventBus.js";
import EventBus from "./EventBus.js";
import Interface from "./Interface.js";
import type { Port } from "./Port.js";

interface Viewport {
    offsetX: number;
    offsetY: number;
    scale: number;
}

class WorkspaceImpl {
    private blocks = new Map<BlockId, Block>();
    private viewport: Viewport = {
        offsetX: 0,
        offsetY: 0,
        scale: 1
    };

    constructor() {
        this.onBlockAdded = this.onBlockAdded.bind(this);
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onWheel = this.onWheel.bind(this);

        this.setupEventListeners();
    }

    private setupEventListeners() {
        EventBus.on('blockAdded', this.onBlockAdded);

        Interface.viewportSvg.addEventListener('pointerdown', this.onPointerDown);
        Interface.viewportSvg.addEventListener('wheel', this.onWheel);
    }

    private onBlockAdded(block: Events['blockAdded']) {
        if (block.getSurface() !== 'toolbox') {
            this.blocks.set(block.id, block);
        }
    }

    private onPointerDown(event: PointerEvent) {
        event.preventDefault();
        event.stopPropagation();

        const startOffsetX = this.viewport.offsetX;
        const startOffsetY = this.viewport.offsetY;
        const startClientX = event.clientX;
        const startClientY = event.clientY;

        const onMove = (event: PointerEvent) => {
            this.viewport.offsetX = startOffsetX - (startClientX - event.clientX);
            this.viewport.offsetY = startOffsetY - (startClientY - event.clientY);
            this.setSvgAttributes();
        };
        const onStop = () => {
            document.removeEventListener('pointermove', onMove, false);
            document.removeEventListener('pointerup', onStop, false);
        };
        document.addEventListener('pointermove', onMove, false);
        document.addEventListener('pointerup', onStop, false);
    }

    private onWheel(event: WheelEvent) {
        event.preventDefault();

        const zoomFactor = 1.1;
        let newScale = event.deltaY < 0 ? this.viewport.scale * zoomFactor : this.viewport.scale / zoomFactor;
        
        if (Math.abs(newScale - 1) <= 0.01) newScale = 1;
        else if (Math.abs(newScale - 0.5) <= 0.01) newScale = 0.5;

        const [svgX, svgY] = Coords.screenToViewportSvg(event.clientX, event.clientY);

        const worldX = (svgX - this.viewport.offsetX) / this.viewport.scale;
        const worldY = (svgY - this.viewport.offsetY) / this.viewport.scale;

        this.viewport.offsetX = svgX - worldX * newScale;
        this.viewport.offsetY = svgY - worldY * newScale;

        this.viewport.scale = newScale;

        Interface.zoomInfo.textContent = `Zoom: ${Math.floor(newScale * 100)}%`;

        this.setSvgAttributes();
    }
    
    private setSvgAttributes() {
        Interface.cameraSvg.setAttribute(
            'transform',
            `translate(${this.viewport.offsetX}, ${this.viewport.offsetY}) scale(${this.viewport.scale})`
        );
        
        Interface.dragspaceSvg.setAttribute(
            'transform',
            `scale(${this.viewport.scale})`
        );
    }


    getViewport(): Viewport {
        return { ...this.viewport };
    }

    getBlock(id: BlockId) {
        return this.blocks.get(id);
    }

    getClosestAvailableConnection(block: Block) {
        let minDistance = Number.POSITIVE_INFINITY;
        let found: Port | undefined;

        let blockX: number;
        let blockY: number;
        if (block.getSurface() === 'dragspace') {
            [blockX, blockY] = Coords.dragspaceToWorkspace(block.worldX, block.worldY);
        }
        else {
            blockX = block.worldX;
            blockY = block.worldY;
        }

        for (const other of this.blocks.values()) {
            if (other.id === block.id || other.getSurface() !== 'workspace') continue;

            for (const port of other.ports) {
                const thisDistance = squareDistance(
                    blockX,
                    blockY,
                    port.worldX,
                    port.worldY
                );

                if (thisDistance < minDistance && thisDistance <= 4*BLOCK_CONNECTION_RADIUS_SQUARED) {
                    minDistance = thisDistance;
                    found = port;
                }
            }
        }

        return found;
    }
}

const Workspace = new WorkspaceImpl();

export default Workspace;
