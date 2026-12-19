# Cotomy

> This library targets ES2020+.  
> For older browsers (e.g. iOS 13 or IE), you will need a Polyfill such as `core-js`.

**Cotomy** is a lightweight framework for managing form behavior and page controllers in web applications.  
It is suitable for both SPAs (Single Page Applications) and traditional web apps requiring dynamic form operations.

## Requirements

- Node.js 20.19.0 or later

To install Cotomy in your project, run the following command:

```bash
npm i cotomy
```

## Usage

Cotomy will continue to expand with more detailed usage instructions and code examples added to the README in the future.  
For the latest updates, please check the official documentation or repository regularly.  
Reference: https://cotomy.net/

## Version Notes

### v2

- Updated core development dependencies including TypeScript 6 and Vitest 4
- Internal ID generation was migrated from `cuid` to `@paralleldrive/cuid2`

## View Reference

The View layer provides thin wrappers around DOM elements and window events.

- `CotomyElement` — A wrapper around `HTMLElement` with convenient utilities for scoped CSS, querying, attributes/styles, geometry, and event handling.
- `CotomyMetaElement` — Convenience wrapper for `<meta>` tags.
- `CotomyWindow` — A singleton that exposes window-level events and helpers.

### CotomyElement

- Constructor
  - `new CotomyElement(element: HTMLElement)`
  - `new CotomyElement(html: string)` — Creates an element from HTML (single root required)
  - `new CotomyElement({ html, css? })` — Creates from HTML and injects scoped CSS
  - `new CotomyElement({ tagname, text?, css? })`
- Scoped CSS
  - `scopeId: string` - Returns the value stored in the element's `data-cotomy-scopeid` attribute
  - `[root]` placeholder in provided CSS is replaced by `[data-cotomy-scopeid="..."]`
  - If no `[root]` is present, `[root]` is treated as if it were prefixed automatically
  - Scoped CSS text is kept on the instance; if the `<style id="css-${scopeId}">` is missing when the element is attached, it will be re-generated automatically
  - `stylable: boolean` - False for tags like `script`, `style`, `link`, `meta`
- Static helpers
  - `CotomyElement.encodeHtml(text)`
  - `CotomyElement.first(selector, type?)`
  - `CotomyElement.last(selector, type?)`
  - `CotomyElement.find(selector, type?)`
  - `CotomyElement.contains(selector)` / `CotomyElement.containsById(id)`
  - `CotomyElement.byId(id, type?)`
  - `CotomyElement.empty(type?)` — Creates a hidden placeholder element
- Identity & matching
  - `instanceId: string` — Always returns the element's `data-cotomy-instance` (generated when missing, respects existing values)
  - `id: string | null | undefined`
  - `attached: boolean` — True when the element belongs to the current window document
  - `isConnected: boolean` — True when the element is connected to any document tree (Node.isConnected)
  - `generateId(prefix = "__cotomy_elem__"): this`
  - `is(selector: string): boolean` — Parent-aware matching helper
  - `empty: boolean` — True for tags that cannot have children or have no content
- Attributes, classes, styles
  - `attribute(name)` / `attribute(name, value | null | undefined): this` — `null`/`undefined` removes the attribute
  - `hasAttribute(name): boolean`
  - `addClass(name): this` / `removeClass(name): this` / `toggleClass(name, force?): this` / `hasClass(name): boolean`
  - `style(name)` / `style(name, value | null | undefined): this` — `null`/`undefined` removes the style
- Content & value
  - `text: string` (get/set)
  - `html: string` (get/set)
  - `value: string` — Works for inputs; falls back to `data-cotomy-value` otherwise
  - `readonly: boolean` (get/set) — Uses native property if available, otherwise attribute
  - `disabled: boolean` (get/set) — Uses native property if available (respects `fieldset[disabled]`), otherwise attribute
  - `enabled: boolean` (get/set) — Toggles `disabled` attribute
  - `setFocus(): void`
