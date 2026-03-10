import EventBus from "./EventBus.js";
import Workspace from "./Workspace.js";
import Interface from "./Interface.js";
import { Block } from "./Block.js";
import { distance } from "./util.js";
import Coords from "./Coords.js";
import Toolbox from "./Toolbox.js";
import { TOOLBAR_HEIGHT } from "./constants.js";

const DRAG_THRESHOLD = 5; // px
const DOUBLE_CLICK_THRESHOLD = 500. // ms

interface InteractState {
    currentBlock: Block | null;
    lastUpEventTime: number;
    dragging: boolean;
    pointerStartX: number;
    pointerStartY: number;
}

class BlockControllerImpl {
    private state: InteractState = {
        currentBlock: null,
        lastUpEventTime: 0,
        dragging: false,
        pointerStartX: 0,
        pointerStartY: 0
    };

    constructor() {
        this.attachEvents();
    }
    
    private attachEvents() {
        Interface.workspaceDiv.addEventListener('pointerdown', (event) => {
            const el = (event.target as Element).closest('[data-block-id]');
            if (!el) {
                this.state.currentBlock && EventBus.emit('blockDeselected', this.state.currentBlock);
                return;
            }
            
            event.preventDefault();
            event.stopPropagation();

            const id = el.getAttribute('data-block-id') ?? '';
            let block = Workspace.getBlock(id);
            
            let textInput;
            if (block && (textInput = (event.target as HTMLElement).closest('.block-input'))) {
                EventBus.emit('blockTextInputStarted', {
                    block,
                    index: parseInt(textInput.getAttribute('data-block-input-index')!)
                });
                return;
            }

            if (!block) {
                block = Toolbox.newBlock(id, event.clientX, event.clientY + Interface.toolboxWrapper.scrollTop - TOOLBAR_HEIGHT);
            }
            
            block && this.onPointerDown(block, event.clientX, event.clientY);
        }, true);

        window.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                this.state.currentBlock && EventBus.emit('blockDeselected', this.state.currentBlock);
            }
        });
    }

    private onPointerDown(block: Block, clientX: number, clientY: number): void {
        if (this.state.currentBlock && this.state.currentBlock !== block) {
            EventBus.emit('blockDeselected', this.state.currentBlock);
        }
        
        if (this.state.currentBlock !== block) {
            this.state.lastUpEventTime = 0;
        }

        this.state.currentBlock = block;
        this.state.pointerStartX = clientX;
        this.state.pointerStartY = clientY;

        let offsetX;
        let offsetY;

        if (block.getSurface() === 'dragspace') {
            const [screenX, screenY] = Coords.dragspaceToScreen(block.worldX, block.worldY);
            offsetX = clientX - screenX;
            offsetY = clientY - screenY;
            this.state.dragging = true;
        }
        else {
            const [screenX, screenY] = Coords.workspaceToScreen(block.worldX, block.worldY);
            offsetX = clientX - screenX;
            offsetY = clientY - screenY;
            this.state.dragging = false;
        }

        const onMove = (event: PointerEvent) => {
            if (!this.state.dragging) {
                if (distance(this.state.pointerStartX, this.state!.pointerStartY, event.clientX, event.clientY) > DRAG_THRESHOLD) {
                    this.state.dragging = true;
                    this.onDragStart(block);
                }
                else {
                    return;
                }
            }

            if (event.clientX > window.innerWidth - Interface.getRightPanelWidth()) return;
            
            block.moveTo(...Coords.screenToDragspace(event.clientX - offsetX, event.clientY - offsetY));
        };
        const onStop = (event: PointerEvent) => {
            document.removeEventListener('pointermove', onMove, false);
            document.removeEventListener('pointerup', onStop, false);

            if (this.state.dragging) {
                this.onDragEnd(block, event.clientX, event.clientY, offsetX, offsetY);

                this.state.lastUpEventTime = 0;
            }
            else {
                const now = performance.now();
    
                if (now - this.state.lastUpEventTime <= DOUBLE_CLICK_THRESHOLD) {
                    EventBus.emit('blockDoubleClicked', block);
                }
    
                this.state.lastUpEventTime = now;
            }
        };
        document.addEventListener('pointermove', onMove, false);
        document.addEventListener('pointerup', onStop, false);

        EventBus.emit('blockSelected', block);
        
    }

    private onDragStart(block: Block) {
        block.setSurface('dragspace');
        block.disconnectParent();
    }

    private onDragEnd(block: Block, clientX: number, clientY: number, offsetX: number, offsetY: number) {
        if (clientX < Interface.getLeftPanelWidth()) {
            block.remove();
            return;
        }

        const closestPort = Workspace.getClosestAvailableConnection(block);
        if (!closestPort) {
            block.setSurface('workspace');
            block.moveTo(...Coords.screenToWorkspace(clientX - offsetX, clientY - offsetY));
            return;
        }

        EventBus.emit('blockDeselected', block);
        block.setParentPort(closestPort);
        block.setSurface('workspace');
    }


    isDragging(block: Block) {
        return this.state.currentBlock === block && this.state.dragging;
    }
}

const BlockController = new BlockControllerImpl();

export default BlockController;
