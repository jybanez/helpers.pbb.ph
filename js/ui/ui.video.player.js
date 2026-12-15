import { createMediaPlayer } from "./ui.media.player.js?v=0.21.346";
import { createElement, clearNode } from "./ui.dom.js";

// Complete video component; playback controls and state remain owned by Media Player.
export function createVideoPlayer(container, data = {}, options = {}) {
  if (!container || container.nodeType !== 1) throw new TypeError("Video Player requires a host element.");
  if (options.mediaElement) throw new Error("Video Player owns its video element; use Media Player to bind an external element.");
  let destroyed = false;
  let currentData = { ...data };
  let currentOptions = { ...options };
  const root = createElement("div", { className: `ui-video-player ${options.className || ""}`.trim() });
  const video = createElement("video", { attrs: { playsinline: "", "aria-label": options.videoLabel || "Video preview" } });
  const controls = createElement("div", { className: "ui-video-player-controls" });
  video.controls = false;
  video.preload = options.preload || "metadata";
  if (options.crossOrigin) video.crossOrigin = options.crossOrigin;
  video.muted = Boolean(data.muted);
  if (Number.isFinite(data.volume)) video.volume = Math.min(1, Math.max(0, data.volume));
  root.append(video, controls); clearNode(container); container.append(root);
  const player = createMediaPlayer(controls, { disabled: data.disabled, loading: data.loading }, { ...options, className: "", mediaElement: video });
  function applySource(next) {
    if (Object.hasOwn(next, "poster")) {
      if (next.poster) video.setAttribute("poster", String(next.poster)); else video.removeAttribute("poster");
    }
    if (Object.hasOwn(next, "src") && String(next.src || "") !== (video.getAttribute("src") || "")) {
      video.pause(); player.clearError();
      if (next.src) video.setAttribute("src", String(next.src)); else video.removeAttribute("src");
      video.load(); player.update();
    }
  }
  applySource(currentData);
  return {
    ...player,
    video,
    refs: { ...player.refs, video, container: root, controls },
    update(nextData = {}, nextOptions = {}) {
      if (destroyed) return;
      if (Object.hasOwn(nextOptions, "mediaElement")) throw new Error("Video Player owns its video element; use Media Player to bind an external element.");
      if (Object.hasOwn(nextOptions, "crossOrigin") && nextOptions.crossOrigin !== currentOptions.crossOrigin) throw new Error("Recreate Video Player to change crossOrigin.");
      currentData = { ...currentData, ...nextData }; currentOptions = { ...currentOptions, ...nextOptions };
      if (Object.hasOwn(nextOptions, "videoLabel")) video.setAttribute("aria-label", nextOptions.videoLabel || "Video preview");
      if (Object.hasOwn(nextOptions, "preload")) video.preload = nextOptions.preload || "metadata";
      applySource(nextData);
      if (Object.hasOwn(nextData, "muted")) video.muted = Boolean(nextData.muted);
      if (Number.isFinite(nextData.volume)) video.volume = Math.min(1, Math.max(0, nextData.volume));
      player.update({ ...(Object.hasOwn(nextData, "disabled") ? { disabled: nextData.disabled } : {}), ...(Object.hasOwn(nextData, "loading") ? { loading: nextData.loading } : {}) }, nextOptions);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true; player.destroy(); video.pause(); video.removeAttribute("src"); video.load(); root.remove();
    },
  };
}