- Tree traversal & manipulation
  - `parent: CotomyElement` — Returns `CotomyElement.empty()` when no parent element exists (mainly edge cases such as `html` or detached elements)
  - `parents: CotomyElement[]`
  - `children(selector = "*", type?): T[]` (direct children only)
  - `firstChild(selector = "*", type?)`
  - `lastChild(selector = "*", type?)`
  - `closest(selector, type?)`
  - `find(selector, type?)` / `first(selector = "*", type?)` / `last(selector = "*", type?)` / `contains(selector)`
  - `append(child): this` / `prepend(child): this` / `appendAll(children): this` — accepts `CotomyElement`, HTML string, or `{ html, css? }`
  - `insertBefore(sibling): this` / `insertAfter(sibling): this` — accepts `CotomyElement`, HTML string, or `{ html, css? }`
  - `appendTo(target): this` / `prependTo(target): this`
  - `comesBefore(target): boolean` / `comesAfter(target): boolean` — Checks DOM order (returns `false` for the same element or disconnected nodes)
  - `clone(type?): CotomyElement` - Returns a deep-cloned element, optionally typed, and reassigns a new `data-cotomy-instance` while preserving the `data-cotomy-scopeid` for scoped CSS sharing (strips `data-cotomy-moving`). Cloning an invalidated element (`data-cotomy-invalidated`) throws.
  - `clear(): this` — Removes all descendants and text
  - `remove(): void` — Explicitly non-chainable after removal

> Design note: `parent` intentionally returns `CotomyElement` (non-null) for chaining and simpler usage. In typical page structures, missing parent elements are rare (mainly `html` or detached elements), and those cases are represented by `CotomyElement.empty()`.
- Geometry & visibility
  - `visible: boolean`
  - `width: number` (get/set px)
  - `height: number` (get/set px)
  - `innerWidth: number` / `innerHeight: number`
  - `outerWidth: number` / `outerHeight: number` — Includes margins
  - `scrollWidth: number` / `scrollHeight: number` / `scrollTop: number`
  - `scrollIn(options?: CotomyScrollOptions | Partial<CotomyScrollOptions>): this` — Scrolls the nearest scrollable container (or window) to reveal the element
  - `scrollTo(target, options?: CotomyScrollOptions | Partial<CotomyScrollOptions>): this` — Convenience wrapper; if `target` is a selector it searches descendants then calls `scrollIn()`
  - `position(): { top, left }` — Relative to viewport
  - `absolutePosition(): { top, left }` — Viewport + page scroll offset
  - `screenPosition(): { top, left }`
  - `rect(): { top, left, width, height }`
  - `innerRect()` — Subtracts padding
  - `overlaps(target: CotomyElement): boolean` — True if the two elements' `rect` values overlap (AABB)
  - `overlapElements: CotomyElement[]` — Returns other CotomyElements (by `data-cotomy-instance`) that overlap this element
- Events
  - Generic: `on(eventOrEvents, handler, options?)`, `off(eventOrEvents, handler?, options?)`, `once(eventOrEvents, handler, options?)`, `trigger(eventOrEvent[, Event])` — `eventOrEvents` accepts either a single event name or an array for batch registration/removal. `trigger` accepts either an event name or a prebuilt `Event`, emits bubbling events by default, and can be customized by passing an `Event`.
  - Delegation: `onSubTree(eventOrEvents, selector, handler, options?)` — `eventOrEvents` can also be an array for listening to multiple delegated events at once.
  - Mouse: `click`, `dblclick`, `mouseover`, `mouseout`, `mousedown`, `mouseup`, `mousemove`, `mouseenter`, `mouseleave`
  - Keyboard: `keydown`, `keyup`, `keypress`
  - Inputs: `change`, `input`
  - Focus: `focus`, `blur`, `focusin`, `focusout`
  - Viewport: `inview`, `outview` (uses `IntersectionObserver`)
  - Layout (custom): `resize`, `scroll`, `changelayout` — requires `listenLayoutEvents()` on the element
  - Move lifecycle: `cotomy:transitstart`, `cotomy:transitend` — emitted automatically by `append`, `prepend`, `insertBefore/After`, `appendTo`, and `prependTo`. While moving, the element (and its descendants) receive a temporary `data-cotomy-moving` attribute so removal observers know the node is still in transit.
  - Removal: `removed` — fired when an element actually leaves the DOM (MutationObserver-backed). Because `cotomy:transitstart`/`transitend` manage the `data-cotomy-moving` flag, `removed` only runs for true detachments, making it safe for cleanup.
  - Registry isolation: イベントレジストリは `data-cotomy-instance`（インスタンスID）単位で管理され、クローンは新しいインスタンスIDを持つため、同じ `scopeId` を共有していてもリスナーが混線しません。
  - File: `filedrop(handler: (files: File[]) => void)`

