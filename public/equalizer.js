/**
 * Mineradio Equalizer — Web Audio API 10-band EQ
 *
 * Usage in renderer:
 *   const eq = new Equalizer(audioElement);
 *   eq.applyPreset('pop');
 *   eq.setBand(3, 2.5);  // boost 1kHz band by 2.5dB
 */
class Equalizer {
  constructor(audioEl) {
    this.audio = audioEl;
    this.ctx = null;
    this.source = null;
    this.bands = [];
    this.filters = [];
    this._connected = false;

    // 10 standard bands
    this.frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
    this.gains = new Array(10).fill(0); // dB

    this.presets = {
      flat:     [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      pop:      [-1, 1, 2, 1, -1, -1, 0, 1, 2, 1],
      rock:     [3, 2, 0, -1, -1, 1, 3, 4, 3, 2],
      jazz:     [2, 1, 1, 0, -1, -1, 0, 1, 1, 2],
      classical:[2, 1, 1, 0, -1, -1, 0, 1, 2, 2],
      vocal:    [-2, -1, 0, 2, 3, 2, 1, 0, -1, -1],
      bass:     [5, 4, 3, 1, 0, 0, 0, 0, 0, 0],
      treble:   [0, 0, 0, 0, 0, 1, 2, 3, 4, 5],
      electronic:[3, 2, 0, -1, -2, 0, 2, 3, 3, 2],
      acoustic: [1, 1, 2, 2, 1, 0, -1, -1, 0, 1],
    };
  }

  connect() {
    if (this._connected) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }

    // Create source from audio element
    try {
      this.source = this.ctx.createMediaElementSource(this.audio);
    } catch (e) {
      console.warn('[EQ] Audio already connected to Web Audio; reusing existing context');
      return;
    }

    // Create 10 peak filters in series
    let prev = this.source;
    for (let i = 0; i < 10; i++) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = this.frequencies[i];
      filter.Q.value = 1.0;
      filter.gain.value = this.gains[i];
      prev.connect(filter);
      prev = filter;
      this.filters.push(filter);
    }
    prev.connect(this.ctx.destination);
    this._connected = true;
  }

  disconnect() {
    if (this.source) {
      try { this.source.disconnect(); } catch (_) {}
      this.source = null;
    }
    this.filters = [];
    this._connected = false;
  }

  reset() {
    this.applyPreset('flat');
  }

  applyPreset(name) {
    const preset = this.presets[name];
    if (!preset) return;
    for (let i = 0; i < 10; i++) {
      this.setBand(i, preset[i]);
    }
  }

  setBand(index, gainDb) {
    if (index < 0 || index >= 10) return;
    this.gains[index] = gainDb;
    if (this.filters[index]) {
      // Smooth transition
      this.filters[index].gain.linearRampToValueAtTime(
        gainDb,
        this.ctx.currentTime + 0.02
      );
    }
  }

  getBands() {
    return this.frequencies.map((f, i) => ({ freq: f, gain: this.gains[i] }));
  }

  getPresets() {
    return Object.keys(this.presets);
  }

  /** Serialize state for saving */
  save() {
    return { gains: [...this.gains], preset: this._activePreset || 'custom' };
  }

  /** Restore from saved state */
  load(state) {
    if (!state) return;
    if (state.preset && state.preset !== 'custom') {
      this.applyPreset(state.preset);
    } else if (state.gains) {
      state.gains.forEach((g, i) => this.setBand(i, g));
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Equalizer;
}
