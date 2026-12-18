# Switch

`ui.switch` applies a compact ON/OFF track to an existing checkbox. Wrap
the checkbox and its visible caption in the same associated label.

```html
<label><input type="checkbox" name="audiograph"> Audiograph</label>
<label><input type="checkbox" name="author" checked disabled> Author attribution</label>
```

```js
const createSwitch = await uiLoader.get("ui.switch");
const control = createSwitch(form.elements.audiograph);
control.input.checked = true;
control.input.disabled = false;
```

The return value exposes `input`, `element` (the label), and `destroy()`.
Call `destroy()` to remove switch presentation. Calling `createSwitch()` on the
same input again returns the current instance.

The native checkbox remains the same DOM element, including its label, name,
value, form association and listeners. CSS follows checked, disabled, hidden,
focus and form reset automatically. Use native change events and properties.
The ON/OFF indicators are decorative so the accessible name stays stable.
Setting `hidden` on the checkbox or label hides the whole switch. Native form
rules still apply to hidden and disabled fields. Use the standard checkbox for
tri-state controls.

The demo at `demos/demo.switch.html` includes enabled and disabled states,
including a checked disabled field. Use the shared theme selector to compare
light and dark. Append `?bundle` to exercise the standalone build.

### Appearance options

Pass options as the second argument on the first call.

```js
createSwitch(input, {
  onLabel: "Live",
  offLabel: "Paused",
  onColors: { track: "#146c43", border: "#198754", text: "#fff", thumb: "#fff" },
  offColors: { track: "#563470", border: "#9361bc", text: "#fff", thumb: "#fff" }
});
createSwitch(otherInput, { showLabels: false });
```

Labels default to ON and OFF. An empty string omits one state label, and
`showLabels: false` uses a thumb-only track. Use short words for narrow layouts.
Each color is optional and accepts a CSS color, including a CSS variable.
Choose text and thumb colors that contrast with each custom track. The checkbox
caption supplies its accessible name in every appearance.