Example (scoped CSS and events):

```ts
import { CotomyElement } from "cotomy";

const panel = new CotomyElement({
  html: `<div class="panel"><button class="ok">OK</button></div>`,
  css: `
    [root] .panel { padding: 8px; }
    [root] .ok { color: green; }
  `,
});

panel.onSubTree("click", ".ok", () => console.log("clicked!"));
document.body.appendChild(panel.element);
```

## Testing

Scoped CSS sharing/re-hydrationとインスタンス単位のイベント管理は `tests/view.spec.ts` に含まれています。主に確認したい場合は以下のコマンドで個別に実行できます:

```bash
npm test -- --run tests/view.spec.ts -t "constructs from multiple sources and applies scoped css"
npm test -- --run tests/view.spec.ts -t "auto-prefixes [root] when no scope placeholder is present"
npm test -- --run tests/view.spec.ts -t "auto-prefixes every selector without a scope placeholder"
npm test -- --run tests/view.spec.ts -t "scopes nested rules while preserving non-style at-rules"
npm test -- --run tests/view.spec.ts -t "preserves scope ids when cloning, including descendants"
npm test -- --run tests/view.spec.ts -t "regenerates instance ids and lifecycle hooks when cloning"
npm test -- --run tests/view.spec.ts -t "keeps event handlers isolated by instance even when sharing scope"
npm test -- --run tests/view.spec.ts -t "rehydrates scoped css when a clone shares scope after the original was removed"
npm test -- --run tests/view.spec.ts -t "strips moving flags when cloning"
npm test -- --run tests/view.spec.ts -t "throws when cloning an invalidated element"
npm test -- --run tests/view.spec.ts -t "compares document order with comesBefore/comesAfter"
```

普段は `npm test` で全体を実行できます。上記のコマンドでは `[root]` 展開、スコープID共有のクローン挙動、インスタンス単位のイベント隔離、クローン後のスコープCSS再生成、移動フラグの除去、無効化要素のクローン拒否、DOM順序判定などをピンポイントで確認できます。

### CotomyMetaElement

- `CotomyMetaElement.get(name): CotomyMetaElement`
- `content: string` — Reads `content` attribute.

### CotomyWindow

- Singleton
  - `CotomyWindow.instance`
  - `initialized: boolean` — Call `initialize()` once after DOM is ready
  - `initialize(): this`
- DOM helpers
  - `body: CotomyElement`
  - `append(element: CotomyElement | string | { html: string, css?: string }): this`
  - `scrollTo(target, options?: CotomyScrollOptions | Partial<CotomyScrollOptions>): this` — Scrolls to reveal a target (`selector | CotomyElement | HTMLElement`)
  - `moveNext(focused: CotomyElement, shift = false)` — Move focus to next/previous focusable
- Window events
  - `on(eventOrEvents, handler): this` / `off(eventOrEvents, handler?): this` / `trigger(eventOrEvent[, Event]): this` — `eventOrEvents` accepts a single event name or an array. CotomyWindow’s `trigger` accepts an event name or `Event`, bubbles by default, and accepts an `Event` to override the behavior.
  - `load(handler): this` / `ready(handler): this`
  - `resize([handler]): this` / `scroll([handler]): this` / `changeLayout([handler]): this` / `pageshow([handler]): this`
- Window state
  - `scrollTop`, `scrollLeft`, `width`, `height`, `documentWidth`, `documentHeight`
  - `reload(): void` (sets internal `reloading` flag), `reloading: boolean`

Quick start:

