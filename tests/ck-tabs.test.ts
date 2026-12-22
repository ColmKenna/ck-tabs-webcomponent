/**
 * Unit tests for CK-Tabs and CK-Tab components
 */
import { CKTab, CKTabs } from '../src/components/ck-tabs/ck-tabs';
import {
  createTab,
  headingsOf,
  labelsOf,
  panelsOf,
  press,
  recordEvents,
  renderLabels,
  renderTabs,
  settle,
  tabsOf,
} from './helpers';

describe('CKTab', () => {
  test('should have a default label', () => {
    expect(document.createElement('ck-tab').label).toBe('Tab');
  });

  test('should reflect label and name to attributes', () => {
    const tab = document.createElement('ck-tab');
    tab.label = 'Billing';
    tab.name = 'billing';
    expect(tab.getAttribute('label')).toBe('Billing');
    expect(tab.getAttribute('name')).toBe('billing');

    tab.setAttribute('label', 'Invoices');
    expect(tab.label).toBe('Invoices');
  });

  test.each(['active', 'disabled'] as const)('should reflect %s to an attribute', (property) => {
    const tab = document.createElement('ck-tab');
    expect(tab[property]).toBe(false);

    tab[property] = true;
    expect(tab.hasAttribute(property)).toBe(true);

    tab.removeAttribute(property);
    expect(tab[property]).toBe(false);
  });
});

