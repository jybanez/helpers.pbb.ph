# Mobile brand menu candidate

The 0.21.339 Navbar has a separate hamburger and contained mobile menu; it does
not expose this configuration. This candidate adds opt-in options with unchanged
defaults:

```js
const navbar = createNavbar(host, {}, {
  mobileLayout: 'collapse',
  mobileMenuTrigger: 'brand', // default 'button'
  mobileMenuWidth: 'navbar',  // default 'contained'
  brandText: 'Quotes Library', brandMedia: icon,
  items, // keep Discover first
  actions, // keep Search/avatar mobileCollapse:false
  onNavigate, onAction, onItemMenuSelect, onActionMenuSelect,
});
```

The existing media/name button is the one mobile trigger, with a chevron and
expanded/controls/menu semantics. Desktop brand clicks still call `onNavigate`
with `id:'brand'`; route that to Home. The panel uses the existing item ordering,
callbacks, keyboard navigation and close behavior, anchored below the Navbar and
matching its width. Tall menus scroll within the remaining viewport.

`navbar.getMobileMenuTrigger()` returns the current mobile trigger, or null on
desktop/no menu. Use it instead of `.ui-navbar-mobile-toggle`. `getState()` adds
`mobileMenuOpen`.

```js
const returnTo = navbar.getMobileMenuTrigger();
const closed = await navbar.closeMobileMenu({ restoreFocus: false });
if (!closed) return; // reopened during closing; do not take focus
// Also check the application's own lifetime/context token after the await.
await openAuth(mode, returnTo);
returnTo?.isConnected && returnTo.focus({ preventScroll: true });
```

For Search, capture the actual `.quotes-navbar-search` button, await the same
close call, then open Search with that button as its return target. Keep the
Search modal's own focus restoration. For signed-in avatar action menus keep
`mobileCollapse:false` and the existing account callbacks. For plan-locked mobile
items use the same awaited close before opening the plan dialog; desktop nested
menus retain their own lifecycle. Replace `afterMenuCloses` DOM polling for the
mobile path. Frontend Developer's isolated Quotes check (#24573) found that the
old auth `header.inert` guard prevented focus returning to the newly mounted
Navbar after sign-in. Their tested integration removes that guard after adopting
the awaited close API and resolves the current brand trigger after Navbar
replacement. Retain authorization/context guards and repeat those app checks
against the final reviewed pin before deployment.

Menu `close({restoreFocus:false})` returns a promise and can suppress restoration
even when a close is already pending. It settles true after teardown, false if
reopened. `destroy` settles pending teardown and cancels focus restoration.
Transition and timer teardown finalize once. Closing never steals focus already
moved outside the menu. Navbar rerender/update destroys the old menu; callers
must still check their app context before opening a replacement dialog.

The underlying menu adds `triggerOnClick:false`, `positionAnchor: element` and
`width:'anchor'` for this composition; existing defaults remain unchanged.

Verification: source and standalone mobile brand regression at 375px plus desktop,
existing navbar/menu-focus regressions, UI bundle and registry contracts.
No Quotes app files or deployments are changed by this candidate.
