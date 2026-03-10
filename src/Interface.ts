import { MIN_WORKSPACE_WIDTH, TOOLBAR_HEIGHT } from "./constants.js";

interface VerticalResizerData  {
    side: 'left' | 'right';
    snapTo: number;
    defaultWidth: number;
    minWidth: number;
    getMaxWidth: () => number;
    onResize: (width: number) => void;
}

interface HorizontalResizerData  {
    side: 'top' | 'bottom';
    snapTo: number;
    defaultHeight: number;
    maxHeight: number;
    onResize: (height: number) => void;
}

const LEFT_PANEL_DEFAULT_WIDTH = 300;
const RIGHT_PANEL_DEFAULT_WIDTH = 450;
const BOTTOM_PANEL_DEFAULT_HEIGHT = 250;
const RESIZER_SNAP_THRESHOLD = 10;

class InterfaceImpl {
    readonly mainDiv: HTMLDivElement;
    readonly workspaceDiv: HTMLDivElement;
    readonly viewportSvg: SVGSVGElement;
    readonly cameraSvg: SVGGElement;
    readonly toolboxSvg: SVGSVGElement;
    readonly toolboxWrapper: HTMLDivElement;
    readonly dragspaceSvg: SVGGElement;
    readonly workspaceUI: HTMLDivElement;
    readonly resultsDiv: HTMLDivElement;
    readonly resultsVirtualTable: HTMLDivElement;
    readonly resultsInfoContainer: HTMLDivElement;
    readonly resultsInfo: HTMLDivElement;
    readonly zoomInfo: HTMLDivElement;
    readonly toolbar: HTMLDivElement;

    private leftPanelWidth: number;
    private rightPanelWidth: number;
    private bottomPanelHeight: number;

    private theme_!: 'light' | 'dark';

    constructor() {
        this.mainDiv = document.getElementById('main')! as HTMLDivElement;
        this.workspaceDiv = document.getElementById('workspace')! as HTMLDivElement;
        this.viewportSvg = document.getElementById('viewport')! as unknown as SVGSVGElement;
        this.cameraSvg = document.getElementById('camera')! as unknown as SVGGElement;
        this.toolboxSvg = document.getElementById('toolbox')! as unknown as SVGSVGElement;
        this.toolboxWrapper = document.getElementById('toolbox-wrapper')! as HTMLDivElement;
        this.dragspaceSvg = document.getElementById('dragspace')!.firstElementChild as unknown as SVGGElement;
        this.workspaceUI = document.getElementById('workspace-ui')! as HTMLDivElement;
        this.resultsDiv = document.getElementById('results')! as HTMLDivElement;
        this.resultsVirtualTable = document.getElementById('results-virtual-table')! as HTMLDivElement;
        this.resultsInfoContainer = document.getElementById('results-info-container')! as HTMLDivElement;
        this.resultsInfo = document.getElementById('results-info')! as HTMLDivElement;
        this.zoomInfo = document.getElementById('zoom-info')! as HTMLDivElement;
        this.toolbar = document.getElementById('toolbar')! as HTMLDivElement;

        this.leftPanelWidth = parseInt(localStorage.getItem('leftPanelWidth') ?? LEFT_PANEL_DEFAULT_WIDTH.toString(), 10);
        this.rightPanelWidth = parseInt(localStorage.getItem('rightPanelWidth') ?? RIGHT_PANEL_DEFAULT_WIDTH.toString(), 10);
        this.bottomPanelHeight = parseInt(localStorage.getItem('bottomPanelHeight') ?? BOTTOM_PANEL_DEFAULT_HEIGHT.toString(), 10);

        this.loadTheme();

        this.toolbar.style.height = `${TOOLBAR_HEIGHT}px`;

        this.setupResizers();

        this.update = this.update.bind(this);
        this.update();

        window.addEventListener('resize', this.update);
    }

    private loadTheme() {
        const savedTheme = localStorage.getItem('theme');

        if (savedTheme === 'dark' || savedTheme === 'light') {
            this.theme_ = savedTheme;
        }
        else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
            this.theme_ = 'dark';
        }
        else  {
            this.theme_ = 'light';
        }

