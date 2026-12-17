let nextInstance = 0;

/** Mount a single-open accordion around existing content nodes. */
export function createAccordion(host, options = {}) {
  if (!host || host.nodeType !== 1) throw new TypeError("Accordion requires a host element.");
  const doc = host.ownerDocument;
  const prefix = "ui-accordion-" + ++nextInstance;
  const panels = new Map();
  const listeners = new AbortController();
  const root = doc.createElement("div");
  root.className = "ui-accordion";
  root.tabIndex = -1;
  let openId = null;
  let destroyed = false;

  for (const [index, item] of (options.items ?? []).entries()) {
    const id = String(item.id ?? "");
    if (!id.trim() || panels.has(id)) throw new TypeError("Accordion items require unique IDs.");
    if (![1, 3, 11].includes(item.content?.nodeType)) throw new TypeError("Accordion content must be a DOM node.");
    panels.set(id, { item, index });
  }
  for (const [id, panel] of panels) {
    const { item, index } = panel;
    const section = doc.createElement("div");
    section.className = "ui-accordion-section";
    section.hidden = Boolean(item.hidden);
    const level = options.headingLevel ?? 3;
    const heading = doc.createElement(Number.isInteger(level) && level >= 1 && level <= 6 ? "h" + level : "h3");
    heading.className = "ui-accordion-heading";
    const header = doc.createElement("button");
    header.type = "button";
    header.className = "ui-accordion-trigger";
    header.id = prefix + "-header-" + index;
    header.setAttribute("aria-expanded", "false");
    const text = doc.createElement("span");
    text.className = "ui-accordion-text";
    const title = doc.createElement("span");
    title.textContent = item.label ?? id;
    const summary = doc.createElement("span");
    summary.className = "ui-accordion-summary";
    summary.textContent = item.summary ?? "";
    summary.hidden = !summary.textContent;
    text.append(title, summary);
    const chevron = doc.createElement("span");
    chevron.className = "ui-accordion-chevron";
    chevron.setAttribute("aria-hidden", "true");
    header.append(text, chevron);
    heading.append(header);
    const body = doc.createElement("div");
    body.className = "ui-accordion-body";
    body.id = prefix + "-panel-" + index;
    body.setAttribute("role", "region");
    body.setAttribute("aria-labelledby", header.id);
    body.inert = true;
    header.setAttribute("aria-controls", body.id);
    const clip = doc.createElement("div");
    clip.className = "ui-accordion-clip";
    const content = doc.createElement("div");
    content.className = "ui-accordion-content";
    content.append(item.content);
    clip.append(content);
    body.append(clip);
    section.append(heading, body);
    root.append(section);
    Object.assign(panel, { section, header, body, summary });
    header.addEventListener("click", () => setOpen(openId === id ? null : id), { signal: listeners.signal });
    header.addEventListener("keydown", event => navigate(event, header), { signal: listeners.signal });
  }

  function visibleHeaders() {
    return [...panels.values()].filter(panel => !panel.section.hidden).map(panel => panel.header);
  }

  function navigate(event, header) {
    const headers = visibleHeaders();
    const index = headers.indexOf(header);
    let target;
    switch (event.key) {
      case "ArrowDown": target = headers[(index + 1) % headers.length]; break;
      case "ArrowUp": target = headers[(index + headers.length - 1) % headers.length]; break;
      case "Home": target = headers[0]; break;
      case "End": target = headers.at(-1); break;
      default: return;
    }
    event.preventDefault();
    target?.focus();
  }

  function setExpanded(panel, expanded) {
    if (!expanded && panel.body.contains(doc.activeElement)) panel.header.focus();
    panel.header.setAttribute("aria-expanded", String(expanded));
    panel.body.inert = !expanded;
    panel.section.classList.toggle("is-open", expanded);
  }

  function setOpen(id, notify = true) {
    if (destroyed) return false;
    const next = id == null ? null : String(id);
    const target = panels.get(next);
    if (next !== null && (!target || target.section.hidden)) return false;
    if (next === openId) return true;
    const previous = panels.get(openId);
    if (previous) setExpanded(previous, false);
    openId = next;
    if (target) setExpanded(target, true);
    if (notify) options.onChange?.(openId);
    return true;
  }

  setOpen(options.initialOpenId, false);
  host.append(root);
  return {
    element: root,
    open: id => setOpen(id),
    close: () => setOpen(null),
    getOpenId: () => openId,
    setHidden(id, hidden = true) {
      const key = String(id);
      const panel = panels.get(key);
      if (destroyed || !panel) return false;
      const hadFocus = panel.section.contains(doc.activeElement);
      panel.section.hidden = Boolean(hidden);
      if (hidden && hadFocus) (visibleHeaders()[0] ?? root).focus();
      if (hidden && key === openId) setOpen(null);
      return true;
    },
    setSummary(id, value) {
      const panel = panels.get(String(id));
      if (destroyed || !panel) return false;
      panel.summary.textContent = value ?? "";
      panel.summary.hidden = !panel.summary.textContent;
      return true;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      listeners.abort();
      root.remove();
      panels.clear();
    },
  };
}