```ts
import { CotomyWindow, CotomyElement } from "cotomy";

CotomyWindow.instance.initialize();
CotomyWindow.instance.ready(() => {
  const el = new CotomyElement("<div>Hello</div>");
  CotomyWindow.instance.append(el);
});
```

## Form Reference

The Form layer builds on `CotomyElement` for common form flows.

- `CotomyForm` — Base class with submit lifecycle hooks
- `CotomyQueryForm` — Submits to query string (GET)
- `CotomyApiForm` — Submits via `CotomyApi` (handles `FormData`, errors, events)
- `CotomyEntityApiForm` — REST entity helper with surrogate key support
- `CotomyEntityFillApiForm` — Adds automatic field filling and simple view binding

### CotomyForm (base)

- Construction & basics
  - Extends `CotomyElement` and expects a `<form>` element
  - `initialize(): this` — Wires a `submit` listener that calls `submitAsync()`
  - `initialized: boolean` — Set after `initialize()`
  - `submitAsync(): Promise<void>` — Abstract in base
- Routing & reload
  - `method: string` — Getter that defaults to `get` in base; specialized in subclasses
  - `actionUrl: string` — Getter that defaults to the `action` attribute or current path
  - `reloadAsync(): Promise<void>` — Page reload using `CotomyWindow`
  - `autoReload: boolean` — Backed by `data-cotomy-autoreload` (default true)

### CotomyQueryForm

- Always uses `GET`
- `submitAsync()` merges current query string with form inputs and navigates via `location.href`.

### CotomyApiForm

- API integration
  - `apiClient(): CotomyApi` — Override to inject a client; default creates a new one
  - `actionUrl: string` — Uses `action` attribute
  - `method: string` — Defaults to `post`
  - `formData(): FormData` — Builds from form, converts `datetime-local` to ISO (UTC offset)
  - `submitAsync()` — Calls `submitToApiAsync(formData)`
  - `submitToApiAsync(formData): Promise<CotomyApiResponse>` — Uses `CotomyApi.submitAsync`
- Events
  - `apiFailed(handler)` — Listens to `cotomy:apifailed`
  - `submitFailed(handler)` — Listens to `cotomy:submitfailed`
  - Both events bubble from the form element; payload is `CotomyApiFailedEvent`

### CotomyEntityApiForm

- Surrogate key flow
  - `data-cotomy-entity-key` — Holds the entity identifier if present
  - `data-cotomy-identify` — Defaults to true; when true and `201 Created` is returned, the form extracts the key from `Location` and stores it in `data-cotomy-entity-key`
  - `actionUrl` — Appends the key to the base `action` when present; otherwise normalizes trailing slash for collection URL
  - `method` — `put` when key exists; otherwise `post` (unless `method` attribute is explicitly set)
- `entityKey: string | undefined` — Read-only accessor for the current `data-cotomy-entity-key` value

### CotomyEntityFillApiForm

- Data loading and field filling
  - `initialize()` — Adds default fillers and triggers `loadAsync()` on `CotomyWindow.ready`
  - `reloadAsync()` — Alias to `loadAsync()`
  - `loadAsync(): Promise<CotomyApiResponse>` — Calls `CotomyApi.getAsync` when `canLoad` is true
  - `loadActionUrl: string` — Defaults to `actionUrl`; override or set for custom endpoints
  - `canLoad: boolean` — Defaults to `hasEntityKey`
- Naming & binding
  - `bindNameGenerator(): ICotomyBindNameGenerator` — Defaults to `CotomyViewRenderer.defaultBindNameGenerator` (initial value: `CotomyBracketBindNameGenerator`, `user[name]`)
  - `renderer(): CotomyViewRenderer` — Applies `[data-cotomy-bind]` to view elements
- `filler(type, (input, value))` — Register fillers; defaults provided for `datetime-local`, `checkbox`, `radio`
  - Fills non-array, non-object fields by matching input/select/textarea `name`

#### View binding renderers

`CotomyViewRenderer` includes a few built-in helpers for `[data-cotomy-bindtype]`:

