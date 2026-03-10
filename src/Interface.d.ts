declare class InterfaceImpl {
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
    private leftPanelWidth;
    private rightPanelWidth;
    private bottomPanelHeight;
    private theme_;
    constructor();
    private loadTheme;
    get theme(): "light" | "dark";
    switchTheme(): void;
    private setupResizers;
    private createVerticalResizer;
    private createHorizontalResizer;
    private update;
    updateToolbox(toolboxHeight: number): void;
    getLeftPanelWidth(): number;
    getRightPanelWidth(): number;
    getWorkspaceWidth(): number;
}
declare const Interface: InterfaceImpl;
export default Interface;
//# sourceMappingURL=Interface.d.ts.map