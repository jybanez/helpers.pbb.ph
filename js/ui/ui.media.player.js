import { createAudioPlayer } from "./ui.audio.player.js?v=0.21.346";
import { createEventBag } from "./ui.events.js";

// Controlled timelines and bound HTML media share the same control implementation.
export function createMediaPlayer(container, data = {}, options = {}) {
  const media = options.mediaElement || null;
  if (media && !["AUDIO", "VIDEO"].includes(media.tagName)) throw new TypeError("mediaElement must be an HTML audio or video element.");
  const events = createEventBag();
  let destroyed = false;
  let pendingPlay = 0;
  let frame = null;
  let currentOptions = { ...options };
  let externalData = { ...data };
  const defaults = { ariaLabel: "Media player", seekLabel: "Seek media", showRestart: true, compact: true, requireDuration: true, seekStepMs: 100 };
  const state = () => ({
    isPlaying: !media.paused && !media.ended,
    currentMs: media.currentTime * 1000,
    durationMs: media.duration * 1000,
    volume: media.volume, muted: media.muted,
    loading: media.readyState === 0 && Boolean(media.currentSrc || media.getAttribute("src") || media.srcObject),
    disabled: Boolean(media.error),
  });
  const boundState = () => { const next = state(); return { ...externalData, ...next, loading: Boolean(externalData.loading || next.loading), disabled: Boolean(externalData.disabled || next.disabled) }; };
  const refresh = () => {
    if (!destroyed && media) player.update(boundState());
  };
  const callbacks = media ? {
    async onTogglePlay(playing) {
      const request = ++pendingPlay;
      if (playing) {
        try { await media.play(); }
        catch (error) { if (!destroyed && request === pendingPlay) throw error; }
      } else media.pause();
      if (destroyed) return;
      refresh();
    },
    onSeek(ms) { media.currentTime = ms / 1000; refresh(); },
    onRestart() { media.currentTime = 0; refresh(); },
    onVolumeChange(volume) { media.volume = volume; refresh(); },
    onMute(muted) { media.muted = muted; refresh(); },
  } : {};
  const player = createAudioPlayer(container, media ? boundState() : data, {
    ...defaults, ...options, className: `ui-media-player ${options.className || ""}`, ...callbacks,
  });
  if (media) {
    for (const name of ["loadedmetadata", "durationchange", "timeupdate", "play", "pause", "ended", "volumechange", "emptied", "loadeddata", "canplay"]) events.on(media, name, refresh);
    events.on(media, "emptied", () => { pendingPlay++; if (frame !== null) cancelAnimationFrame(frame); frame = null; });
    events.on(media, "error", () => {
      refresh();
      player.setError(media.error?.message || "Unable to load media. Check the source and try again.");
      try { Promise.resolve(currentOptions.onError?.(media.error, player.getState())).catch(error => console.error(error)); } catch (error) { console.error(error); }
    });
    const tick = () => { if (destroyed) return; refresh(); frame = requestAnimationFrame(tick); };
    events.on(media, "play", () => { if (frame === null) frame = requestAnimationFrame(tick); });
    const stop = () => { if (frame !== null) cancelAnimationFrame(frame); frame = null; };
    events.on(media, "pause", stop); events.on(media, "ended", stop);
    if (!media.paused) frame = requestAnimationFrame(tick);
  }
  return {
    ...player,
    setPlaying(value) {
      if (destroyed) return;
      return media ? callbacks.onTogglePlay(Boolean(value)) : player.setPlaying(value);
    },
    setCurrent(value) {
      if (destroyed) return;
      return media ? callbacks.onSeek(Math.max(0, Math.min(Number(value) || 0, player.getState().durationMs))) : player.setCurrent(value);
    },
    setDuration(value) {
      if (destroyed) return;
      if (media) throw new Error("Bound media duration is read-only; change the media source instead.");
      player.setDuration(value);
    },
    update(nextData = {}, nextOptions = {}) {
      if (destroyed) return;
      if (Object.hasOwn(nextOptions, "mediaElement") && nextOptions.mediaElement !== media) throw new Error("Destroy and recreate the player to change mediaElement.");
      currentOptions = { ...currentOptions, ...nextOptions };
      externalData = { ...externalData, ...nextData };
      player.update(media ? boundState() : nextData, { ...nextOptions, ...callbacks });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true; pendingPlay++;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null; events.clear(); player.destroy();
      // The media element belongs to the caller. Destroy does not pause or clear it.
    },
  };
}
