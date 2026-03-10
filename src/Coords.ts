import Interface from "./Interface.js";
import Workspace from "./Workspace.js";

class CoordsImpl {
    screenToWorkspace(x: number, y: number): [number, number] {
        const rect = Interface.viewportSvg.getBoundingClientRect();
        const viewport = Workspace.getViewport();
        
        return [
            (x - rect.left - viewport.offsetX) / viewport.scale,
            (y - viewport.offsetY) / viewport.scale
        ];
    }
    
    screenToViewportSvg(x: number, y: number): [number, number] {
        const rect = Interface.viewportSvg.getBoundingClientRect();

        return [
            x - rect.left,
            y
        ];
    }

    screenToDragspace(x: number, y: number): [number, number] {
        const viewport = Workspace.getViewport();

        return [
            x / viewport.scale,
            y / viewport.scale
        ];
    }

    workspaceToScreen(x: number, y: number): [number, number] {
        const rect = Interface.viewportSvg.getBoundingClientRect();
        const viewport = Workspace.getViewport();
        
        const svgX = x * viewport.scale + viewport.offsetX;
        const svgY = y * viewport.scale + viewport.offsetY;

        return [
            svgX + rect.left,
            svgY
        ];
    }

    workspaceToDragspace(x: number, y: number): [number, number] {
        const rect = Interface.viewportSvg.getBoundingClientRect();
        const viewport = Workspace.getViewport();

        const svgX = x * viewport.scale + viewport.offsetX;
        const svgY = y * viewport.scale + viewport.offsetY;
        
        return [
            (svgX + rect.left) / viewport.scale,
            svgY / viewport.scale
        ];
    }

    dragspaceToScreen(x: number, y: number): [number, number] {
        const viewport = Workspace.getViewport();

        return [
            x * viewport.scale,
            y * viewport.scale
        ];
    }

    dragspaceToWorkspace(x: number, y: number): [number, number] {
        const rect = Interface.viewportSvg.getBoundingClientRect();
        const viewport = Workspace.getViewport();

        const svgX = x * viewport.scale - rect.left;
        const svgY = y * viewport.scale

        return [
            (svgX - viewport.offsetX) / viewport.scale,
            (svgY - viewport.offsetY) / viewport.scale
        ];
    }

    fromWorkspaceLength(l: number): number {
        const viewport = Workspace.getViewport();
        return l * viewport.scale;
    }

    toWorkspaceLength(l: number): number {
        const viewport = Workspace.getViewport();
        return l / viewport.scale;
    }
}

const Coords = new CoordsImpl();

export default Coords;
