// MIT License - anti-slop-ui
// Opt-in (muted by default) Web Audio API micro-interaction synthesizer with ±4% pitch jitter.

/**
 * Generates restrained tactile clicks and hovers with zero external audio assets.
 * Defaults to muted: true to respect browser policies and user focus.
 *
 * @param {object} [options]
 * @param {boolean} [options.muted=true] Must default to true
 * @param {number} [options.volume=0.06] Master gain (0.0 - 0.2 recommended)
 * @returns {{ play: (kind?: 'click'|'hover'|'toggle') => void, setMuted: (m: boolean) => void, isMuted: () => boolean, destroy: () => void }}
 */
export function createMicroAudio(options = {}) {
  const { volume = 0.06 } = options;
  let muted = options.muted !== undefined ? Boolean(options.muted) : true;
  let ctx = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    return ctx;
  }

  function play(kind = 'click') {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime;
    const jitter = 1 + (Math.random() * 0.08 - 0.04); // ±4%
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    if (kind === 'hover') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540 * jitter, now);
      gain.gain.setValueAtTime(volume * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.03);
      return;
    }

    if (kind === 'toggle') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(480 * jitter, now + 0.045);
      gain.gain.setValueAtTime(volume * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    // Default tactile click
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(110 * jitter, now + 0.036);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  return {
    play,
    setMuted(next) {
      muted = Boolean(next);
      if (!muted) ensureContext();
    },
    isMuted() {
      return muted;
    },
    destroy() {
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
