/**
 * Individual tab element that holds tab content and label
 */
export declare class CKTab extends HTMLElement {
    constructor();
    connectedCallback(): void;
    /**
     * Gets the label text for this tab
     */
    get label(): string;
    /**
     * Sets the label text for this tab
     */
    set label(value: string);
    /**
     * Gets whether this tab is currently active
     */
    get active(): boolean;
    /**
     * Sets whether this tab is currently active
     */
    set active(value: boolean);
}
/**
 * Container element that manages tab state and presentation
 */
export declare class CKTabs extends HTMLElement {
    private shadow;
    private currentActiveIndex;
    private styleSheet?;
    private resizeObserver?;
    private listenersAttached;
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    /**
     * Gets the tab activation mode ('automatic' or 'manual')
     */
    get activation(): 'automatic' | 'manual';
    /**
     * Sets the tab activation mode ('automatic' or 'manual')
     */
    set activation(value: 'automatic' | 'manual');
    /**
     * Creates and applies styles using Constructable Stylesheet Pattern with fallback
     */
    private createStyles;
    /**
     * Renders the tab component with all tabs and panels
     */
    private render;
    /**
     * Disconnects observers used for conditional panel focus management
     */
    private disconnectObservers;
    /**
     * Observes slot changes and panel resizes to keep panel tabindex accurate
     */
    private setupPanelObservers;
    /**
     * Checks whether a container has any keyboard-focusable descendants
     */
    private hasFocusableDescendants;
    /**
     * Updates roving tabindex across all tab heading buttons
     */
    private updateRovingTabindex;
    /**
     * Conditionally sets tabindex="0" on the active .panel-content when it overflows
     * or when the active ck-tab has no focusable descendants
     */
    private updatePanelTabindex;
    /**
     * Sets up event listeners for tab interaction
     */
    private setupEventListeners;
    /**
     * Sets the active tab by index
     */
    private setActiveTab;
    /**
     * Escapes HTML to prevent XSS
     */
    private escapeHtml;
    /**
     * Gets the currently active tab element
     */
    getActiveTab(): CKTab | undefined;
    /**
     * Gets the index of the currently active tab
     */
    getActiveIndex(): number;
    /**
     * Activates a tab by index
     */
    activateTab(index: number): void;
    /**
     * Adds a new tab programmatically
     */
    addTab(label: string, content: string, active?: boolean): CKTab;
    /**
     * Removes a tab by index
     */
    removeTab(index: number): boolean;
}
