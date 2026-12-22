import { applyStyles, tabsStyles, tabStyles } from './ck-tabs.styles.js';

/**
 * Event detail for `tab-change` and `before-tab-change`
 */
export interface TabChangeEventDetail {
  /** Index of the newly active tab */
  activeIndex: number;
  /** The newly active tab element */
  activeTab: CKTab;
  /** Index the previously active tab had before the change */
  previousActiveIndex: number;
  /** The previously active tab element, which may have been removed */
  previousActiveTab: CKTab;
}

/**
 * Event detail for `tab-selected`
 *
 * @deprecated Listen for `tab-change` instead.
 */
export interface TabSelectedEventDetail {
  /** Index of the selected tab */
  selectedIndex: number;
  /** The selected tab element */
  selectedTab: CKTab;
  /** Label text of the selected tab */
  tabLabel: string;
  /** The tabs container element */
  tabElement: CKTabs;
  /** Timestamp when the tab was selected */
  timestamp: number;
}

/** Fired after the active tab changes */
export type TabChangeEvent = CustomEvent<TabChangeEventDetail>;

/** Fired before a click or key press changes the active tab; cancelable */
export type BeforeTabChangeEvent = CustomEvent<TabChangeEventDetail>;

/**
 * Fired after the active tab changes
 *
 * @deprecated Listen for `tab-change` instead.
 */
export type TabSelectedEvent = CustomEvent<TabSelectedEventDetail>;

declare global {
  interface HTMLElementTagNameMap {
    'ck-tab': CKTab;
    'ck-tabs': CKTabs;
  }

  interface HTMLElementEventMap {
    'before-tab-change': BeforeTabChangeEvent;
    'tab-change': TabChangeEvent;
    'tab-selected': TabSelectedEvent;
  }
}

/** Attributes of ck-tab that affect how ck-tabs renders it */
const OBSERVED_TAB_ATTRIBUTES = ['label', 'name', 'active', 'disabled'];

/** Width of the neighbouring tab kept visible when scrolling a tab into view */
const NEIGHBOUR_PEEK = 40;

/** The shadow DOM elements that represent one ck-tab */
interface TabView {
  heading: HTMLButtonElement;
  labelSlot: HTMLSlotElement;
  panel: HTMLDivElement;
  contentSlot: HTMLSlotElement;
}

/**
 * Individual tab element that holds tab content and label
 */
export class CKTab extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.append(document.createElement('slot'));
    applyStyles(shadow, tabStyles);
  }

  /**
   * The label text for this tab
   */
  get label(): string {
    return this.getAttribute('label') || 'Tab';
  }

  set label(value: string) {
    this.setAttribute('label', value);
  }

  /**
   * Identifies this tab's rich label: an element with `slot="label-<name>"`
   */
  get name(): string {
    return this.getAttribute('name') || '';
  }

  set name(value: string) {
    this.setAttribute('name', value);
  }

  /**
   * Whether this tab is currently active
   */
  get active(): boolean {
    return this.hasAttribute('active');
  }

  set active(value: boolean) {
    this.toggleAttribute('active', value);
  }

  /**
   * Whether this tab is disabled and cannot be activated
   */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }
}

/**
 * Container element that manages tab state and presentation
 *
 * The child ck-tab elements are the source of truth: adding, removing,
 * reordering or changing them updates the component.
 */
export class CKTabs extends HTMLElement {
  static readonly observedAttributes = ['aria-label', 'aria-labelledby'];

