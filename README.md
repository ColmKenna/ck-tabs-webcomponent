# CK-Tabs Web Component

A modern, accessible, and highly customizable tabs component built with Web Components technology. Provides seamless content organization through labeled tabs with associated panels.

## 🚀 Quick Start

### Installation

#### Script Tag (CDN)
```html
<script type="module" src="https://unpkg.com/@colmkenna/ck-tabs@latest/dist/index.esm.js"></script>
```

#### NPM
```bash
npm install @colmkenna/ck-tabs
```

#### Import in JavaScript
```javascript
import '@colmkenna/ck-tabs';
// Components are automatically registered
```

### Basic Usage

```html
<ck-tabs>
  <ck-tab label="First Tab" active>
    <h1>Welcome</h1>
    <p>This is the content of the first tab.</p>
  </ck-tab>
  <ck-tab label="Second Tab">
    <h1>Features</h1>
    <ul>
      <li>Accessible by default</li>
      <li>Keyboard navigation</li>
      <li>Customizable themes</li>
    </ul>
  </ck-tab>
  <ck-tab label="Third Tab">
    <h1>Documentation</h1>
    <p>Complete API documentation available.</p>
  </ck-tab>
</ck-tabs>
```

## ✨ Features

- **🎯 Accessibility First**: Full WCAG 2.1 AA compliance with ARIA support
- **⌨️ Keyboard Navigation**: Complete keyboard support with arrow keys, Home, End
- **🎨 Theming System**: Extensive CSS custom properties for styling
- **📱 Responsive Design**: Mobile-first design with responsive breakpoints
- **⚡ Performance**: Constructable Stylesheets for optimal performance
- **🔒 Security**: Labels are always rendered as text (see [Security](#-security) for content)
- **🌐 Browser Support**: Modern browsers with graceful fallbacks

## 📖 API Documentation

### `<ck-tabs>` Container Element

The main container that manages tab state and presentation.

#### Methods

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `activateTab(index)` | `index: number` | `void` | Activates tab by index |
| `getActiveTab()` | - | `CKTab \| undefined` | Returns currently active tab element |
| `getActiveIndex()` | - | `number` | Returns index of active tab, or `-1` if there is none |
| `addTab(label, content, active?)` | `label: string, content: string \| Node, active?: boolean` | `CKTab` | Adds new tab programmatically. Strings are parsed as HTML; see [Security](#-security) |
| `removeTab(index)` | `index: number` | `boolean` | Removes tab by index. Removing the active tab activates its neighbour |

#### Events

| Event | Detail | Description |
|-------|--------|-------------|
| `before-tab-change` | `{ activeIndex, activeTab, previousActiveIndex, previousActiveTab }` | Fired before a click or key press changes the active tab. Call `preventDefault()` to stop it |
| `tab-change` | `{ activeIndex, activeTab, previousActiveIndex, previousActiveTab }` | Fired after the active tab changes, whatever caused it |
| `tab-selected` | `{ selectedIndex, selectedTab, tabLabel, tabElement, timestamp }` | **Deprecated**: fired together with `tab-change`; use that instead |

All events bubble and cross shadow roots. With nested `<ck-tabs>`, check `event.target` to see which one changed.

#### Slots

| Slot | Description |
|------|-------------|
| `label-<name>` | Rich label for the `<ck-tab>` with that `name`. Avoid interactive content, as the label is inside a button |
| `empty` | Shown while there are no tabs |

```html
<ck-tabs>
  <span slot="label-inbox">Inbox <span class="badge">3</span></span>
  <ck-tab name="inbox" label="Inbox">...</ck-tab>
  <ck-tab label="Archive" disabled>...</ck-tab>
  <p slot="empty">No tabs are open.</p>
</ck-tabs>
```

#### Example Usage

```javascript
const tabs = document.querySelector('ck-tabs');

// Programmatically switch tabs
tabs.activateTab(2);

// Add new tab
const newTab = tabs.addTab('New Tab', '<p>New content</p>', true);

// Listen for tab changes
tabs.addEventListener('tab-change', (e) => {
  console.log('Active tab changed to:', e.detail.activeIndex);
});
```

#### Dynamic Tabs

The `<ck-tab>` children are the source of truth. Add, remove, reorder or change them with any DOM API or framework and the component follows, so there is nothing to refresh.

#### Controlling the Selection

To decide in your own code whether a tab may be activated, prevent the change and set `active` yourself:

```javascript
tabs.addEventListener('before-tab-change', async (e) => {
  e.preventDefault();
  if (await canLeave(e.detail.previousActiveTab)) {
    e.detail.activeTab.active = true;
  }
});
```

#### Accessible Name

Name each `<ck-tabs>` so screen readers can announce what its tabs are for:

```html
<ck-tabs aria-label="Account settings">...</ck-tabs>

<h2 id="billing-title">Billing</h2>
<ck-tabs aria-labelledby="billing-title">...</ck-tabs>
```

`aria-labelledby` wins if both are set. Its text is copied when the element is connected and when the attribute changes, so later edits to the referenced element are not picked up.

### `<ck-tab>` Individual Tab Element

Individual tab elements that contain the label and content.

#### Attributes

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `label` | `string` | `"Tab"` | Display text for the tab header |
| `active` | `boolean` | `false` | Whether this tab is currently active |
| `disabled` | `boolean` | `false` | Whether this tab is disabled; it is skipped by clicks, keys and `activateTab()` |
| `name` | `string` | - | Links the tab to its `label-<name>` slot |

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `label` | `string` | Gets/sets the tab label |
| `active` | `boolean` | Gets/sets active state; setting it to `true` activates the tab |
| `disabled` | `boolean` | Gets/sets disabled state |
| `name` | `string` | Gets/sets the name used by the label slot |

#### Example Usage

```javascript
const tab = document.querySelector('ck-tab');

// Set label
tab.label = 'Updated Label';

// Check if active
if (tab.active) {
  console.log('This tab is active');
}

// Activate programmatically
tab.active = true;
```

## 🎨 Theming Guide

The component uses CSS custom properties for comprehensive theming support.

### CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--tab-bg` | `#ffffff` | Background color for tab headers |
| `--tab-border` | `#e0e0e0` | Border color for tabs container |
| `--tab-text` | `#333333` | Text color for tab headers |
| `--tab-hover-bg` | `#f5f5f5` | Background color on hover |
| `--primary-color` | `#007bff` | Primary accent color |
| `--primary-hover` | `#0056b3` | Primary color on hover/active |
| `--text-light` | `#ffffff` | Light text color for active states |
| `--tab-content-bg` | `#ffffff` | Background color for tab content |
| `--tab-content-text` | `#333333` | Text color for tab content |
| `--focus-color` | `#007bff` | Focus outline color |
| `--tab-panel-height` | `auto` | Panel height; set a length (e.g. `450px`) for a fixed, scrolling panel |
| `--scrollbar-track` | `#f1f1f1` | Scrollbar track color |
| `--scrollbar-thumb` | `#c1c1c1` | Scrollbar thumb color |
| `--tab-font-family` | `system-ui, sans-serif` | Font family for tabs |
| `--heading-font-family` | inherited | Font family for headings that are direct children of a `<ck-tab>` |

### Shadow Parts

For anything the properties don't cover, such as padding and radii, style the parts:

| Part | Description |
|------|-------------|
| `tablist` | The row or stack of tab headers |
| `tab` | Every tab header |
| `tab-active` | The active tab header |
| `panel` | A content panel |
| `panel-content` | The padded, scrolling area in a panel |

```css
ck-tabs::part(tab) {
  padding: 0.75rem 1rem;
}
```

Tab content is regular page content: your page's own styles apply to it and win over the component's.

### Theme Examples

#### Dark Theme
```css
:root {
  --tab-bg: #2d3748;
  --tab-border: #4a5568;
  --tab-text: #e2e8f0;
  --tab-hover-bg: #4a5568;
  --primary-color: #63b3ed;
  --primary-hover: #2b6cb0;
  --focus-color: #63b3ed;
  --tab-content-bg: #1a202c;
  --tab-content-text: #e2e8f0;
  --scrollbar-track: #2d3748;
  --scrollbar-thumb: #4a5568;
}
```

#### Forest Theme
```css
:root {
  --tab-bg: #f0f8f0;
  --tab-border: #68d391;
  --tab-text: #276749;
  --tab-hover-bg: #e6fffa;
  --primary-color: #38a169;
  --primary-hover: #2f855a;
  --tab-content-bg: #ffffff;
  --tab-content-text: #2d3748;
}
```

#### Dynamic Theme Switching
```javascript
function applyTheme(themeName) {
  const themes = {
    light: {
      '--tab-bg': '#ffffff',
      '--tab-text': '#333333',
      '--primary-color': '#007bff'
    },
    dark: {
      '--tab-bg': '#2d3748',
      '--tab-text': '#e2e8f0',
      '--primary-color': '#63b3ed'
    }
  };
  
  const theme = themes[themeName];
  Object.entries(theme).forEach(([property, value]) => {
    document.documentElement.style.setProperty(property, value);
  });
}
```

## ♿ Accessibility Features

### WCAG 2.1 AA Compliance

- **Keyboard Navigation**: Full keyboard support with arrow keys, Home, End
- **Screen Reader Support**: Proper ARIA attributes and semantic HTML
- **Focus Management**: Visible focus indicators and logical tab order
- **Color Contrast**: Meets WCAG contrast requirements
- **High Contrast Mode**: Support for Windows High Contrast
- **Reduced Motion**: Respects `prefers-reduced-motion` preference

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Move focus to the active tab, then on to the content |
| `Arrow Left/Up` | Previous tab |
| `Arrow Right/Down` | Next tab |
| `Home` | First tab |
| `End` | Last tab |
| `Enter/Space` | Activate focused tab |

Arrow keys, `Home` and `End` activate the tab they move to and skip disabled tabs.

### ARIA Implementation

- `role="tablist"` on the tab row, named by the host's `aria-label` or `aria-labelledby`
- `role="tab"` on tab headers
- `role="tabpanel"` on content panels  
- `aria-selected` indicates active tab
- `aria-controls` links tabs to panels
- `aria-labelledby` links panels to tabs
- `aria-hidden` manages panel visibility
- `tabindex` keeps only the active tab in the tab order (roving tabindex)

## 🔒 Security

- **Labels** are always rendered as text.
- **Content strings** passed to `addTab()` are parsed as HTML and are **not** sanitized. Pass a node when the content includes data you don't trust:

```javascript
tabs.addTab('Comment', document.createTextNode(untrustedText));
```

## 🌐 Browser Support

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 73+ | ✅ Full support |
| Firefox | 69+ | ✅ Full support |
| Safari | 16.4+ | ✅ Full support (with fallback CSS) |
| Edge | 79+ | ✅ Full support |

### Polyfills

For older browsers, include:
```html
<script src="https://unpkg.com/@webcomponents/webcomponentsjs@2/webcomponents-loader.js"></script>
```

## ⚡ Performance Guidelines

### Best Practices

1. **Limit Tab Count**: For optimal performance, limit to 50 tabs per container
2. **Content Size**: Keep tab content under 100KB for smooth scrolling
3. **Dynamic Updates**: Batch multiple tab operations when possible
4. **Event Listeners**: Remove custom event listeners when component is destroyed

### Performance Metrics

- **Initialization**: < 50ms for 20 tabs
- **Tab Switching**: < 10ms per switch
- **Memory Usage**: Stable with no leaks
- **Bundle Size**: < 15KB gzipped

## 🔧 Troubleshooting

### Common Issues

**Q: Tabs not displaying correctly**
```javascript
// Ensure components are registered
if (!customElements.get('ck-tabs')) {
  import('@colmkenna/ck-tabs');
}
```

**Q: Styles not applying**
```css
/* Ensure CSS custom properties are set on :root or parent */
:root {
  --tab-bg: #ffffff;
  /* other properties */
}
```

**Q: Keyboard navigation not working**
```html
<!-- Ensure tab elements have proper structure -->
<ck-tabs>
  <ck-tab label="Tab 1">Content</ck-tab>
</ck-tabs>
```

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Setup

Requires Node.js 22.13 or later.

```bash
git clone https://github.com/ColmKenna/ck-tabs-webcomponent.git
cd ck-tabs-webcomponent
npm install
```

| Script | Description |
|--------|-------------|
| `npm run serve` | Build, then open the demo at `localhost:8080/examples/demo.html` |
| `npm run dev` | Rebuild `dist/` whenever a source file changes |
| `npm run build` | Build `dist/` for production |
| `npm test` | Run the tests |
| `npm run lint` | Check code quality |
| `npm run format` | Format the source and tests |

### Project Structure

```
├── src/
│   ├── index.ts                  # Package entry point
│   └── components/ck-tabs/
│       ├── ck-tabs.ts            # Components and types
│       └── ck-tabs.styles.ts     # Shadow DOM styles
├── tests/                        # Jest tests
├── examples/demo.html            # Interactive demo
├── docs/                         # Specification and guides
└── dist/                         # Build output (not in git)
```

### Releasing

Pushing a version tag publishes the package to GitHub Packages through GitHub Actions:

```bash
npm version minor  # or patch, major
git push --follow-tags
```

### Running Tests

```bash
# Unit tests
npm test

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch

# Accessibility tests
npm test -- --testNamePattern="Accessibility"
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🔗 Links

- [Documentation](./docs/)
- [Technical Details](./docs/readme.technical.md)
- [Migration Guide](./docs/migration-guide.md)
- [Examples](./examples/)
- [GitHub Repository](https://github.com/ColmKenna/ck-tabs-webcomponent)
- [NPM Package](https://www.npmjs.com/package/@colmkenna/ck-tabs)

---

## 📝 Changelog

### Unreleased

**Added**
- Disabled tabs, rich label slots and an empty state slot
- Accessible name for the tab row from `aria-label` or `aria-labelledby`
- Cancelable `before-tab-change` event for controlled selection
- `part` attributes, and `--tab-panel-height` for a fixed panel height
- `addTab()` accepts a node as content
- TypeScript types for the events and elements

**Changed**
- The component fills its container instead of 80% of it, and panels fit their content instead of being 450px high. To restore the old size: `ck-tabs { width: 80%; --tab-panel-height: 450px; }`
- Changes to the `<ck-tab>` children, including setting `active`, are picked up automatically
- Events cross shadow roots, and are no longer fired when the active tab is selected again
- `tab-change` is also fired when removing or disabling the active tab, or adding an active one, activates another tab
- `getActiveIndex()` returns `-1` instead of `0` when there is no active tab
- Only the active tab is in the tab order

**Deprecated**
- `tab-selected`: use `tab-change`

**Fixed**
- Tabs stack vertically below 600px, and scroll with visible cues above that
- Removing the active tab activates its neighbour instead of the first tab
- Reconnecting an element no longer duplicates its event listeners
- Nested `<ck-tabs>` no longer add their tabs to the outer one
- The focus indicator is visible on the active tab
- `--heading-font-family` is applied
- Bundlers no longer drop the element registration

### v1.0.0
- Initial release
- Full WCAG 2.1 AA compliance
- Constructable Stylesheets support
- Comprehensive theming system
- Complete keyboard navigation
- TypeScript definitions included
