# Technical Implementation Details

This document provides in-depth technical information about the CK-Tabs component architecture, implementation decisions, and advanced usage patterns.

## Architecture Overview

The CK-Tabs component is built using modern Web Components standards with a focus on performance, accessibility, and maintainability. The system consists of two primary custom elements working together:

- **`CKTab`**: Individual tab element containing label and content
- **`CKTabs`**: Container element managing state and presentation

### Design Patterns

#### Composition Pattern
The component uses a composition pattern where individual `ck-tab` elements are composed within a `ck-tabs` container. This provides flexibility in content structure while maintaining centralized state management.

#### Shadow DOM Encapsulation
Both elements use Shadow DOM with `mode: 'open'`. The container renders the tab headers and panels; each `ck-tab` only projects its content, which stays in the light DOM and is styled by the page.

#### Event-Driven Architecture
State changes are communicated through custom events, enabling loose coupling between the component and consuming applications.

## CSS Architecture

### Constructable Stylesheet Pattern

The component implements the **Constructable Stylesheet Pattern** for optimal performance and memory efficiency.

#### Implementation Strategy

`applyStyles()` in `ck-tabs.styles.ts` creates one `CSSStyleSheet` per stylesheet, shares it between all instances through `adoptedStyleSheets`, and falls back to a `<style>` element where constructable stylesheets are not supported.

#### Benefits of Constructable Stylesheets

1. **Memory Efficiency**: Shared stylesheet objects reduce memory usage
2. **Performance**: Faster than creating multiple `<style>` elements
3. **Dynamic Updates**: Easier to update styles programmatically
4. **Isolation**: Better encapsulation than traditional stylesheets

#### Browser Compatibility Strategy

| Browser | Constructable Stylesheets | Fallback Method |
|---------|---------------------------|-----------------|
| Chrome 73+ | ✅ Native support | Not needed |
| Firefox 69+ | ✅ Native support | Not needed |
| Safari 16.4+ | ✅ Native support | Not needed |
| Safari < 16.4 | ❌ Not supported | `<style>` element injection |
| Edge 79+ | ✅ Native support | Not needed |

### CSS Custom Properties System

The theming system is built on CSS custom properties with carefully designed fallbacks:

```css
:host {
  background: var(--tab-bg, #ffffff);
  border: 1px solid var(--tab-border, #e0e0e0);
  font-family: var(--tab-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
}
```

#### Property Inheritance Chain

1. **Component-specific**: `--tab-*` properties
2. **Semantic tokens**: `--primary-color`, `--text-light`
3. **System defaults**: Hardcoded fallback values

#### Theme Architecture Benefits

- **Maintainability**: Centralized theme definitions
- **Performance**: No runtime style recalculation needed
- **Flexibility**: Easy to override at any level
- **Consistency**: Semantic tokens ensure visual coherence

## Shadow DOM Strategy

### Encapsulation Approach

The component uses Shadow DOM for:
- **Style isolation**: Prevents external CSS from affecting internal structure
- **DOM encapsulation**: Hides implementation details
- **Performance**: Scoped style calculations
- **Customization**: `part` attributes expose the pieces that hosts may restyle

### Content Projection with Slots

Each `ck-tab` is assigned to a slot in its panel by position:

```html
<div class="panel-content" part="panel-content">
  <slot name="tab-0"></slot>
</div>
```

Headers contain a `label-<name>` slot whose fallback content is the `label` text.

### Following the Light DOM

The `ck-tab` children are the source of truth. A `MutationObserver` watches the direct children and their `label`, `name`, `active` and `disabled` attributes, and `sync()` updates the shadow DOM to match:

- Existing headers and panels are reused, so focus and scroll position survive.
- The observer is disconnected with the element. Changes made while disconnected are picked up on reconnection.
- Public methods first apply changes that the observer has not delivered yet, so they never return stale state.
- Only direct children are used, so nested `ck-tabs` keep their own tabs.

## Event System

### Custom Event Design

| Event | Cancelable | When |
|-------|------------|------|
| `before-tab-change` | Yes | Before a click or key press changes the active tab |
| `tab-change` | No | After the active tab changes, whatever caused it |
| `tab-selected` | No | Deprecated; together with `tab-change` |

The detail types are exported from the package as `TabChangeEventDetail` and `TabSelectedEventDetail`.

### Event Propagation Strategy

- **Bubbling and composed**: Events reach ancestors, including outside an enclosing shadow root
- **Timing**: Events fire after DOM updates complete
- **No redundant events**: Selecting the active tab again fires nothing

## Performance Optimizations

### Rendering Optimizations

Headers and panels are created once per `ck-tab` and then only updated, moved or removed.

### Memory Management

#### Event Listener Cleanup
- Event delegation on the tab list, attached once in the constructor
- The mutation observer is disconnected in `disconnectedCallback()`

#### StyleSheet Reuse
- Single CSSStyleSheet instance per component type
- Shared across multiple component instances
- Automatic memory management

### Bundle Size Optimization

The package has no runtime dependencies. Importing it registers the elements, so it is marked with `"sideEffects": true` to stop bundlers from dropping the import.

## Security Measures

### XSS Prevention

Labels are set with `textContent`, so markup in them is never parsed.

Tab content is the page's own DOM. The one exception is a string passed to `addTab()`, which is parsed as HTML **without sanitization**. Pass a `Node` for anything that includes untrusted data.

#### CSP Compatibility

