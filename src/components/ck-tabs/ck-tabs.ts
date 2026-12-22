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

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
  'details > summary:first-of-type',
].join(', ');

/**
 * Container element that manages tab state and presentation
 */
export class CKTabs extends HTMLElement {
  private shadow: ShadowRoot;
  private currentActiveIndex: number = 0;
  private styleSheet?: CSSStyleSheet;
  private resizeObserver?: ResizeObserver;
  private listenersAttached: boolean = false;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.setupEventListeners();
  }

  disconnectedCallback() {
    this.disconnectObservers();
  }

  /**
   * Gets the tab activation mode ('automatic' or 'manual')
   */
  get activation(): 'automatic' | 'manual' {
    return this.getAttribute('activation') === 'manual' ? 'manual' : 'automatic';
  }

  /**
   * Sets the tab activation mode ('automatic' or 'manual')
   */
  set activation(value: 'automatic' | 'manual') {
    if (value === 'manual') {
      this.setAttribute('activation', 'manual');
    } else {
      this.setAttribute('activation', 'automatic');
    }
  }

  /**
   * Creates and applies styles using Constructable Stylesheet Pattern with fallback
   */
  private createStyles(): string {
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

      .panel-content:focus {
        outline: 2px solid var(--focus-color, #007bff);
        outline-offset: -2px;
      }

      .panel-content:focus:not(:focus-visible) {
        outline: none;
      }

      .panel-content:focus-visible {
        outline: 2px solid var(--focus-color, #007bff);
        outline-offset: -2px;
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
        return '';
      } catch (error) {
        console.warn('Constructable Stylesheets not supported, falling back to style element');
      }
    }

    // Fallback for Safari and older browsers
    return `<style>${cssText}</style>`;
  }

  /**
   * Renders the tab component with all tabs and panels
   */
  private render(): void {
    this.disconnectObservers();

    const tabs = Array.from(this.querySelectorAll('ck-tab')) as CKTab[];
    let activeIndex = tabs.findIndex((tab) => tab.active);
    if (activeIndex === -1) activeIndex = 0;
    this.currentActiveIndex = activeIndex;

    // Update the active state on all tab elements
    tabs.forEach((tab, index) => {
      tab.active = index === activeIndex;
    });

    const styleElement = this.createStyles();

    const headingsHtml = tabs
      .map(
        (tab, index) => `
      <button 
        class="tab-heading ${index === activeIndex ? 'active' : ''}" 
        data-index="${index}"
        role="tab"
        aria-selected="${index === activeIndex}"
        aria-controls="panel-${index}"
        id="tab-${index}"
        tabindex="${index === activeIndex ? '0' : '-1'}"
        type="button"
      >
        ${this.escapeHtml(tab.label)}
      </button>
      `
      )
      .join('');

    const panelsHtml = tabs
      .map(
        (tab, index) => `
      <div 
        class="panel ${index === activeIndex ? 'active' : ''}"
        role="tabpanel"
        aria-labelledby="tab-${index}"
        id="panel-${index}"
        ${index !== activeIndex ? 'aria-hidden="true"' : ''}
      >
        <div class="panel-content">
        <slot name="tab-${index}"></slot>
        </div>
      </div>
      `
      )
      .join('');

    this.shadow.innerHTML = `
      ${styleElement}
      <div class="tab-headings">${headingsHtml}</div>
      ${panelsHtml}
    `;

    // Assign slot names to tabs
    tabs.forEach((tab, index) => {
      tab.setAttribute('slot', `tab-${index}`);
    });

    this.setupPanelObservers();
    this.updatePanelTabindex();
  }

  /**
   * Disconnects observers used for conditional panel focus management
   */
  private disconnectObservers(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
  }

  /**
   * Observes slot changes and panel resizes to keep panel tabindex accurate
   */
  private setupPanelObservers(): void {
    const slots = this.shadow.querySelectorAll('slot');
    slots.forEach((slot) => {
      slot.addEventListener('slotchange', () => {
        this.updatePanelTabindex();
      });
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.updatePanelTabindex();
      });

      const panelContents = this.shadow.querySelectorAll('.panel-content');
      panelContents.forEach((panelContent) => {
        this.resizeObserver?.observe(panelContent);
      });
    }
  }

  /**
   * Checks whether a container has any keyboard-focusable descendants
   */
  private hasFocusableDescendants(container: Element | undefined): boolean {
    if (!container) {
      return false;
    }

    const candidates = container.querySelectorAll(FOCUSABLE_SELECTOR);
    for (const element of Array.from(candidates)) {
      if (element.closest('[hidden], [inert]')) {
        continue;
      }
      const tabIndexAttr = element.getAttribute('tabindex');
      if (tabIndexAttr !== null && parseInt(tabIndexAttr, 10) < 0) {
        continue;
      }
      return true;
    }
    return false;
  }

  /**
   * Updates roving tabindex across all tab heading buttons
   */
  private updateRovingTabindex(focusedIndex: number): void {
    const headings = this.shadow.querySelectorAll('.tab-heading');
    headings.forEach((heading, index) => {
      heading.setAttribute('tabindex', index === focusedIndex ? '0' : '-1');
    });
  }

  /**
   * Conditionally sets tabindex="0" on the active .panel-content when it overflows
   * or when the active ck-tab has no focusable descendants
   */
  private updatePanelTabindex(): void {
    const tabs = this.querySelectorAll('ck-tab') as NodeListOf<CKTab>;
    const panels = this.shadow.querySelectorAll('.panel');

    panels.forEach((panel, index) => {
      const panelContent = panel.querySelector('.panel-content') as HTMLElement | null;
      if (!panelContent) {
        return;
      }

      if (index !== this.currentActiveIndex) {
        panelContent.removeAttribute('tabindex');
        return;
      }

      const isOverflowing = panelContent.scrollHeight > panelContent.clientHeight;
      const hasFocusable = this.hasFocusableDescendants(tabs[index]);

      if (isOverflowing || !hasFocusable) {
        panelContent.setAttribute('tabindex', '0');
      } else {
        panelContent.removeAttribute('tabindex');
      }
    });
  }

  /**
   * Sets up event listeners for tab interaction
   */
  private setupEventListeners(): void {
    if (this.listenersAttached) {
      return;
    }
    this.listenersAttached = true;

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
        if (tabs.length === 0) {
          return;
        }
        const isManual = this.activation === 'manual';

        let targetIndex: number | null = null;
        switch (keyEvent.key) {
          case 'ArrowLeft':
          case 'ArrowUp': {
            keyEvent.preventDefault();
            targetIndex = index > 0 ? index - 1 : tabs.length - 1;
            break;
          }
          case 'ArrowRight':
          case 'ArrowDown': {
            keyEvent.preventDefault();
            targetIndex = index < tabs.length - 1 ? index + 1 : 0;
            break;
          }
          case 'Home': {
            keyEvent.preventDefault();
            targetIndex = 0;
            break;
          }
          case 'End': {
            keyEvent.preventDefault();
            targetIndex = tabs.length - 1;
            break;
          }
          case 'Enter':
          case ' ': {
            if (isManual) {
              keyEvent.preventDefault();
              this.setActiveTab(index);
            }
            break;
          }
        }

        if (targetIndex !== null) {
          this.updateRovingTabindex(targetIndex);
          (tabs[targetIndex] as HTMLElement).focus();
          if (!isManual) {
            this.setActiveTab(targetIndex);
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
    this.updateRovingTabindex(index);
    this.updatePanelTabindex();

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

  /**
   * Escapes HTML to prevent XSS
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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

    if (active) {
      // Deactivate all existing tabs first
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

  /**
   * Removes a tab by index
   */
  removeTab(index: number): boolean {
    const tabs = this.querySelectorAll('ck-tab');
    if (index >= 0 && index < tabs.length) {
      tabs[index].remove();
      // If we removed the active tab, activate the first available tab
      if (index === this.currentActiveIndex && tabs.length > 1) {
        this.currentActiveIndex = Math.min(index, tabs.length - 2);
      }
      this.render();
      return true;
    }
    return false;
  }
}

// Register the custom elements
if (!customElements.get('ck-tab')) {
  customElements.define('ck-tab', CKTab);
}

if (!customElements.get('ck-tabs')) {
  customElements.define('ck-tabs', CKTabs);
}