- `mail`, `tel` — Wrap the text value in a corresponding anchor tag.
- `url` — Links HTTP/HTTPS URLs (including relative URLs); other schemes and malformed URLs are displayed as text.
- `number` — Uses `Intl.NumberFormat` with `data-cotomy-locale`/`data-cotomy-currency` inheritance.
  - `data-cotomy-fraction-digits="2"` — Forces fixed fraction digits (sets both `minimumFractionDigits` and `maximumFractionDigits`). Works with or without `data-cotomy-currency` (e.g. `0` → `0.00`).
- `utc` — Treats the value as UTC (or appends `Z` when missing) and formats with `data-cotomy-format` (default `YYYY/MM/DD HH:mm`). By default it renders in local time; set `data-cotomy-timezone` (element or ancestor) to render in a specific IANA timezone.
- `date` — Renders local dates with `data-cotomy-format` (default `YYYY/MM/DD`) when the input is a valid `Date` value. By default it renders in local time; set `data-cotomy-timezone` (element or ancestor) to render in a specific IANA timezone.

`data-cotomy-bindtype` values are matched case-insensitively and surrounding whitespace is ignored. Custom renderers registered through `renderer(type, callback)` are stored with lowercase keys. If you override the protected `renderers` map directly, keys are also matched case-insensitively.

### UTC Renderer

- Supports ISO 8601 offsets (`+09:00`, `-05:00`)
- Explicitly supports `Z` (UTC indicator)
- Offset-less timestamps are treated as UTC (internally appends "Z" before parsing)
- `data-cotomy-timezone` is optional. When omitted, output stays local; when set, output is converted to the specified IANA timezone (supports ancestor inheritance).

Example:

```ts
const view = new CotomyViewRenderer(
  new CotomyElement(document.querySelector("#profile")!)
);

await view.applyAsync(apiResponse); // CotomyApiResponse from CotomyApi, or a plain object payload
// <span data-cotomy-bind="user.birthday" data-cotomy-bindtype="date" data-cotomy-format="MMM D, YYYY"></span>
// → renders localized date text if the API payload contains user.birthday
```

`applyAsync` accepts either a `CotomyApiResponse` from `CotomyApi` or a plain object payload.

#### Array binding

- Both `CotomyViewRenderer.applyAsync` and `CotomyEntityFillApiForm.fillAsync` resolve array elements by index via the active `ICotomyBindNameGenerator` (dot style → `items[0].name`, bracket style → `items[0][name]`).
- Cotomy does **not** create or clone templates for you. Prepare the necessary DOM (e.g., table rows, list items, individual inputs) ahead of time, then call `fillAsync`/`applyAsync` to populate the values.
- Primitive arrays (strings, numbers, booleans, etc.) are treated the same way—have matching `[data-cotomy-bind]`/`name` attributes ready for every index you want to show.
- If you need dynamic row counts, generate the markup yourself before invoking Cotomy; the framework purposely avoids mutating the structure so it does not get in your way.

Example:

```ts
import { CotomyEntityFillApiForm } from "cotomy";

const form = new CotomyEntityFillApiForm(document.querySelector("form")!);
form.initialize();
form.apiFailed(e => console.error("API failed", e.response.status));
form.submitFailed(e => console.warn("Submit failed", e.response.status));
```

To switch the default bind naming style for a page, set it from your page controller:

```ts
import {
  CotomyDotBindNameGenerator,
  CotomyEntityFillApiForm,
  CotomyPageController
} from "cotomy";

CotomyPageController.set(class extends CotomyPageController {
  protected override async initializeAsync(): Promise<void> {
    this.defaultBindNameGenerator = new CotomyDotBindNameGenerator();

    this.setForm(CotomyEntityFillApiForm.byId("profile-form", CotomyEntityFillApiForm)!);
  }
});
```

### Entity API forms

