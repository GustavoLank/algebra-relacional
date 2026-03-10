import { Block, type BlockId } from "./Block.js";
import BlockRegistry from "./BlockRegistry.js";
import Coords from "./Coords.js";
import EventBus, { type Events } from "./EventBus.js";
import Interface from "./Interface.js";

class ToolboxImpl {
    private blocks = new Map<BlockId, Block>();
    private animationFrameId: number | null = null;

    constructor() {
        this.onBlockTypeRegistered = this.onBlockTypeRegistered.bind(this);
        this.setBlocksPositions = this.setBlocksPositions.bind(this);

        this.setupEventListeners();
    }

    private setupEventListeners() {
        EventBus.on('blockTypeRegistered', this.onBlockTypeRegistered);
    }

    private onBlockTypeRegistered(info: Events['blockTypeRegistered']) {
        const block = new Block(info.id, 'toolbox');
        
        this.blocks.set(block.id, block);

        if (!this.animationFrameId) {
            this.animationFrameId = requestAnimationFrame(this.setBlocksPositions);
        }
    }

    private setBlocksPositions() {
        this.animationFrameId = null;

        let nextY = 64;

        for (const block of this.blocks.values()) {
            const type = block.info.id;

            block.recalculate();

            block.moveTo(
                32 + block.totalWidth / 2,
                nextY
            );

            const height = BlockRegistry.getTotalBlockHeight(type);
            nextY += height + 48;
        }

        Interface.updateToolbox(nextY);
    }

    // `id` refers to the original block in the toolbox which must be cloned
    newBlock(id: BlockId, clientX: number, clientY: number) {
        const originalBlock = this.blocks.get(id);
        if (!originalBlock) return;

        const newBlock = new Block(originalBlock.info.id, 'dragspace');
        const [x, y] = Coords.screenToDragspace(clientX, clientY);
        newBlock.moveTo(
            x - (clientX - originalBlock.worldX),
            y - (clientY - originalBlock.worldY + Coords.toWorkspaceLength(Interface.toolboxWrapper.scrollTop))
        );

        return newBlock;
    }
}

const Toolbox = new ToolboxImpl();

export default Toolbox;