  private readonly shadow: ShadowRoot;
  private readonly tabList: HTMLDivElement;
  private readonly panels: HTMLDivElement;
  private readonly emptySlot: HTMLSlotElement;
  private readonly views = new Map<CKTab, TabView>();
  private readonly observer = new MutationObserver((records) => this.sync(records));
  private tabs: CKTab[] = [];
  private activeTab?: CKTab;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });

    this.tabList = document.createElement('div');
    this.tabList.className = 'tab-headings';
    this.tabList.setAttribute('role', 'tablist');
    this.tabList.setAttribute('part', 'tablist');

    this.panels = document.createElement('div');
    this.panels.className = 'panels';

    this.emptySlot = document.createElement('slot');
    this.emptySlot.name = 'empty';

    this.shadow.append(this.tabList, this.panels, this.emptySlot);
    applyStyles(this.shadow, tabsStyles);

    this.tabList.addEventListener('click', (event) => this.handleClick(event));
    this.tabList.addEventListener('keydown', (event) => this.handleKeydown(event));
  }

  connectedCallback() {
    // Children from innerHTML or a cloned template are upgraded after their parent
    customElements.upgrade(this);
    this.updateAccessibleName();
    this.sync(this.observer.takeRecords());
    this.scrollActiveHeadingIntoView();
  }

  disconnectedCallback() {
    this.observer.disconnect();
  }

  attributeChangedCallback() {
    // While disconnected, references cannot be resolved; connecting does it
    if (this.isConnected) this.updateAccessibleName();
  }

  // Public API methods

  /**
   * Gets the currently active tab element
   */
  getActiveTab(): CKTab | undefined {
    this.flush();
    return this.activeTab;
  }

  /**
   * Gets the index of the currently active tab, or -1 if there is none
   */
  getActiveIndex(): number {
    this.flush();
    return this.indexOf(this.activeTab);
  }

  /**
   * Activates a tab by index. Ignored if the index is invalid or the tab is disabled.
   */
  activateTab(index: number): void {
    this.flush();
    const tab = this.tabs[index];
    if (tab && !tab.disabled) this.select(tab);
  }

  /**
   * Adds a new tab programmatically
   *
   * @param content A node, or a string that is parsed as HTML. Strings are not
   * sanitized, so pass a node when the content includes untrusted data.
   */
  addTab(label: string, content: string | Node, active: boolean = false): CKTab {
    const tab = document.createElement('ck-tab');
    tab.label = label;
    tab.active = active;
    if (typeof content === 'string') {
      tab.innerHTML = content;
    } else {
      tab.append(content);
    }

    this.append(tab);
    this.flush();
    return tab;
  }

  /**
   * Removes a tab by index. Removing the active tab activates its neighbour.
   */
  removeTab(index: number): boolean {
    this.flush();
    const tab = this.tabs[index];
    if (!tab) return false;

    tab.remove();
    this.flush();
    return true;
  }

  // Keeping up with the light DOM

  /**
   * Applies DOM changes that the observer has not delivered yet. Nothing is
   * observed while disconnected, so the children are always re-read then.
   */
  private flush(): void {
    const records = this.observer.takeRecords();
    if (records.length > 0 || !this.isConnected) this.sync(records);
  }

  /**
   * Brings the shadow DOM and the active tab in line with the child ck-tab elements
   */
  private sync(records: MutationRecord[]): void {
    const previousIndex = this.indexOf(this.activeTab);

    // Direct children only: deeper ck-tab elements belong to nested ck-tabs
    this.tabs = Array.from(this.children).filter(isTab);
    this.syncViews();
    this.select(this.resolveActiveTab(records, previousIndex), previousIndex);
  }

  /**
   * Creates, removes and orders the shadow DOM elements, reusing existing ones
   * so that focus and scroll position survive
   */
  private syncViews(): void {
    this.views.forEach((view, tab) => {
      if (this.tabs.includes(tab)) return;
      view.heading.remove();
      view.panel.remove();
      this.views.delete(tab);
    });

    this.tabs.forEach((tab, index) => {
      let view = this.views.get(tab);
      if (!view) {
        view = createView();
        this.views.set(tab, view);
      }
      placeAt(this.tabList, view.heading, index);
      placeAt(this.panels, view.panel, index);
    });

    const isEmpty = this.tabs.length === 0;
    this.tabList.hidden = isEmpty;
    this.panels.hidden = isEmpty;
    this.emptySlot.hidden = !isEmpty;
  }

  /**
   * Decides which tab is active: one newly marked active, else the current one,
   * else the closest enabled tab to where the current one was
   */
  private resolveActiveTab(records: MutationRecord[], previousIndex: number): CKTab | undefined {
    const enabled = this.tabs.filter((tab) => !tab.disabled);
    const requested = enabled.filter((tab) => tab.active && tab !== this.activeTab);

    if (requested.length > 0) {
      const latest = [...records]
        .reverse()
        .flatMap((record) => [record.target, ...Array.from(record.addedNodes).reverse()])
        .find((node) => requested.includes(node as CKTab));
      return (latest as CKTab | undefined) ?? requested[0];
    }

    if (this.activeTab && enabled.includes(this.activeTab)) return this.activeTab;

    return enabled.find((tab) => this.indexOf(tab) >= previousIndex) ?? enabled[enabled.length - 1];
  }

  /**
   * Makes a tab active, updates every tab to match, and announces any change
   */
  private select(tab: CKTab | undefined, previousIndex = this.indexOf(this.activeTab)): void {
    const previousTab = this.activeTab;
    this.activeTab = tab;

    this.tabs.forEach((each, index) => this.updateTab(each, index));
    this.observe();

    if (!tab || tab === previousTab) return;

    this.moveFocusToActiveHeading();
    this.scrollActiveHeadingIntoView();
    if (previousTab) this.announceChange(tab, previousTab, previousIndex);
  }

  /**
   * Updates a tab and its shadow DOM elements to match the current state
   */
  private updateTab(tab: CKTab, index: number): void {
    const { heading, labelSlot, panel, contentSlot } = this.viewOf(tab);
    const isActive = tab === this.activeTab;

    tab.active = isActive;
    tab.slot = contentSlot.name = `tab-${index}`;

    labelSlot.name = `label-${tab.name || index}`;
    if (labelSlot.textContent !== tab.label) labelSlot.textContent = tab.label;

    heading.id = `tab-${index}`;
    heading.dataset.index = String(index);
    heading.disabled = tab.disabled;
    heading.tabIndex = isActive ? 0 : -1;
    heading.classList.toggle('active', isActive);
    heading.setAttribute('part', isActive ? 'tab tab-active' : 'tab');
    heading.setAttribute('aria-selected', String(isActive));
    heading.setAttribute('aria-controls', `panel-${index}`);

    panel.id = `panel-${index}`;
    panel.classList.toggle('active', isActive);
    panel.setAttribute('aria-labelledby', `tab-${index}`);
    if (isActive) {
      panel.removeAttribute('aria-hidden');
    } else {
      panel.setAttribute('aria-hidden', 'true');
    }
  }

  /**
   * Observes the current children, discarding records of the component's own updates
   */
  private observe(): void {
    this.observer.disconnect();
    if (!this.isConnected) return;

    this.observer.observe(this, { childList: true });
    this.tabs.forEach((tab) =>
      this.observer.observe(tab, { attributes: true, attributeFilter: OBSERVED_TAB_ATTRIBUTES })
    );
  }

  /**
   * Names the tab list after the host. ID references cannot cross into the shadow
   * root, so the text of aria-labelledby elements is copied instead.
   */
  private updateAccessibleName(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const labelledBy = (this.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .map((id) => (id && root.getElementById(id)?.textContent) || '')
      .join(' ');
    const name = normalizeText(labelledBy) || normalizeText(this.getAttribute('aria-label') ?? '');

    if (name) {
      this.tabList.setAttribute('aria-label', name);
    } else {
      this.tabList.removeAttribute('aria-label');
    }
  }

  // User interaction

  private handleClick(event: MouseEvent): void {
    const tab = this.tabFromEvent(event);
    if (tab) this.requestSelect(tab);
  }

  private handleKeydown(event: KeyboardEvent): void {
    // Leave shortcuts such as Alt+ArrowLeft (browser back) alone
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const tab = this.tabFromEvent(event);
    if (!tab) return;

    const enabled = this.tabs.filter((each) => !each.disabled);
    const target = getKeyTarget(event.key, enabled.indexOf(tab), enabled.length);
    if (target === undefined) return;

    event.preventDefault();
    this.requestSelect(enabled[target]);
  }

  /**
   * Finds the tab whose heading an event came from, including from label content
   */
  private tabFromEvent(event: Event): CKTab | undefined {
    this.flush();
    const path = event.composedPath();
    return this.tabs.find((tab) => path.includes(this.viewOf(tab).heading));
  }

  /**
   * Activates a tab on behalf of the user, unless a listener prevents it
   */
  private requestSelect(tab: CKTab): void {
    if (tab.disabled || tab === this.activeTab || !this.activeTab) return;

    const detail = this.changeDetail(tab, this.activeTab, this.indexOf(this.activeTab));
    if (this.emit('before-tab-change', detail, true)) this.select(tab);
  }

  private announceChange(tab: CKTab, previousTab: CKTab, previousIndex: number): void {
    const detail = this.changeDetail(tab, previousTab, previousIndex);
    this.emit('tab-change', detail);
    this.emit<TabSelectedEventDetail>('tab-selected', {
      selectedIndex: detail.activeIndex,
      selectedTab: tab,
      tabLabel: tab.label,
      tabElement: this,
      timestamp: Date.now(),
    });
  }

  private changeDetail(
    activeTab: CKTab,
    previousActiveTab: CKTab,
    previousActiveIndex: number
  ): TabChangeEventDetail {
    return {
      activeIndex: this.indexOf(activeTab),
      activeTab,
      previousActiveIndex,
      previousActiveTab,
    };
  }

  /**
   * Dispatches an event that can be heard outside any enclosing shadow root
   *
   * @returns false if the event was cancelled
   */
  private emit<T>(type: string, detail: T, cancelable = false): boolean {
    return this.dispatchEvent(
      new CustomEvent<T>(type, { detail, cancelable, bubbles: true, composed: true })
    );
  }

  /**
   * Keeps focus on the active heading if the user is already in the tab row
   */
  private moveFocusToActiveHeading(): void {
    const focused = this.shadow.activeElement;
    if (this.activeTab && focused && this.tabList.contains(focused)) {
      this.viewOf(this.activeTab).heading.focus();
    }
  }

  /**
   * Scrolls the tab row so the active heading is fully visible, leaving part of
   * the neighbouring tab showing. Only the row moves, never the page.
   */
  private scrollActiveHeadingIntoView(): void {
    const list = this.tabList;
    if (!this.activeTab || list.scrollWidth <= list.clientWidth) return;

    const listRect = list.getBoundingClientRect();
    const headingRect = this.viewOf(this.activeTab).heading.getBoundingClientRect();
    const overflowLeft = headingRect.left - NEIGHBOUR_PEEK - listRect.left;
    const overflowRight = headingRect.right + NEIGHBOUR_PEEK - listRect.right;

    if (overflowLeft < 0) {
      list.scrollLeft += overflowLeft;
    } else if (overflowRight > 0) {
      // Never scroll so far that the start of a wide heading is hidden
      list.scrollLeft += Math.min(overflowRight, overflowLeft);
    }
  }

  private indexOf(tab: CKTab | undefined): number {
    return tab ? this.tabs.indexOf(tab) : -1;
  }

  private viewOf(tab: CKTab): TabView {
    return this.views.get(tab) as TabView;
  }
}

