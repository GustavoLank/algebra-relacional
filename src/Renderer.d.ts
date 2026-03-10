declare class RendererImpl {
    private readonly connectionIndicator;
    constructor();
    private setupEventListeners;
    private onBlockAdded;
    private onBlockRemoved;
    private onConnectionChanged;
    private onBlockSelected;
    private onBlockDeselected;
    private onBlockEvaluationError;
    private onBlockSurfaceChanged;
    private onBlockMoved;
    private onTextInputChanged;
    private setBlockPosition;
    private prepareToRender;
    private firstRenderBlock;
    private renderBlock;
    private renderConnections;
}
declare const Renderer: RendererImpl;
export default Renderer;
//# sourceMappingURL=Renderer.d.ts.map