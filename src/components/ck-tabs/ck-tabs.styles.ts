/**
 * Styles for the ck-tabs shadow root
 */
export const tabsStyles = `
  :host {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    background: var(--tab-bg, #ffffff);
    border: 1px solid var(--tab-border, #e0e0e0);
    border-radius: 8px;
    width: 100%;
    margin: 0 auto;
    overflow: hidden;
    font-family: var(--tab-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  }

  [hidden] {
    display: none !important;
  }

  /* Stacked vertically by default; becomes a scrollable row from 600px */
  .tab-headings {
    display: flex;
    flex-direction: column;
    flex: none;
    width: 100%;
    background: var(--tab-bg, #ffffff);
  }

  .tab-heading {
    width: 100%;
    padding: 20px 30px;
    background: transparent;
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

  .tab-heading.active {
    background: var(--primary-hover, #0056b3);
    color: var(--text-light, #ffffff);
    border-bottom: 3px solid var(--primary-color, #007bff);
  }

  .tab-heading:disabled {
    background: transparent;
    color: var(--tab-text, #333333);
    cursor: not-allowed;
    opacity: 0.5;
  }

  .tab-heading:focus-visible {
    outline: 2px solid var(--focus-color, #007bff);
    outline-offset: -5px;
  }

  /* The focus colour is too close to the active background to be seen on it */
  .tab-heading.active:focus-visible {
    outline-color: var(--text-light, #ffffff);
  }

  .panels {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
  }

  .panel {
    display: none;
    background: var(--tab-content-bg, #ffffff);
    flex: 1 1 auto;
    width: 100%;
    height: var(--tab-panel-height, auto);
    min-height: 0;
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

  @media (min-width: 600px) {
    /*
     * Edge shadows show that more tabs are available. The first two layers
     * scroll with the tabs and cover the shadows at either end of the row.
     */
    .tab-headings {
      flex-direction: row;
      overflow-x: auto;
      overflow-y: hidden;
      border-bottom: 1px solid var(--tab-border, #e0e0e0);
      background:
        linear-gradient(var(--tab-bg, #ffffff), var(--tab-bg, #ffffff)) left / 24px 100% no-repeat local,
        linear-gradient(var(--tab-bg, #ffffff), var(--tab-bg, #ffffff)) right / 24px 100% no-repeat local,
        linear-gradient(to right, rgba(0, 0, 0, 0.3), transparent) left / 16px 100% no-repeat scroll,
        linear-gradient(to left, rgba(0, 0, 0, 0.3), transparent) right / 16px 100% no-repeat scroll,
        var(--tab-bg, #ffffff);
    }

    /* Styled so the scrollbar stays visible where overlay scrollbars auto-hide */
    .tab-headings::-webkit-scrollbar {
      height: 8px;
    }

    .tab-headings::-webkit-scrollbar-track {
      background: var(--scrollbar-track, #f1f1f1);
    }

    .tab-headings::-webkit-scrollbar-thumb {
      background: var(--scrollbar-thumb, #c1c1c1);
      border-radius: 4px;
    }

    .tab-heading {
      flex: none;
      width: auto;
      white-space: nowrap;
      border-bottom: none;
      border-radius: 8px 8px 0 0;
    }
  }

  @media (prefers-contrast: more) {
    :host {
      border: 2px solid;
    }

    .tab-heading {
      border: 1px solid;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tab-heading {
      transition: none;
    }
  }
`;

/**
 * Styles for the ck-tab shadow root. Only ck-tab can reach its own slotted
 * children, and page styles always win over these rules.
 */
export const tabStyles = `
  :host {
    display: block;
  }

  ::slotted(h1),
  ::slotted(h2),
  ::slotted(h3),
  ::slotted(h4),
  ::slotted(h5),
  ::slotted(h6) {
    font-family: var(--heading-font-family, inherit);
  }
`;

const sharedSheets = new Map<string, CSSStyleSheet>();

/**
 * Applies CSS to a shadow root, sharing one constructable stylesheet between
 * all instances and falling back to a style element where unsupported.
 */
export function applyStyles(root: ShadowRoot, cssText: string): void {
  if (!('replaceSync' in CSSStyleSheet.prototype)) {
    const style = document.createElement('style');
    style.textContent = cssText;
    root.prepend(style);
    return;
  }

  let sheet = sharedSheets.get(cssText);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(cssText);
    sharedSheets.set(cssText, sheet);
  }
  root.adoptedStyleSheets = [sheet];
}
