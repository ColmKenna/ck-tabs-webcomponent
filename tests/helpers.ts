import type { CKTab, CKTabs } from '../src/components/ck-tabs/ck-tabs';

/** Creates a detached ck-tab */
export function createTab(label: string, content = `${label} content`): CKTab {
  const tab = document.createElement('ck-tab');
  tab.label = label;
  tab.textContent = content;
  return tab;
}

/** Adds a ck-tabs element with the given markup to the page */
export function renderTabs(html: string): CKTabs {
  const template = document.createElement('div');
  template.innerHTML = `<ck-tabs>${html}</ck-tabs>`;
  document.body.append(template);
  return template.querySelector('ck-tabs') as CKTabs;
}

/** Adds a ck-tabs element with one tab per label to the page */
export function renderLabels(...labels: string[]): CKTabs {
  return renderTabs(labels.map((label) => `<ck-tab label="${label}">${label}</ck-tab>`).join(''));
}

export const tabsOf = (tabs: CKTabs) => Array.from(tabs.children) as CKTab[];

export const headingsOf = (tabs: CKTabs) =>
  Array.from(tabs.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

export const panelsOf = (tabs: CKTabs) =>
  Array.from(tabs.shadowRoot!.querySelectorAll<HTMLElement>('[role="tabpanel"]'));

export const labelsOf = (tabs: CKTabs) => headingsOf(tabs).map((heading) => heading.textContent);

/** Presses a key on the focused heading, or on the given one after focusing it */
export function press(
  tabs: CKTabs,
  key: string,
  { on, ...init }: KeyboardEventInit & { on?: number } = {}
): KeyboardEvent {
  if (on !== undefined) headingsOf(tabs)[on].focus();
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  tabs.shadowRoot!.activeElement!.dispatchEvent(event);
  return event;
}

/** Records the details of every event of a type */
export function recordEvents<K extends 'before-tab-change' | 'tab-change' | 'tab-selected'>(
  target: HTMLElement,
  type: K
): HTMLElementEventMap[K]['detail'][] {
  const details: HTMLElementEventMap[K]['detail'][] = [];
  target.addEventListener(type, (event) => details.push(event.detail));
  return details;
}

/** Waits for mutation observers to run */
export const settle = () => Promise.resolve();
