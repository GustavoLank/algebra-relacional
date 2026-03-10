declare class CoordsImpl {
    screenToWorkspace(x: number, y: number): [number, number];
    screenToViewportSvg(x: number, y: number): [number, number];
    screenToDragspace(x: number, y: number): [number, number];
    workspaceToScreen(x: number, y: number): [number, number];
    workspaceToDragspace(x: number, y: number): [number, number];
    dragspaceToScreen(x: number, y: number): [number, number];
    dragspaceToWorkspace(x: number, y: number): [number, number];
    fromWorkspaceLength(l: number): number;
    toWorkspaceLength(l: number): number;
}
declare const Coords: CoordsImpl;
export default Coords;
//# sourceMappingURL=Coords.d.ts.map