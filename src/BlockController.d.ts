import { Block } from "./Block.js";
declare class BlockControllerImpl {
    private state;
    constructor();
    private attachEvents;
    private onPointerDown;
    private onDragStart;
    private onDragEnd;
    isDragging(block: Block): boolean;
}
declare const BlockController: BlockControllerImpl;
export default BlockController;
//# sourceMappingURL=BlockController.d.ts.map