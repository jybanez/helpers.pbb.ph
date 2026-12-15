# Shared media playback controls

`ui.media.player` exports `createMediaPlayer(host, data, options)` and uses the
existing Audio Player renderer. It owns controls, not the app's preview engine.
All positions and durations are **milliseconds**; volume is a number from 0 to 1.

```js
const create = await uiLoader.get('ui.media.player');
const player = create(host, {
  isPlaying: false, currentMs: 0, durationMs: 30000,
  volume: 1, muted: false, loading: false, disabled: false,
}, {
  showVolume: true, // optional; false by default
  onTogglePlay: playing => preview.setPlaying(playing),
  onSeek: (ms, { eventName, state }) => preview.seek(ms),
  onRestart: () => preview.seek(0),
  onVolumeChange: volume => preview.setListeningVolume(volume),
  onMute: muted => preview.setListeningMuted(muted),
});
// Feed authoritative preview state after commands and on timeline updates.
player.update({ currentMs, durationMs, isPlaying, volume, muted });
```

Controlled mode invokes callbacks without optimistically changing playback state.
The caller handles video/audio synchronization, offsets, graphs and engine errors.
Preview listening volume must be separate from export/track mix levels. A control
callback can return a promise: rejection becomes visible status feedback, is sent
to optional `onError(error,state)`, and is never automatically retried. Use
`clearError()` after explicit recovery. No callback means no engine action.
Restart calls onRestart, or falls back to onSeek(0,{eventName:'restart',state});
it does not imply playing. Seek input/change events carry eventName; the app should
apply absolute positions idempotently since both may occur for a drag.

Play/Pause, Restart, seek, elapsed/total time and optional mute/volume share one
state contract. Defaults: compact=true, showRestart=true, showVolume=false,
seekStepMs=100, keyboardSeekMs=5000, ariaLabel='Media player', seekLabel='Seek media'.
Arrows seek five seconds; Home/End choose start/end. Native buttons support Enter
and Space. Native volume arrows use 0.01 increments. Accessible names, pressed
states and value text are included. Controls wrap at narrow widths.

Nonfinite, zero or negative duration is treated as unavailable. Playback/seek and
volume controls are disabled until a finite positive duration is supplied; loading
also shows busy feedback. `disabled:true` blocks commands. Positions and volume
are clamped. `update(data,options)` updates state/options without rebuilding the
controls. `setPlaying`, `setCurrent`, `setDuration`, `getState`, `clearError`,
`setError`, `refs` and idempotent `destroy` are available. Updates after destroy
are ignored. The app remains responsible for cancelling its own engine work.

## HTML media binding

```js
const player = create(host, {}, { mediaElement: video, showVolume: true });
```

Pass an HTML video or audio element. The adapter supplies the same renderer with
state and command callbacks, converts seconds to milliseconds, reads metadata,
play/pause/ended/time/volume events, and samples playback positions while playing.
Adapter command callbacks own play/pause/seek/restart/volume/mute in this mode;
use controlled mode when the app must handle those commands itself. Native play
rejections (including autoplay restrictions) and media errors stay visible.
No autoplay, fallback source or replay is attempted. Bound media is authoritative
when update is called; setDuration is read-only and throws. setCurrent uses ms,
and setPlaying returns the media play promise (callers must handle rejection).

Destroy removes listeners/animation frames and ignores late play results; it does
not pause, remove or clear the caller's media element. Destroy/recreate to bind a
different element. The caller owns source changes, policy/CORS restrictions,
explicit retry and the lifetime of playback after the controls are destroyed.

## Audio Player compatibility

`ui.audio.player` / createAudioPlayer keeps its original signature, setters,
actions and callback arguments. Restart and volume are opt-in there, its layout
and default 10ms native seek step remain. The new media entry enables the extra
controls/defaults without replacing the audio implementation.

Demo: demos/demo.media.player.html (`?bundle` for standalone), real HTML video
and a simulated canvas timeline. Test: node tests/media.player.regression.mjs.

## Complete Video Player

`ui.video.player` / `createVideoPlayer(host,data,options)` extends the Media Player
with an owned video element and the same millisecond state, commands and controls.

```js
const createVideo = await uiLoader.get('ui.video.player');
const player = createVideo(host, { src: '/preview.webm', poster: '/poster.jpg', muted: true }, {
  showVolume: true, videoLabel: 'Quote video preview', preload: 'metadata',
});
player.update({ src: '/next.webm', poster: '', volume: 0.5 });
```

No autoplay or native duplicate controls. `playsInline` is enabled. Source changes
pause the old video, clear its feedback, load the new source and show the shared
loading/unavailable/error state. No source substitution or automatic replay occurs.
Data updates accept src, poster, volume, muted, disabled and loading. Playback state
is authoritative from the owned element (`player.video` / `refs.video`); timeline
setters are the same as bound Media Player. The `crossOrigin` option is set before
loading and requires recreation to change. An external mediaElement is not allowed;
use ui.media.player for that case. The caller may attach caption tracks to video.

Destroy pauses playback, removes its source, calls load to release resources,
detaches the component, and removes all shared controls/listeners/frames. Updates
after destruction are ignored. This differs from external Media Player binding,
which leaves the caller's media element playing and intact.

The bundled demo/test clip samples/media/player-demo.webm is generated testsrc2
(320x180, 15fps, 3 seconds, VP8, no audio); it contains no user media. Reproduce with:
`ffmpeg -f lavfi -i testsrc2=size=320x180:rate=15 -t 3 -c:v libvpx -b:v 150k -an player-demo.webm`.
