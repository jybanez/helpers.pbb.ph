# Preset content rows

All six form presets (`login`, `reauth`, `status`, `reason`, `account`, and
`change.password`) accept `preContent` and `postContent`. Both are arrays of rows;
each row is an array of items from the complete form modal's shared schema.
Rendering order is preContent, all preset rows, postContent, then the footer.
Omitting them or passing empty arrays preserves the existing preset.
Account `extraRows` remain part of its preset content, before postContent.

```js
const createLogin = await uiLoader.get('ui.form.modal.login');
const login = createLogin({
  renderTarget: 'local',
  preContent: [[{ type: 'text', content: 'Welcome back.' }]],
  postContent: [[{
    type: 'action',
    label: 'Forgot password?',
    onClick(values, { trigger }) {
      // Open the canonical recovery modal immediately, then load any data.
      openRecovery({ email: values.email, returnFocusTo: trigger });
    },
  }]],
  onSubmit: signIn,
});
login.open();
```

Use your configured identifier field name when reading `values`; this is the
same values object used by the form, not a login-specific callback payload.
Actions receive `(values, context)` with live values, `context.trigger` (the real
button), `context.event`, and the canonical form context/value/error/busy APIs.
A body action is a real `type="button"`; click, Enter and Space activate it without
login validation, submission or automatic login busy state. Pending callbacks
suppress duplicate activation. Callback errors appear as canonical form feedback;
there is no automatic retry. Busy or schema-disabled actions cannot activate.
Keep the login mounted until recovery closes and restore focus to its trigger.
Do not forward the password or full values to recovery services.

Text, fields, alerts, dividers, displays, branding, links and actions use the
same renderer as ordinary `rows`. Added fields participate in values, validation,
conditional visibility (`visibleWhen`), mode rules, errors and busy state. Use
unique names so extension fields do not replace preset fields. Submission retains
validation-before-busy, authorization and uncertain-outcome handling.

`modal.update({preContent, postContent})` replaces the supplied extension arrays;
omitted arrays retain their previous values. Preset rows and field drafts stay
under the complete form's normal update behavior.

## DOM content

```js
postContent: [
  [{ type: 'dom', content: myNode }],
  [{ type: 'dom', render(context) {
    const component = createCustomContent();
    return { node: component.element, destroy: () => component.destroy() };
  } }],
]
```

DOM rows accept an Element, Text node or DocumentFragment. A synchronous `render`
may return a node or `{node, destroy}`. The renderer gets `getValues`, `setValues`,
`getState` and a live `modal` getter (null until construction finishes). It must
not initiate requests that delay opening the modal. Return visible loading content
and initialize it after opening where needed.

Nodes are mounted directly, never cloned or interpreted as HTML strings. They are
removed when their rows are replaced, hidden, rerendered, or the form is destroyed.
A returned `destroy` callback runs once for each rendered instance before removal.
Render functions must provide a usable node each time they are called. A directly
supplied DocumentFragment is consumed on insertion; use `render` to produce a new
fragment for each render. Do not reuse a node simultaneously in different modals.
The app owns custom listeners, external subscriptions and any custom validation;
prefer schema fields for controls needing built-in validation/value handling.

## Workspace behavior

Extension rows support explicit local and same-origin mounting. Cross-origin
preset delegation currently has no extension-row/DOM callback contract. Nonempty
preContent/postContent throws an actionable construction error if delegation
would otherwise be selected. Set `renderTarget:'local'` or `workspaceBridge:false`
deliberately. Extensions are never silently dropped or moved to the footer.
Existing presets without extensions retain their bridge behavior.

Demo: `demos/demo.login.forgot.html` (`?bundle` for standalone).
Regression: `node tests/login.forgot.regression.mjs` (all six presets plus recovery).