function isTab(element: Element): element is CKTab {
  return element.localName === 'ck-tab';
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function createView(): TabView {
  const heading = document.createElement('button');
  heading.type = 'button';
  heading.className = 'tab-heading';
  heading.setAttribute('role', 'tab');
  const labelSlot = document.createElement('slot');
  heading.append(labelSlot);

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('part', 'panel');
  const content = document.createElement('div');
  content.className = 'panel-content';
  content.setAttribute('part', 'panel-content');
  const contentSlot = document.createElement('slot');
  content.append(contentSlot);
  panel.append(content);

  return { heading, labelSlot, panel, contentSlot };
}

/** Inserts an element at an index, without touching it if it is already there */
function placeAt(parent: Element, element: Element, index: number): void {
  const current = parent.children[index];
  if (current !== element) parent.insertBefore(element, current ?? null);
}

/** Gets the position a key press moves to, wrapping at both ends */
function getKeyTarget(key: string, position: number, count: number): number | undefined {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      return (position - 1 + count) % count;
    case 'ArrowRight':
    case 'ArrowDown':
      return (position + 1) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
}

// Register the custom elements
if (!customElements.get('ck-tab')) {
  customElements.define('ck-tab', CKTab);
}

if (!customElements.get('ck-tabs')) {
  customElements.define('ck-tabs', CKTabs);
}