`CotomyEntityApiForm` targets REST endpoints that identify records with a single surrogate key.  
Attach `data-cotomy-entity-key="<id>"` to the form when editing an existing entity; omit the attribute (or leave it empty) to issue a `POST` to the base `action` URL.  
On `201 Created`, the form reads the `Location` header and stores the generated key back into `data-cotomy-entity-key`, enabling subsequent `PUT` submissions.  
Composite or natural keys are no longer supported—migrate any legacy markup that relied on `data-cotomy-keyindex` or multiple key inputs to the new surrogate-key flow.
When you must integrate with endpoints that still expect natural identifiers, subclass `CotomyEntityApiForm`/`CotomyEntityFillApiForm`, override `canLoad` to supply your own load condition, and adjust `loadActionUrl` (plus any submission hooks) to build the appropriate URL fragments.

The core of Cotomy is `CotomyElement`, which is constructed as a wrapper for `Element`.  
By passing HTML and CSS strings to the constructor, it is possible to generate Element designs with a limited scope.

```typescript
    const ce = new CotomyElement({
        html: /* html */`
              <div>
                <p>Text</p>
              </div>
            `,
        css: /* css */`
            [root] {
              display: block;
            }
            [root] > p {
              text-align: center;
            }
          `
    });
```

- `"display HTML in character literals with color coding"` → `"syntax highlighting for embedded HTML"`
- `"generate Element designs with a limited scope"` → `"generate scoped DOM elements with associated styles"`

## Development

Cotomy ships with both ESM (`dist/esm`) and CommonJS (`dist/cjs`) builds, plus generated type definitions in `dist/types`.  
For direct `<script>` usage, browser-ready bundles are available at `dist/browser/cotomy.js` and `dist/browser/cotomy.min.js` (also served via the npm `unpkg` entry).
Include the minified build like so:

```html
<script src="https://unpkg.com/cotomy/dist/browser/cotomy.min.js"></script>
<script>
  const el = new Cotomy.CotomyElement("<div>Hello</div>");
  document.body.appendChild(el.element);
</script>
```

Building from source requires Node.js 22.12.0 or later (TypeScript 7.1 and ts-loader 10).

Run the build to refresh every target bundle:

```bash
npm install
npm run build
```

The Vitest-based test suite can be executed via:

```bash
npx vitest run
```

## License

This project is licensed under the [MIT License](LICENSE).

## Contact

You can reach out to me at: [yshr1920@gmail.com](mailto:yshr1920@gmail.com)  
GitHub repository: [https://github.com/yshr1920/cotomy](https://github.com/yshr1920/cotomy)

## Security and debug logging

Ordinary view bindings and the built-in `mail`, `tel`, and `url` renderers treat
values as text, not HTML. The `url` renderer resolves URLs against the document
base URL and only creates links for HTTP and HTTPS. Relative URLs are supported.
Malformed URLs and other schemes (including `javascript:`, `data:`, `mailto:`,
and custom schemes) are displayed as text. Use the dedicated `mail` and `tel`
renderers for email addresses and phone numbers. Links opened in a new tab use
`rel="noopener noreferrer"`.

The HTML constructor inputs (`new CotomyElement(html)` and `{ html }`) and the
`.html` setter intentionally parse HTML and do not sanitize it. Only pass trusted
HTML or HTML sanitized with a maintained HTML sanitizer. Use `{ tagname: "span",
text: value }` or `.text = value` for untrusted strings. Attribute assignment
prevents HTML attribute injection, but custom renderers must also validate URL
schemes before setting URL attributes. `encodeHtml()` is not a URL validator.

Debugging is disabled when no debug settings are stored. Settings persist in
`localStorage` for the current origin, including in production; there is no
automatic production-environment detection. Standard logs report operations and
HTTP status codes without request URLs, headers, bodies, response text, bound
values, form contents, HTML, or CSS. Response and exception objects still contain
their original data for application error handling; avoid logging those objects
directly when they may contain secrets.

An explicit per-feature `disable(feature)` overrides `enableAll()`.
`clear(feature)` removes that override and restores inheritance from the global
setting. `disableAll()` disables the global setting; explicitly enabled features
remain enabled. To turn off every built-in debug feature:

```ts
CotomyDebugSettings.disableAll();
for (const feature of Object.values(CotomyDebugFeature)) {
    CotomyDebugSettings.disable(feature);
}
```
