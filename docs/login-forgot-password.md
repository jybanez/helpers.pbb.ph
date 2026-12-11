# Login recovery link (compatibility)

For app-owned recovery buttons, use a shared `postContent` action row instead.
See [Preset content rows](preset-content-rows.md). The published link option below
remains supported for existing navigation consumers. No `forgotPassword.onClick`
option is introduced.

`ui.form.modal.login` / `createLoginFormModal` supports an opt-in `forgotPassword`
object. The complete form modal renders a declarative link row immediately after
the password field, outside `.ui-password` and outside the footer. Omitting the
option or setting it to `false` retains the existing login.

```js
const createLogin = await uiLoader.get('ui.form.modal.login');
const login = createLogin({
  renderTarget: 'local',
  forgotPassword: {
    label: 'Forgot password?', // default
    href: '/forgot-password/', // required relative or HTTP(S) URL
    async onActivate({ identifier, identifierField, identifierKind, trigger, form, event }) {
      // Normal activation is intercepted only when this callback is provided.
      // Open the app's canonical recovery modal immediately, then load its data.
      await openRecovery({ email: identifier, returnFocusTo: trigger });
    },
  },
  onSubmit: signIn,
});
login.open();
```

The identifier is read at activation time and follows `fields.identifier`, so a
custom email field name or username login is supported. The callback also receives
`values` and the canonical form action context (`form.modal`, `getValues`,
`setValues`, errors and busy APIs). The triggering DOM anchor is `trigger` (also
`form.trigger`). Keep the login mounted while a recovery modal owns focus if it
must restore focus to this same link; after replacement resolve a new valid target.
Do not log or forward the password from the full form values to recovery services.

Without `onActivate`, the real href navigates normally. With it, unmodified primary
click and keyboard Enter are intercepted. Modified clicks retain native navigation
and do not call the callback. This is not login submission: no required-field
validation or login busy state starts merely from activation. While the callback
promise is pending, duplicate activations are blocked. A thrown/rejected callback
shows canonical form feedback and releases the link; it does not automatically
retry. A busy login also blocks activation. App-owned recovery submissions retain
their own validation, authorization, cancellation and uncertain-outcome handling.

## Local and workspace behavior

The option works in a local login, including same-origin workspace mounting. The
cross-origin delegated form bridge currently has no body-link/DOM callback event
contract. If it would be selected with this option, construction throws an explicit
error before opening a bridge session. Set `renderTarget:'local'` (or
`workspaceBridge:false`) to deliberately render in the app document. The preset
does not silently drop the link, move it to extraActions, or downgrade rendering.
Logins without this option keep their existing delegated behavior.

The underlying form schema also supports `{type:'link',label,href,onActivate}`.
Its callback is `(values, context)`, with `context.trigger` and `context.event`.
Use this complete component API instead of inserting nodes into password controls.

Runnable example: `demos/demo.login.forgot.html` (`?bundle` for standalone).
Regression: `node tests/login.forgot.regression.mjs`.