- No `eval()`, inline scripts or external resource loading
- Constructable stylesheets work under a strict policy. The `<style>` fallback for older browsers needs `style-src 'unsafe-inline'`

### Safe External Resource Handling

- No automatic resource fetching
- All content explicitly provided by developer
- No dynamic script injection

## Accessibility Implementation

### ARIA Pattern Compliance

The component implements the [WAI-ARIA Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/):

```html
<!-- Tab Headers -->
<button role="tab" 
        aria-selected="true" 
        aria-controls="panel-0" 
        id="tab-0">
  Tab Label
</button>

<!-- Tab Panels -->
<div role="tabpanel" 
     aria-labelledby="tab-0" 
     id="panel-0">
  Tab Content
</div>
```

### Keyboard Navigation Implementation

`getKeyTarget()` maps a key to a position among the enabled tabs, wrapping at both ends. Key presses with a modifier are left to the browser.

### Focus Management

- **Roving Tabindex**: Only active tab is in tab order
- **Focus Visibility**: The indicator switches to `--text-light` on the active tab, where `--focus-color` lacks contrast
- **Focus follows selection**: Activating a tab moves focus only if it was already in the tab row
- **Logical Order**: Tab order matches visual order

## Testing Strategy

### Test Architecture

The testing strategy uses Jest with JSDOM for comprehensive coverage:

#### Test Categories
1. **Unit Tests**: Individual component behavior
2. **Integration Tests**: Component interaction
3. **Accessibility Tests**: ARIA attributes, keyboard and focus

`tests/setup.ts` registers the elements and cleans up after each test; `tests/helpers.ts` has the shared fixtures. JSDOM has no layout, so check visual changes in the demo.

#### Coverage Requirements
- **Unit Tests**: > 90% line coverage
- **Accessibility**: Full WCAG 2.1 AA compliance

## Browser Compatibility Strategy

### Progressive Enhancement

The component is built with progressive enhancement:

1. **Core Functionality**: Works in all supported browsers
2. **Enhanced Features**: Additional capabilities in modern browsers
3. **Graceful Degradation**: Fallbacks for older browsers

### Polyfill Strategy

```html
<!-- Only load polyfills when needed -->
<script>
if (!window.customElements) {
  document.write('<script src="polyfills/custom-elements.js"><\/script>');
}
</script>
```

### Feature Detection

```typescript
// Constructable Stylesheets detection
if ('replaceSync' in CSSStyleSheet.prototype) {
  // Use modern approach
} else {
  // Use fallback
}
```

## Development Workflow

### Build Process

The component uses Rollup for optimal bundling:

```javascript
// rollup.config.js highlights
export default {
  input: 'src/index.ts',
  output: [
    { file: 'dist/index.js', format: 'umd' },
    { file: 'dist/index.esm.js', format: 'es' }
  ],
  plugins: [
    typescript(),
    terser() // Minification
  ]
};
```

### Development Server

During development:
```bash
npm run dev # Rebuilds on change
npm run serve # Builds and opens the demo
```

### Quality Assurance

- **TypeScript**: Strict type checking
- **ESLint**: Code quality enforcement
- **Prettier**: Consistent formatting
- **Jest**: Comprehensive testing

## Extensibility Points

### Custom Styling

Override CSS custom properties:
```css
ck-tabs {
  --tab-bg: var(--my-app-background);
  --primary-color: var(--my-app-accent);
}
```

### Event Handling

Listen for lifecycle events:
```javascript
tabs.addEventListener('tab-change', (e) => {
  // Custom logic
  analytics.track('tab_changed', e.detail);
});
```

### Subclassing

Extend the base components:
```typescript
class EnhancedTabs extends CKTabs {
  connectedCallback() {
    super.connectedCallback();
    // Additional functionality
  }
}
```

## Known Limitations

### Current Constraints

1. **Maximum Tabs**: Recommended limit of 50 tabs for optimal performance
2. **Content Size**: Large content may affect scrolling performance
3. **SSR**: Server-side rendering not currently supported

### Future Improvements

1. **Virtual Scrolling**: For handling large numbers of tabs
2. **SSR Support**: Server-side rendering capabilities
3. **Drag & Drop**: Tab reordering functionality
4. **Animation System**: Configurable transition animations

## Migration Considerations

### From Other Tab Libraries

Common migration patterns:

#### From Bootstrap Tabs
```html
<!-- Before -->
<ul class="nav nav-tabs">
  <li class="nav-item">
    <a class="nav-link active" data-toggle="tab" href="#tab1">Tab 1</a>
  </li>
</ul>

<!-- After -->
<ck-tabs>
  <ck-tab label="Tab 1" active>Content</ck-tab>
</ck-tabs>
```

#### From jQuery UI Tabs
```javascript
// Before
$('#tabs').tabs();

// After
// No JavaScript initialization needed
```

### Breaking Changes

When upgrading between major versions, see the [Migration Guide](./migration-guide.md) for detailed instructions.

## Contributing Guidelines

### Code Standards

- **TypeScript**: All code must be TypeScript
- **Testing**: Minimum 90% test coverage
- **Documentation**: All public APIs documented
- **Accessibility**: WCAG 2.1 AA compliance required

### Development Setup

1. Fork the repository
2. Create feature branch
3. Implement changes with tests
4. Submit pull request

For detailed contribution guidelines, see [CONTRIBUTING.md](../CONTRIBUTING.md).
