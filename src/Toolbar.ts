import Interface from "./Interface.js";

class ToolbarImpl {
    private themeSwitch: HTMLElement;

    constructor() {
        this.themeSwitch = document.getElementById('theme-switch')!;

        this.updateThemeIcon();
        this.attachEvents();
    }

    private attachEvents() {
        this.themeSwitch.addEventListener('click', () => {
            Interface.switchTheme();
            this.updateThemeIcon();    
        });
    }

    private updateThemeIcon() {
        const icon = this.themeSwitch.querySelector('ion-icon')!;
        icon.setAttribute(
            'name',
            Interface.theme === 'light' ? 'sunny-outline' : 'moon-outline'
        );
    }
}

const Toolbar = new ToolbarImpl();

export default Toolbar;
