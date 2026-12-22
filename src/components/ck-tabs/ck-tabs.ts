/**
 * Individual tab element that holds tab content and label
 */
export class CKTab extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    // Tab content is handled by the parent ck-tabs component
  }

  /**
   * Gets the label text for this tab
   */
  get label(): string {
    return this.getAttribute('label') || 'Tab';
  }

  /**
   * Sets the label text for this tab
   */
  set label(value: string) {
    this.setAttribute('label', value);
  }

  /**
   * Gets whether this tab is currently active
   */
  get active(): boolean {
    return this.hasAttribute('active');
  }

  /**
   * Sets whether this tab is currently active
   */
  set active(value: boolean) {
    if (value) {
      this.setAttribute('active', '');
    } else {
      this.removeAttribute('active');
    }
  }
}

/**
 * Container element that manages tab state and presentation
 */
export class CKTabs extends HTMLElement {
  private shadow: ShadowRoot;
  private currentActiveIndex: number = 0;
  private styleSheet?: CSSStyleSheet;
  private stylesApplied: boolean = false;
  private fallbackStyleElement: HTMLStyleElement | null = null;
  private headingsContainer: HTMLDivElement | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.setupEventListeners();
  }

  /**
   * Creates and applies styles using Constructable Stylesheet Pattern with fallback
   */
  private createStyles(): HTMLStyleElement | null {
    const cssText = `
      .tab-headings {
        display: flex;
        flex-direction: row;
        overflow-x: overlay;
        width: 100%;
        border-bottom: 1px solid var(--tab-border, #e0e0e0);
        background: var(--tab-bg, #ffffff);
      }
      :host {
        display: flex;
        flex-wrap: wrap;
        background: var(--tab-bg, #ffffff);
        border: 1px solid var(--tab-border, #e0e0e0);
        border-radius: 8px;
        align-items: stretch;
        width: 80%;
        margin: 0 auto;
        overflow: hidden;
        font-family: var(--tab-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
      }

      .tab-heading {
        width: 100%;
        padding: 20px 30px;
        background: var(--tab-bg, #ffffff);
        cursor: pointer;
        font-weight: bold;
        font-size: 18px;
        color: var(--tab-text, #333333);
        transition: background 0.1s, color 0.1s;
        border: none;
        text-align: left;
        font-family: inherit;
        border-bottom: 1px solid var(--tab-border, #e0e0e0);
      }

      .tab-heading:hover {
        background: var(--tab-hover-bg, #f5f5f5);
      }

      .tab-heading:active {
        background: var(--primary-color, #007bff);
        color: var(--text-light, #ffffff);
      }

      .tab-heading:focus {
        outline: 2px solid var(--focus-color, #007bff);
        outline-offset: -2px;
      }

      .tab-heading.active {
        background: var(--primary-hover, #0056b3);
        color: var(--text-light, #ffffff);
        border-bottom: 3px solid var(--primary-color, #007bff);
      }

      .panel {
        display: none;
        background: var(--tab-content-bg, #ffffff);
        width: 100%;
        height: 450px;
        overflow: hidden;
        box-sizing: border-box;
      }

      .panel.active {
        display: block;
      }

      .panel-content {
        width: 100%;
        height: 100%;
        padding: 20px 30px 30px;
        overflow-x: hidden;
        overflow-y: auto;
        color: var(--tab-content-text, #333333);
        box-sizing: border-box;
      }

      .panel-content h1 {
        margin: 0;
        font-family: var(--heading-font-family, serif);
        font-size: 36px;
        color: var(--tab-content-text, #333333);
      }

      .panel-content p,
      .panel-content ul {
        margin-top: 20px;
        margin-bottom: 0;
        padding: 0;
        font-size: 20px;
        line-height: 1.5;
        color: var(--tab-content-text, #333333);
      }

      .panel-content ul {
        padding-left: 20px;
      }

      .panel-content li {
        margin-bottom: 10px;
      }

      /* Custom scrollbar for panel content */
      .panel-content::-webkit-scrollbar {
        width: 8px;
      }

      .panel-content::-webkit-scrollbar-track {
        background: var(--scrollbar-track, #f1f1f1);
        border-radius: 4px;
      }

      .panel-content::-webkit-scrollbar-thumb {
        background: var(--scrollbar-thumb, #c1c1c1);
        border-radius: 4px;
      }

      .panel-content::-webkit-scrollbar-thumb:hover {
        background: var(--primary-hover, #0056b3);
      }

      /* Responsive design for desktop */
      @media (min-width: 600px) {
        .tab-heading {
          width: auto;
          border-bottom: none;
          border-radius: 8px 8px 0 0;
        }

        .tab-heading:hover {
          background: var(--tab-hover-bg, #f5f5f5);
        }

        .tab-heading.active {
          background: var(--primary-hover, #0056b3);
          color: var(--text-light, #ffffff);
          border-bottom: 3px solid var(--primary-color, #007bff);
        }

        .panel {
          order: 99;
          border-bottom-left-radius: 8px;
          border-bottom-right-radius: 8px;
        }
      }

      /* High contrast mode support */
      @media (prefers-contrast: high) {
        :host {
          border: 2px solid;
        }
        
        .tab-heading {
          border: 1px solid;
        }
      }

      /* Reduced motion support */
      @media (prefers-reduced-motion: reduce) {
        .tab-heading {
          transition: none;
        }
      }
    `;

    // Try to use Constructable Stylesheet Pattern for modern browsers
    if ('replaceSync' in CSSStyleSheet.prototype) {
      try {
        if (!this.styleSheet) {
          this.styleSheet = new CSSStyleSheet();
        }
        this.styleSheet.replaceSync(cssText);
        this.shadow.adoptedStyleSheets = [this.styleSheet];
        return null;
      } catch (error) {
        console.warn('Constructable Stylesheets not supported, falling back to style element');
      }
    }

    // Fallback for Safari and older browsers
    const style = document.createElement('style');
    style.textContent = cssText;
    return style;
  }

  /**
   * Creates a tab heading button element directly without HTML string parsing
   */
  private createTabHeadingElement(tab: CKTab, index: number, isActive: boolean): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = isActive ? 'tab-heading active' : 'tab-heading';
    button.setAttribute('data-index', String(index));
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(isActive));
    button.setAttribute('aria-controls', `panel-${index}`);
    button.id = `tab-${index}`;
    button.type = 'button';
    button.textContent = tab.label;
    return button;
  }

  /**
   * Creates a tab panel element directly without HTML string parsing
   */
  private createPanelElement(index: number, isActive: boolean): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = isActive ? 'panel active' : 'panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${index}`);
    panel.id = `panel-${index}`;
    if (!isActive) {
      panel.setAttribute('aria-hidden', 'true');
    }

    const panelContent = document.createElement('div');
    panelContent.className = 'panel-content';

    const slot = document.createElement('slot');
    slot.setAttribute('name', `tab-${index}`);

    panelContent.appendChild(slot);
    panel.appendChild(panelContent);
    return panel;
  }

  /**
   * Renders the tab component with all tabs and panels
   */
  private render(): void {
    const tabs = Array.from(this.querySelectorAll('ck-tab')) as CKTab[];
    let activeIndex = tabs.findIndex((tab) => tab.active);
    if (activeIndex === -1) activeIndex = 0;
    this.currentActiveIndex = activeIndex;

    // Update the active state on all tab elements
    tabs.forEach((tab, index) => {
      tab.active = index === activeIndex;
    });

    if (!this.stylesApplied) {
      this.fallbackStyleElement = this.createStyles();
      this.stylesApplied = true;
    }

    const fragment = document.createDocumentFragment();

    if (this.fallbackStyleElement) {
      fragment.appendChild(this.fallbackStyleElement);
    }

    const headingsContainer = document.createElement('div');
    headingsContainer.className = 'tab-headings';
    this.headingsContainer = headingsContainer;
    fragment.appendChild(headingsContainer);

    tabs.forEach((tab, index) => {
      const isActive = index === activeIndex;
      headingsContainer.appendChild(this.createTabHeadingElement(tab, index, isActive));
      fragment.appendChild(this.createPanelElement(index, isActive));
      tab.setAttribute('slot', `tab-${index}`);
    });

    this.shadow.textContent = '';
    this.shadow.appendChild(fragment);
  }

  /**
   * Sets up event listeners for tab interaction
   */
  private setupEventListeners(): void {
    this.shadow.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('tab-heading')) {
        const index = parseInt(target.dataset.index || '0');
        this.setActiveTab(index);
      }
    });

    // Keyboard navigation support
    this.shadow.addEventListener('keydown', (e) => {
      const keyEvent = e as KeyboardEvent;
      const target = keyEvent.target as HTMLElement;
      if (target.classList.contains('tab-heading')) {
        const index = parseInt(target.dataset.index || '0');
        const tabs = this.shadow.querySelectorAll('.tab-heading');

        switch (keyEvent.key) {
          case 'ArrowLeft':
          case 'ArrowUp': {
            keyEvent.preventDefault();
            const prevIndex = index > 0 ? index - 1 : tabs.length - 1;
            (tabs[prevIndex] as HTMLElement).focus();
            this.setActiveTab(prevIndex);
            break;
          }
          case 'ArrowRight':
          case 'ArrowDown': {
            keyEvent.preventDefault();
            const nextIndex = index < tabs.length - 1 ? index + 1 : 0;
            (tabs[nextIndex] as HTMLElement).focus();
            this.setActiveTab(nextIndex);
            break;
          }
          case 'Home': {
            keyEvent.preventDefault();
            (tabs[0] as HTMLElement).focus();
            this.setActiveTab(0);
            break;
          }
          case 'End': {
            keyEvent.preventDefault();
            (tabs[tabs.length - 1] as HTMLElement).focus();
            this.setActiveTab(tabs.length - 1);
            break;
          }
        }
      }
    });
  }

  /**
   * Sets the active tab by index
   */
  private setActiveTab(index: number): void {
    const tabs = this.querySelectorAll('ck-tab') as NodeListOf<CKTab>;
    const headings = this.shadow.querySelectorAll('.tab-heading');
    const panels = this.shadow.querySelectorAll('.panel');

    const previousActiveIndex = this.currentActiveIndex;

    // Remove active state from all elements
    headings.forEach((h) => {
      h.classList.remove('active');
      h.setAttribute('aria-selected', 'false');
    });
    panels.forEach((p) => {
      p.classList.remove('active');
      p.setAttribute('aria-hidden', 'true');
    });
    tabs.forEach((t) => t.removeAttribute('active'));

    // Set active state for selected elements
    if (headings[index]) {
      headings[index].classList.add('active');
      headings[index].setAttribute('aria-selected', 'true');
    }
    if (panels[index]) {
      panels[index].classList.add('active');
      panels[index].removeAttribute('aria-hidden');
    }
    if (tabs[index]) {
      tabs[index].setAttribute('active', '');
    }

    this.currentActiveIndex = index;

    // Dispatch custom events
    this.dispatchEvent(
      new CustomEvent('tab-change', {
        detail: {
          activeIndex: index,
          activeTab: tabs[index],
          previousActiveIndex,
          previousActiveTab: tabs[previousActiveIndex],
        },
        bubbles: true,
      })
    );

    this.dispatchEvent(
      new CustomEvent('tab-selected', {
        detail: {
          selectedIndex: index,
          selectedTab: tabs[index],
          tabLabel: tabs[index] ? tabs[index].label : '',
          tabElement: this,
          timestamp: Date.now(),
        },
        bubbles: true,
      })
    );
  }

  // Public API methods

  /**
   * Gets the currently active tab element
   */
  getActiveTab(): CKTab | undefined {
    const tabs = this.querySelectorAll('ck-tab') as NodeListOf<CKTab>;
    return tabs[this.currentActiveIndex];
  }

  /**
   * Gets the index of the currently active tab
   */
  getActiveIndex(): number {
    return this.currentActiveIndex;
  }

  /**
   * Activates a tab by index
   */
  activateTab(index: number): void {
    const tabs = this.querySelectorAll('ck-tab');
    if (index >= 0 && index < tabs.length) {
      this.setActiveTab(index);
    }
  }

  /**
   * Adds a new tab programmatically
   */
  addTab(label: string, content: string, active: boolean = false): CKTab {
    const tab = document.createElement('ck-tab') as CKTab;
    tab.label = label;
    tab.innerHTML = content;

    const headingsContainer =
      this.headingsContainer && this.headingsContainer.parentNode === this.shadow
        ? this.headingsContainer
        : (this.shadow.querySelector('.tab-headings') as HTMLDivElement | null);
    if (!headingsContainer) {
      if (active) {
        const existingTabs = Array.from(this.querySelectorAll('ck-tab')) as CKTab[];
        existingTabs.forEach((existingTab) => {
          existingTab.active = false;
        });
        tab.active = true;
      }

      this.appendChild(tab);
      this.render();
      return tab;
    }

    const newIndex = headingsContainer.children.length;
    const isActive = active || newIndex === 0;

    if (active && newIndex > 0) {
      const prevIndex = this.currentActiveIndex;
      const prevHeading = headingsContainer.children[prevIndex];
      if (prevHeading) {
        prevHeading.classList.remove('active');
        prevHeading.setAttribute('aria-selected', 'false');
      }

      const prevPanel = this.shadow.getElementById(`panel-${prevIndex}`);
      if (prevPanel) {
        prevPanel.classList.remove('active');
        prevPanel.setAttribute('aria-hidden', 'true');
      }

      const prevChild = this.children[prevIndex];
      if (prevChild && prevChild.tagName === 'CK-TAB') {
        (prevChild as CKTab).active = false;
      } else {
        const existingTabs = this.querySelectorAll('ck-tab') as NodeListOf<CKTab>;
        if (existingTabs[prevIndex]) {
          existingTabs[prevIndex].active = false;
        }
      }
    }

    if (isActive) {
      tab.active = true;
      this.currentActiveIndex = newIndex;
    }

    tab.setAttribute('slot', `tab-${newIndex}`);
    headingsContainer.appendChild(this.createTabHeadingElement(tab, newIndex, isActive));
    this.shadow.appendChild(this.createPanelElement(newIndex, isActive));
    this.appendChild(tab);
    return tab;
  }

  /**
   * Removes a tab by index
   */
  removeTab(index: number): boolean {
    const tabs = Array.from(this.querySelectorAll('ck-tab')) as CKTab[];
    if (index < 0 || index >= tabs.length) {
      return false;
    }

    tabs[index].remove();
    tabs.splice(index, 1);

    const headingsContainer =
      this.headingsContainer && this.headingsContainer.parentNode === this.shadow
        ? this.headingsContainer
        : (this.shadow.querySelector('.tab-headings') as HTMLDivElement | null);
    if (!headingsContainer) {
      if (index === this.currentActiveIndex && tabs.length > 0) {
        this.currentActiveIndex = Math.min(index, tabs.length - 1);
      }
      this.render();
      return true;
    }

    const headings = Array.from(headingsContainer.querySelectorAll('.tab-heading'));
    const panels = Array.from(this.shadow.querySelectorAll('.panel'));

    if (headings[index]) {
      headings[index].remove();
      headings.splice(index, 1);
    }

    if (panels[index]) {
      panels[index].remove();
      panels.splice(index, 1);
    }

    for (let i = index; i < tabs.length; i++) {
      tabs[i].setAttribute('slot', `tab-${i}`);

      const heading = headings[i];
      if (heading) {
        heading.setAttribute('data-index', String(i));
        heading.id = `tab-${i}`;
        heading.setAttribute('aria-controls', `panel-${i}`);
      }

      const panel = panels[i];
      if (panel) {
        panel.id = `panel-${i}`;
        panel.setAttribute('aria-labelledby', `tab-${i}`);
        const slot = panel.querySelector('slot');
        if (slot) {
          slot.setAttribute('name', `tab-${i}`);
        }
      }
    }

    if (tabs.length === 0) {
      this.currentActiveIndex = 0;
    } else if (index === this.currentActiveIndex) {
      this.currentActiveIndex = 0;
      tabs[0].active = true;
      if (headings[0]) {
        headings[0].classList.add('active');
        headings[0].setAttribute('aria-selected', 'true');
      }
      if (panels[0]) {
        panels[0].classList.add('active');
        panels[0].removeAttribute('aria-hidden');
      }
    } else if (index < this.currentActiveIndex) {
      this.currentActiveIndex -= 1;
    }

    return true;
  }
}

// Register the custom elements
if (!customElements.get('ck-tab')) {
  customElements.define('ck-tab', CKTab);
}

if (!customElements.get('ck-tabs')) {
  customElements.define('ck-tabs', CKTabs);
}
