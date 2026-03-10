import { Block, type BlockId } from "./Block.js";
declare class ToolboxImpl {
    private blocks;
    private animationFrameId;
    constructor();
    private setupEventListeners;
    private onBlockTypeRegistered;
    private setBlocksPositions;
    newBlock(id: BlockId, clientX: number, clientY: number): Block | undefined;
}
declare const Toolbox: ToolboxImpl;
export default Toolbox;
//# sourceMappingURL=Toolbox.d.ts.map