        document.documentElement.dataset['theme'] = this.theme_;
    }

    get theme() {
        return this.theme_;
    }

    switchTheme() {
        if (this.theme_ === 'light') this.theme_ = 'dark'
        else this.theme_ = 'light';

        localStorage.setItem('theme', this.theme_);
        document.documentElement.dataset['theme'] = this.theme_;
    }

    private setupResizers() {
        this.createVerticalResizer('resizer-left', {
            side: 'left',
            snapTo: LEFT_PANEL_DEFAULT_WIDTH,
            defaultWidth: this.leftPanelWidth,
            minWidth: 128,
            getMaxWidth: () => window.innerWidth - MIN_WORKSPACE_WIDTH - this.rightPanelWidth,
            onResize: (newWidth) => {
                this.leftPanelWidth = newWidth;
                this.update();
            }
        });
    
        this.createVerticalResizer('resizer-right', {
            side: 'right',
            snapTo: RIGHT_PANEL_DEFAULT_WIDTH,
            defaultWidth: this.rightPanelWidth,
            minWidth: 128,
            getMaxWidth: () => window.innerWidth - MIN_WORKSPACE_WIDTH - this.leftPanelWidth,
            onResize: (newWidth) => {
                this.rightPanelWidth = newWidth;
                this.update();
            }
        });

        this.createHorizontalResizer('resizer-center', {
            side: 'bottom',
            snapTo: BOTTOM_PANEL_DEFAULT_HEIGHT,
            defaultHeight: this.bottomPanelHeight,
            maxHeight: 1000,
            onResize: (newHeight) => {
                this.bottomPanelHeight = newHeight;
                this.update();
            }
        });
    }

    private createVerticalResizer(id: string, data: VerticalResizerData) {
        const resizer = document.getElementById(id)!;
        const { side, snapTo, defaultWidth, minWidth, getMaxWidth, onResize } = data;

        let lastWidth = defaultWidth;
        let width = defaultWidth;
        
        updatePosition();

        resizer.addEventListener('pointerdown', (event) => {
            event.preventDefault();

            resizer.classList.add('dragging');

            const onMove = (event2: PointerEvent) => {
                const difference = event2.clientX - event.clientX;
                width = lastWidth + (side === 'left' ? difference : -difference);
                width = Math.max(minWidth, Math.min(getMaxWidth(), width));

                if (Math.abs(width - snapTo) <= RESIZER_SNAP_THRESHOLD)
                    width = snapTo;

                updatePosition();
                onResize(width);
            };
            const onStop = () => {
                document.removeEventListener('pointermove', onMove, false);
                document.removeEventListener('pointerup', onStop, false);
                lastWidth = width;
                resizer.classList.remove('dragging');
            };
            document.addEventListener('pointermove', onMove, false);
            document.addEventListener('pointerup', onStop, false);
        });

        function updatePosition() {
            resizer.style[side] = `${width}px`;
        }
    }

    private createHorizontalResizer(id: string, data: HorizontalResizerData) {
        const resizer = document.getElementById(id)!;
        const { side, snapTo, defaultHeight, maxHeight, onResize } = data;

        let lastHeight = defaultHeight;
        let height = defaultHeight;
        
        updatePosition();

        resizer.addEventListener('pointerdown', (event) => {
            event.preventDefault();

            resizer.classList.add('dragging');

            const onMove = (event2: PointerEvent) => {
                const difference = event2.clientY - event.clientY;
                height = lastHeight + (side === 'top' ? difference : -difference);
                height = Math.max(100, Math.min(maxHeight, height));

                if (Math.abs(height - snapTo) <= RESIZER_SNAP_THRESHOLD)
                    height = snapTo;

                updatePosition();
                onResize(height);
            };
            const onStop = () => {
                document.removeEventListener('pointermove', onMove, false);
                document.removeEventListener('pointerup', onStop, false);
                lastHeight = height;
                resizer.classList.remove('dragging');
            };
            document.addEventListener('pointermove', onMove, false);
            document.addEventListener('pointerup', onStop, false);
        });

        function updatePosition() {
            resizer.style[side] = `${height}px`;
        }
    }

    private update() {
        const mainWidth = this.getWorkspaceWidth();
        const mainHeight = window.innerHeight - TOOLBAR_HEIGHT;
        
        this.mainDiv.style.gridTemplateColumns = `auto ${this.rightPanelWidth}px`;
    
        this.viewportSvg.setAttribute('width', mainWidth.toString());
        this.viewportSvg.setAttribute('height', mainHeight.toString());
        this.viewportSvg.setAttribute('transform', `translate(${this.leftPanelWidth},0)`);

        this.toolboxWrapper.style.width = `${this.leftPanelWidth.toString()}px`;
        this.toolboxWrapper.style.height = `${mainHeight.toString()}px`;

        this.toolboxSvg.setAttribute('width', this.leftPanelWidth.toString());

        this.resultsInfoContainer.style.width = `${mainWidth}px`;
        this.resultsInfoContainer.style.left = `${this.leftPanelWidth}px`;
        this.resultsInfoContainer.style.height = `${this.bottomPanelHeight}px`;

        this.zoomInfo.style.left = `${this.leftPanelWidth}px`;
        this.zoomInfo.style.bottom = `${this.bottomPanelHeight}px`;

        localStorage.setItem('leftPanelWidth', this.leftPanelWidth.toString());
        localStorage.setItem('rightPanelWidth', this.rightPanelWidth.toString());
        localStorage.setItem('bottomPanelHeight', this.bottomPanelHeight.toString());
    }

    updateToolbox(toolboxHeight: number) {
        this.toolboxSvg.setAttribute('height', toolboxHeight.toString());
    }

    getLeftPanelWidth() { return this.leftPanelWidth; };
    getRightPanelWidth() { return this.rightPanelWidth; };
    getWorkspaceWidth() { return window.innerWidth - this.rightPanelWidth - this.leftPanelWidth; };
}

const Interface = new InterfaceImpl();

export default Interface;
