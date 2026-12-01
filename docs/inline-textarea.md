# Inline textarea editor

`ui.inline.textarea` exports `createInlineTextarea(host, options)`, a preset of the
complete inline editor. It uses the same validation, Save/Cancel, busy/error,
interaction lock, context-generation and focus behavior as `ui.inline.text`.
The verified capability gaps were a first-class multiline surface, configurable
rows, full-width presentation and visible line breaks. No second save path is added.

```js
const create = await uiLoader.get('ui.inline.textarea');
const editor = create(document.querySelector('#details'), {
  label: 'Product details', value: 'First paragraph.\nSecond paragraph.',
  rows: 6, required: true, maxLength: 2000,
  onSave: async (value, { previousValue }) => saveDetails(value, previousValue),
});
```

Use a block host with the desired available width, outside the edit-trigger button.
The component fills that host, including narrow containers. Rows defaults to 6;
positive finite values are rounded down. Existing `ui.inline.text` callers retain
their defaults, and can also use `multiline: true` and `rows`.

The preset always uses a native textarea, including after `update(options)`.
Plain Enter inserts a newline. Ctrl/Command+Enter saves; Escape cancels an idle
edit and returns focus to the view button. IME composition Enter does not save.
Save and Cancel are keyboard-accessible buttons below the field by default;
`actionsPlacement: 'inline'` places them beside it when space permits. Avoid
`overlay` when actions must remain in the editor. View mode preserves newlines.

Validation (`required`, `minLength`, `maxLength`, synchronous `validate`) runs before
busy state and `onSave`. Field-associated errors retain the draft and clear on
editing. Use async `onSave` for server validation and authorization; reject with
an actionable message on failure. Pending saves disable interaction and duplicate
submissions; dismissal by Escape is unavailable during a mutation. A failed save
retains its draft and never retries automatically. The caller owns reconciliation
of uncertain server outcomes before offering an explicit retry. `update` and
`destroy` invalidate late responses; they cannot undo an already-issued mutation.

Instance methods: `edit`, `save`, `cancel`, `update`, `getState`, `getValue`,
`destroy`. `getState` exposes value, draft, state and error.

Runnable example: `demos/demo.inline.textarea.html` (append `?bundle` for standalone).
Regression: `node tests/inline.textarea.regression.mjs`.
