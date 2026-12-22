/**
 * Accessibility tests for CK-Tabs component
 */
import type { CKTabs } from '../src/components/ck-tabs/ck-tabs';
import { headingsOf, panelsOf, press, renderLabels } from './helpers';

describe('CK-Tabs Accessibility', () => {
  let tabs: CKTabs;

  const attributes = (elements: Element[], name: string) =>
    elements.map((element) => element.getAttribute(name));

  beforeEach(() => {
    tabs = renderLabels('First', 'Second', 'Third');
  });

  describe('ARIA attributes', () => {
    test('should group all tabs, and only tabs, in a tablist', () => {
      const tablists = tabs.shadowRoot!.querySelectorAll('[role="tablist"]');

      expect(tablists).toHaveLength(1);
      expect(Array.from(tablists[0].children)).toEqual(headingsOf(tabs));
    });

    test('should link tabs and panels to each other', () => {
      const [headings, panels] = [headingsOf(tabs), panelsOf(tabs)];

      expect(attributes(headings, 'aria-controls')).toEqual(panels.map((panel) => panel.id));
      expect(attributes(panels, 'aria-labelledby')).toEqual(headings.map((heading) => heading.id));
      expect(new Set([...headings, ...panels].map((element) => element.id)).size).toBe(6);
    });

    test('should expose which tab is selected', () => {
      expect(attributes(headingsOf(tabs), 'aria-selected')).toEqual(['true', 'false', 'false']);
      expect(attributes(panelsOf(tabs), 'aria-hidden')).toEqual([null, 'true', 'true']);

      tabs.activateTab(2);
      expect(attributes(headingsOf(tabs), 'aria-selected')).toEqual(['false', 'false', 'true']);
      expect(attributes(panelsOf(tabs), 'aria-hidden')).toEqual(['true', 'true', null]);
    });

    test('should use buttons that do not submit forms', () => {
      expect(headingsOf(tabs).map((heading) => heading.type)).toEqual([
        'button',
        'button',
        'button',
      ]);
    });
  });

  describe('Keyboard navigation', () => {
    test.each([
      ['ArrowRight', 0, 1],
      ['ArrowDown', 0, 1],
      ['ArrowLeft', 2, 1],
      ['ArrowUp', 2, 1],
      ['Home', 2, 0],
      ['End', 0, 2],
      ['ArrowRight', 2, 0],
      ['ArrowLeft', 0, 2],
    ])('should handle %s on tab %i by moving to tab %i', (key, from, to) => {
      tabs.activateTab(from);
      const event = press(tabs, key, { on: from });

      expect(tabs.getActiveIndex()).toBe(to);
      expect(tabs.shadowRoot!.activeElement).toBe(headingsOf(tabs)[to]);
      expect(event.defaultPrevented).toBe(true);
    });

    test.each([
      ['other keys', 'a', {}],
      ['browser shortcuts', 'ArrowRight', { altKey: true }],
    ])('should leave %s alone', (_, key, modifiers) => {
      const event = press(tabs, key, { on: 0, ...modifiers });

      expect(tabs.getActiveIndex()).toBe(0);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('Focus management', () => {
    test('should keep only the active tab in the tab order', () => {
      expect(headingsOf(tabs).map((heading) => heading.tabIndex)).toEqual([0, -1, -1]);

      tabs.activateTab(1);
      expect(headingsOf(tabs).map((heading) => heading.tabIndex)).toEqual([-1, 0, -1]);
    });

    test('should not take focus when it is elsewhere', () => {
      const button = document.createElement('button');
      document.body.append(button);
      button.focus();

      tabs.activateTab(1);
      expect(document.activeElement).toBe(button);
    });
  });
});
