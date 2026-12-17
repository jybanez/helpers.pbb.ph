# Accordion

Load the component with `await uiLoader.get("ui.accordion")`.

```js
const createAccordion = await uiLoader.get("ui.accordion");
const accordion = createAccordion(host, {
  headingLevel: 3,
  initialOpenId: "text",
  items: [
    { id: "text", label: "Text", summary: "Quote and attribution", content: textFields },
    { id: "video", label: "Video", content: videoFields, hidden: false },
  ],
  onChange(openId) {
    // openId is a string or null.
  },
});
accordion.setHidden("video", cardType !== "video");
accordion.open("text");
```

Each item takes a unique ID, a label, optional summary and hidden state, and an
Element, Text node or DocumentFragment as content. The component mounts the
provided nodes directly. Existing form values and listeners survive closing,
reopening and hiding. Put Upload and other section actions inside the content.
Collapsed content is inert. The owning form still controls whether its fields
are enabled and applicable to submission.

The initial section defaults to none. Only one section is expanded. Enter and
Space activate headers, Tab follows normal focus order, and Arrow Up/Down and
Home/End move between visible headers. Hiding the focused section moves focus to
a visible header or the accordion itself. CSS grid tracks follow the natural
content height and respect the reduced-motion preference.

- `open(id)` opens a visible section and returns success. Unknown or hidden IDs return false.
- `close()` collapses the open section.
- `getOpenId()` returns the open ID or null.
- `setHidden(id, hidden = true)` changes visibility and closes the section if hidden.
- `setSummary(id, text)` changes or clears header summary text.
- `element` references the component root.
- `destroy()` removes the component and its listeners.

The shared demo at `demos/demo.accordion.html` offers narrow and desktop widths.
Append `?bundle` to exercise the standalone build.