describe('CKTabs', () => {
  describe('Rendering', () => {
    test('should render a heading and a panel for each tab', () => {
      const tabs = renderLabels('One', 'Two');

      expect(labelsOf(tabs)).toEqual(['One', 'Two']);
      expect(panelsOf(tabs).map((panel) => panel.id)).toEqual(['panel-0', 'panel-1']);
      expect(tabsOf(tabs).map((tab) => tab.slot)).toEqual(['tab-0', 'tab-1']);
    });

    test('should activate the first tab by default', () => {
      const tabs = renderLabels('One', 'Two');

      expect(tabs.getActiveIndex()).toBe(0);
      expect(tabsOf(tabs).map((tab) => tab.active)).toEqual([true, false]);
    });

    test('should respect a pre-set active tab', () => {
      const tabs = renderTabs('<ck-tab label="One"></ck-tab><ck-tab label="Two" active></ck-tab>');

      expect(tabs.getActiveIndex()).toBe(1);
      expect(tabsOf(tabs).map((tab) => tab.active)).toEqual([false, true]);
    });

    test('should use the default label when a tab has none', () => {
      expect(labelsOf(renderTabs('<ck-tab></ck-tab>'))).toEqual(['Tab']);
    });

    test('should treat labels as text', () => {
      const tabs = new CKTabs();
      tabs.append(createTab('<img src=x onerror=alert(1)>'));
      document.body.append(tabs);

      expect(headingsOf(tabs)[0].querySelector('img')).toBeNull();
      expect(labelsOf(tabs)).toEqual(['<img src=x onerror=alert(1)>']);
    });

    test('should share one constructable stylesheet between instances', () => {
      class FakeSheet {
        replaceSync() {}
      }
      const original = window.CSSStyleSheet;
      window.CSSStyleSheet = FakeSheet as unknown as typeof CSSStyleSheet;
      try {
        const [first, second] = [new CKTabs(), new CKTabs()];
        expect(first.shadowRoot!.adoptedStyleSheets).toHaveLength(1);
        expect(first.shadowRoot!.adoptedStyleSheets[0]).toBe(
          second.shadowRoot!.adoptedStyleSheets[0]
        );
        expect(first.shadowRoot!.querySelector('style')).toBeNull();
      } finally {
        window.CSSStyleSheet = original;
      }
    });

    test('should fall back to a style element', () => {
      expect(new CKTabs().shadowRoot!.querySelectorAll('style')).toHaveLength(1);
    });
  });

  describe('Empty state', () => {
    const emptySlotOf = (tabs: CKTabs) =>
      tabs.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="empty"]')!;

    test('should show the empty slot only while there are no tabs', () => {
      const tabs = renderTabs('<p slot="empty">Nothing here</p>');
      const tabList = tabs.shadowRoot!.querySelector<HTMLElement>('[role="tablist"]')!;

      expect(tabs.getActiveIndex()).toBe(-1);
      expect(tabs.getActiveTab()).toBeUndefined();
      expect(emptySlotOf(tabs).hidden).toBe(false);
      expect(tabList.hidden).toBe(true);

      tabs.addTab('One', 'Content');
      expect(tabs.getActiveIndex()).toBe(0);
      expect(emptySlotOf(tabs).hidden).toBe(true);
      expect(tabList.hidden).toBe(false);

      tabs.removeTab(0);
      expect(emptySlotOf(tabs).hidden).toBe(false);
    });
  });

  describe('Activation', () => {
    test('should activate a tab by index', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabs.activateTab(1);

      expect(tabs.getActiveIndex()).toBe(1);
      expect(tabs.getActiveTab()).toBe(tabsOf(tabs)[1]);
      expect(tabsOf(tabs).map((tab) => tab.active)).toEqual([false, true, false]);
    });

    test.each([-1, 5, NaN])('should ignore the invalid index %s', (index) => {
      const tabs = renderLabels('One', 'Two');
      tabs.activateTab(index);
      expect(tabs.getActiveIndex()).toBe(0);
    });

    test('should activate the clicked tab', () => {
      const tabs = renderLabels('One', 'Two');
      headingsOf(tabs)[1].click();
      expect(tabs.getActiveIndex()).toBe(1);
    });

    test('should activate a tab when its active property is set', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      const changes = recordEvents(tabs, 'tab-change');
      tabsOf(tabs)[2].active = true;

      expect(tabs.getActiveIndex()).toBe(2);
      expect(tabsOf(tabs).map((tab) => tab.active)).toEqual([false, false, true]);
      expect(changes).toHaveLength(1);
    });

    test('should activate the most recently requested tab', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabsOf(tabs)[2].active = true;
      tabsOf(tabs)[1].active = true;
      expect(tabs.getActiveIndex()).toBe(1);
    });

    test('should always keep one tab active', async () => {
      const tabs = renderLabels('One', 'Two');
      tabsOf(tabs)[0].active = false;
      await settle();
      expect(tabsOf(tabs)[0].active).toBe(true);
    });
  });

  describe('Events', () => {
    test('should describe the change in tab-change', () => {
      const tabs = renderLabels('One', 'Two');
      const changes = recordEvents(tabs, 'tab-change');
      tabs.activateTab(1);

      const [one, two] = tabsOf(tabs);
      expect(changes).toEqual([
        { activeIndex: 1, activeTab: two, previousActiveIndex: 0, previousActiveTab: one },
      ]);
    });

    test('should still dispatch the deprecated tab-selected event', () => {
      const tabs = renderLabels('One', 'Two');
      const selections = recordEvents(tabs, 'tab-selected');
      tabs.activateTab(1);

      expect(selections).toEqual([
        {
          selectedIndex: 1,
          selectedTab: tabsOf(tabs)[1],
          tabLabel: 'Two',
          tabElement: tabs,
          timestamp: expect.any(Number),
        },
      ]);
    });

    test('should not dispatch anything when the tab is already active', () => {
      const tabs = renderLabels('One', 'Two');
      const changes = recordEvents(tabs, 'tab-change');
      const selections = recordEvents(tabs, 'tab-selected');
      headingsOf(tabs)[0].click();
      tabs.activateTab(0);

      expect([...changes, ...selections]).toEqual([]);
    });

    test('should be heard outside an enclosing shadow root', () => {
      const host = document.createElement('div');
      document.body.append(host);
      const changes = recordEvents(document.body, 'tab-change');
      const tabs = new CKTabs();
      tabs.append(createTab('One'), createTab('Two'));
      host.attachShadow({ mode: 'open' }).append(tabs);

      tabs.activateTab(1);
      expect(changes).toHaveLength(1);
    });
  });

  describe('Controlled selection', () => {
    test('should let a listener prevent changes made by the user', () => {
      const tabs = renderLabels('One', 'Two');
      const requests = recordEvents(tabs, 'before-tab-change');
      const changes = recordEvents(tabs, 'tab-change');
      tabs.addEventListener('before-tab-change', (event) => event.preventDefault());

      headingsOf(tabs)[1].click();
      expect(press(tabs, 'ArrowRight', { on: 0 }).defaultPrevented).toBe(true);

      expect(tabs.getActiveIndex()).toBe(0);
      expect(requests.map((request) => request.activeIndex)).toEqual([1, 1]);
      expect(changes).toEqual([]);

      // The host stays in control and can make the change itself
      tabsOf(tabs)[1].active = true;
      expect(tabs.getActiveIndex()).toBe(1);
      expect(changes).toHaveLength(1);
    });

    test('should not ask before changes made by code', () => {
      const tabs = renderLabels('One', 'Two');
      const requests = recordEvents(tabs, 'before-tab-change');
      tabs.activateTab(1);
      expect(requests).toEqual([]);
    });
  });

  describe('Disabled tabs', () => {
    const renderDisabled = () =>
      renderTabs(`
        <ck-tab label="One" disabled></ck-tab>
        <ck-tab label="Two"></ck-tab>
        <ck-tab label="Three" disabled></ck-tab>
        <ck-tab label="Four"></ck-tab>
      `);

    test('should not be activated by default, by click or by code', () => {
      const tabs = renderDisabled();
      expect(tabs.getActiveIndex()).toBe(1);

      headingsOf(tabs)[2].click();
      tabs.activateTab(2);
      tabsOf(tabs)[2].active = true;
      expect(tabs.getActiveIndex()).toBe(1);
      expect(headingsOf(tabs).map((heading) => heading.disabled)).toEqual([
        true,
        false,
        true,
        false,
      ]);
    });

    test('should be skipped by the keyboard', () => {
      const tabs = renderDisabled();
      press(tabs, 'ArrowRight', { on: 1 });
      expect(tabs.getActiveIndex()).toBe(3);
      press(tabs, 'ArrowRight');
      expect(tabs.getActiveIndex()).toBe(1);
      press(tabs, 'Home');
      expect(tabs.getActiveIndex()).toBe(1);
    });

    test('should hand over to a neighbour when the active tab is disabled', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabs.activateTab(1);
      tabsOf(tabs)[1].disabled = true;
      expect(tabs.getActiveIndex()).toBe(2);
    });

    test('should leave no tab active when all are disabled', () => {
      const tabs = renderTabs('<ck-tab label="One" disabled active></ck-tab>');
      expect(tabs.getActiveIndex()).toBe(-1);
      expect(headingsOf(tabs)[0].getAttribute('aria-selected')).toBe('false');
    });
  });

  describe('Rich labels', () => {
    test('should expose a slot per tab with the label as fallback', () => {
      const tabs = renderTabs(`
        <span slot="label-inbox">Inbox <b>3</b></span>
        <ck-tab name="inbox" label="Inbox"></ck-tab>
        <ck-tab label="Sent"></ck-tab>
      `);
      const slots = headingsOf(tabs).map((heading) => heading.querySelector('slot')!);

      expect(slots.map((slot) => slot.name)).toEqual(['label-inbox', 'label-1']);
      expect(slots[0].assignedElements()).toEqual([tabs.querySelector('span')]);
      expect(slots[1].textContent).toBe('Sent');
    });

    test('should activate the tab when label content is clicked', () => {
      const tabs = renderTabs(`
        <ck-tab label="One"></ck-tab>
        <ck-tab name="two" label="Two"></ck-tab>
        <span slot="label-two"><b>Two</b></span>
      `);
      tabs.querySelector('b')!.click();
      expect(tabs.getActiveIndex()).toBe(1);
    });
  });

  describe('addTab', () => {
    test('should add a tab with HTML content', () => {
      const tabs = renderLabels('One');
      const tab = tabs.addTab('Two', '<b>Bold</b>');

      expect(tab).toBeInstanceOf(CKTab);
      expect(tab.innerHTML).toBe('<b>Bold</b>');
      expect(labelsOf(tabs)).toEqual(['One', 'Two']);
      expect(tabs.getActiveIndex()).toBe(0);
    });

    test('should add a node without parsing it as HTML', () => {
      const tabs = renderLabels('One');
      const tab = tabs.addTab('Two', document.createTextNode('<img src=x>'));

      expect(tab.children).toHaveLength(0);
      expect(tab.textContent).toBe('<img src=x>');
    });

    test('should activate the new tab on request', () => {
      const tabs = renderLabels('One');
      const tab = tabs.addTab('Two', 'Content', true);

      expect(tabs.getActiveTab()).toBe(tab);
      expect(tabsOf(tabs)[0].active).toBe(false);
    });
  });

  describe('removeTab', () => {
    test('should remove a tab and keep the active one', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabs.activateTab(2);
      const active = tabs.getActiveTab();

      expect(tabs.removeTab(0)).toBe(true);
      expect(labelsOf(tabs)).toEqual(['Two', 'Three']);
      expect(tabs.getActiveTab()).toBe(active);
      expect(tabs.getActiveIndex()).toBe(1);
    });

    test.each([
      ['the next tab', 1, 'Three'],
      ['the previous tab when it was last', 2, 'Two'],
    ])('should activate %s when removing the active tab', (_, index, expected) => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabs.activateTab(index);
      const removed = tabs.getActiveTab();
      const changes = recordEvents(tabs, 'tab-change');
      tabs.removeTab(index);

      expect(tabs.getActiveTab()!.label).toBe(expected);
      expect(changes).toHaveLength(1);
      expect(changes[0].previousActiveIndex).toBe(index);
      expect(changes[0].previousActiveTab).toBe(removed);
    });

    test('should ignore an invalid index', () => {
      const tabs = renderLabels('One');
      expect(tabs.removeTab(5)).toBe(false);
      expect(labelsOf(tabs)).toEqual(['One']);
    });
  });

  describe('DOM updates', () => {
    test('should follow label changes without replacing the heading', async () => {
      const tabs = renderLabels('One', 'Two');
      const heading = headingsOf(tabs)[1];
      tabsOf(tabs)[1].label = 'Renamed';
      await settle();

      expect(labelsOf(tabs)).toEqual(['One', 'Renamed']);
      expect(headingsOf(tabs)[1]).toBe(heading);
    });

    test('should follow added, removed and reordered tabs', async () => {
      const tabs = renderLabels('One', 'Two');
      tabs.append(createTab('Three'));
      await settle();
      expect(labelsOf(tabs)).toEqual(['One', 'Two', 'Three']);

      tabs.prepend(tabsOf(tabs)[2]);
      await settle();
      expect(labelsOf(tabs)).toEqual(['Three', 'One', 'Two']);
      expect(tabsOf(tabs).map((tab) => tab.slot)).toEqual(['tab-0', 'tab-1', 'tab-2']);
      expect(tabs.getActiveTab()!.label).toBe('One');

      tabsOf(tabs)[0].remove();
      await settle();
      expect(labelsOf(tabs)).toEqual(['One', 'Two']);
    });

    test('should render tabs that arrive after it was connected', async () => {
      const tabs = renderTabs('');
      const changes = recordEvents(tabs, 'tab-change');
      tabs.append(createTab('One'), createTab('Two'));
      await settle();

      expect(labelsOf(tabs)).toEqual(['One', 'Two']);
      expect(tabs.getActiveIndex()).toBe(0);
      expect(changes).toEqual([]);
    });

    test('should leave nested tabs to their own container', () => {
      const tabs = renderTabs(`
        <ck-tab label="Outer 1">
          <ck-tabs><ck-tab label="Inner 1"></ck-tab><ck-tab label="Inner 2"></ck-tab></ck-tabs>
        </ck-tab>
        <ck-tab label="Outer 2"></ck-tab>
      `);
      const inner = tabs.querySelector('ck-tabs')!;
      headingsOf(inner)[1].click();

      expect(labelsOf(tabs)).toEqual(['Outer 1', 'Outer 2']);
      expect(tabs.getActiveIndex()).toBe(0);
      expect(labelsOf(inner)).toEqual(['Inner 1', 'Inner 2']);
      expect(inner.getActiveIndex()).toBe(1);
    });
  });

  describe('Reconnecting', () => {
    test('should keep its state and handle each event once', () => {
      const tabs = renderLabels('One', 'Two', 'Three');
      tabs.activateTab(1);
      tabs.remove();
      document.body.append(tabs);
      expect(tabs.getActiveIndex()).toBe(1);

      const changes = recordEvents(tabs, 'tab-change');
      press(tabs, 'ArrowRight', { on: 1 });
      expect(tabs.getActiveIndex()).toBe(2);
      expect(changes).toHaveLength(1);
    });

    test('should pick up changes made while disconnected', () => {
      const tabs = renderLabels('One', 'Two');
      tabs.remove();
      tabs.append(createTab('Three'));
      tabs.activateTab(2);
      expect(tabs.getActiveIndex()).toBe(2);

      tabsOf(tabs)[0].label = 'First';
      document.body.append(tabs);
      expect(labelsOf(tabs)).toEqual(['First', 'Two', 'Three']);
      expect(tabs.getActiveIndex()).toBe(2);
    });
  });

  describe('Tab row scrolling', () => {
    const rect = (left: number, right: number) => ({ left, right } as DOMRect);

    // Lays out five 100px-wide headings in a 250px-wide row, honouring scrollLeft
    const renderRow = () => {
      const tabs = renderLabels('One', 'Two', 'Three', 'Four', 'Five');
      const list = tabs.shadowRoot!.querySelector<HTMLElement>('[role="tablist"]')!;
      list.getBoundingClientRect = () => rect(0, 250);
      Object.defineProperty(list, 'clientWidth', { value: 250 });
      Object.defineProperty(list, 'scrollWidth', { value: 500 });
      headingsOf(tabs).forEach((heading, i) => {
        heading.getBoundingClientRect = () =>
          rect(i * 100 - list.scrollLeft, (i + 1) * 100 - list.scrollLeft);
      });
      return { tabs, list };
    };

    test('should reveal an off-screen tab', () => {
      const { tabs, list } = renderRow();
      tabs.activateTab(3);
      // Right edge (400) plus 40px of the next tab, minus the 250px row
      expect(list.scrollLeft).toBe(190);
    });

    test('should scroll back to reveal an earlier tab', () => {
      const { tabs, list } = renderRow();
      tabs.activateTab(4);
      list.scrollLeft = 250;
      tabs.activateTab(1);
      expect(list.scrollLeft).toBe(60);
    });

    test('should not scroll when the tab is already fully visible', () => {
      const { tabs, list } = renderRow();
      tabs.activateTab(1);
      expect(list.scrollLeft).toBe(0);
    });
  });
});
