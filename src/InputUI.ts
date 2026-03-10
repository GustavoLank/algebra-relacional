import type { Block } from "./Block.js";
import Coords from "./Coords.js";
import EventBus, { type Events } from "./EventBus.js";
import Interface from "./Interface.js";

class InputUIImpl {
    constructor() {
        this.onBlockTextInputStarted = this.onBlockTextInputStarted.bind(this);

        this.setupEventListeners();
    }

    private setupEventListeners() {
        EventBus.on('blockTextInputStarted', this.onBlockTextInputStarted);
    }

    private createTextInputElement(block: Block, index: number) {
        const inputData = block.textInputs[index]!;
        const textInputWidth = block.getTextInputWidth();

        const width = Coords.fromWorkspaceLength(textInputWidth);
        const height = Coords.fromWorkspaceLength(24);
        const fontSize = Coords.fromWorkspaceLength(16);
        const borderRadius = Coords.fromWorkspaceLength(4);
        const borderWidth = Coords.fromWorkspaceLength(2);

        const [x, y] = Coords.workspaceToScreen(
            block.worldX - textInputWidth / 2,
            block.worldY + 32 * (index + 1)
        );

        const input = document.createElement('input');
        input.classList.add('block-text-input');
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.style.width = `${width}px`;
        input.style.height = `${height}px`;
        input.style.left = `${x}px`;
        input.style.top = `${y}px`;
        input.style.fontSize = `${fontSize}px`;
        input.style.borderRadius = `${borderRadius}px`;
        input.style.backgroundColor = block.info.colors.input ?? '';
        input.style.color = '#ffffff';
        input.style.border = `${borderWidth}px solid #ffffff`;

        input.value = inputData.value;

        return input;
    }

    private onBlockTextInputStarted({ block, index }: Events['blockTextInputStarted']) {
        const input = this.createTextInputElement(block, index);

        Interface.workspaceUI.appendChild(input);

        const onClosingEvent = (event: Event) => {
            if (!(event.target as HTMLElement).closest('.block-text-input')) {
                finish();
            }
        };

        const onKeydown = (event: KeyboardEvent) => {
            if (event.key === 'Enter') {
                finish();
            }
        };

        const onInput = () => {
            block.setInputValue(index, input.value);

            const textInputWidth = block.getTextInputWidth();
            const width = Coords.fromWorkspaceLength(textInputWidth);

            const [x, ] = Coords.workspaceToScreen(
                block.worldX - textInputWidth / 2,
                block.worldY + 32
            );

            input.style.width = `${width}px`;
            input.style.left = `${x}px`;
        };

        document.addEventListener('pointerdown', onClosingEvent, true);
        document.addEventListener('wheel', onClosingEvent, true);
        document.addEventListener('keydown', onKeydown, true);

        input.addEventListener('input', onInput);
        input.select();
        input.focus();


        function finish() {
            input.remove();
            document.removeEventListener('pointerdown', onClosingEvent, true);
            document.removeEventListener('wheel', onClosingEvent, true);
            document.removeEventListener('keydown', onKeydown, true);
        }
    }
}

const InputUI = new InputUIImpl();

export default InputUI;
