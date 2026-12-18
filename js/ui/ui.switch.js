const switches = new WeakMap();

/** Add switch presentation to a checkbox that is wrapped by its label. */
export function createSwitch(input, options = {}) {
  if (input?.localName !== "input" || input.type !== "checkbox") {
    throw new TypeError("createSwitch requires a native checkbox input.");
  }
  const existing = switches.get(input);
  if (existing) return existing;

  const label = input.closest("label");
  if (!label || label.control !== input) {
    throw new TypeError("Wrap the checkbox and its caption in the same associated label.");
  }

  const track = input.ownerDocument.createElement("span");
  track.className = "ui-switch-track";
  track.setAttribute("aria-hidden", "true");
  const on = input.ownerDocument.createElement("span");
  on.className = "ui-switch-on";
  on.textContent = options.onLabel ?? "ON";
  const off = input.ownerDocument.createElement("span");
  off.className = "ui-switch-off";
  off.textContent = options.offLabel ?? "OFF";
  if (options.showLabels !== false && (on.textContent || off.textContent)) {
    track.append(on, off);
  } else {
    track.classList.add("ui-switch-track-textless");
  }

  for (const [state, colors] of [["on", options.onColors], ["off", options.offColors]]) {
    for (const part of ["track", "border", "text", "thumb"]) {
      if (typeof colors?.[part] === "string" && colors[part].trim()) {
        track.style.setProperty(`--ui-switch-${state}-${part}`, colors[part]);
      }
    }
  }
  label.classList.add("ui-switch");
  input.classList.add("ui-switch-input");
  label.append(track);

  const api = {
    input,
    element: label,
    destroy() {
      if (switches.get(input) !== api) return;
      track.remove();
      input.classList.remove("ui-switch-input");
      label.classList.remove("ui-switch");
      switches.delete(input);
    },
  };
  switches.set(input, api);
  return api;
}
