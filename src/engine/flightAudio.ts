import { AIRCRAFT_BY_ID } from '../data/flightCatalog';
import { FreeFlightAircraftId } from '../types/earth';

/**
 * Procedural Web Audio synthesizer for GTAiroplane 6.
 * Zero external audio files; gracefully ignores autoplay blocks.
 */
export class FlightAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private active = false;
  private muted = false;
  private aircraftId: FreeFlightAircraftId = 'cessna';

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.12, this.ctx.currentTime, 0.06);
    }
  }

  private ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return true;
    }
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return false;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.12;
      this.masterGain.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 78;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 39;

      this.engineOsc.connect(filter);
      this.engineSubOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSubOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  public setActive(active: boolean, aircraftId?: FreeFlightAircraftId) {
    this.active = active;
    if (aircraftId) this.aircraftId = aircraftId;
    if (active) {
      if (!this.ensureContext()) return;
      this.applyAircraftVoice(this.aircraftId);
    } else if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  public setAircraft(aircraftId: FreeFlightAircraftId) {
    this.aircraftId = aircraftId;
    if (!this.active || !this.ensureContext()) return;
    this.applyAircraftVoice(aircraftId);
    this.playSwapWhoosh();
  }

  private applyAircraftVoice(aircraftId: FreeFlightAircraftId) {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc) return;
    const spec = AIRCRAFT_BY_ID[aircraftId];
    this.engineOsc.type =
      aircraftId === 'fighter' || aircraftId === 'shuttle'
        ? 'sawtooth'
        : aircraftId === 'helicopter'
          ? 'square'
          : 'triangle';
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(spec.audioBaseHz, t, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(spec.audioBaseHz * 0.5, t, 0.08);
  }

  public updateTelemetry(speedRatio01: number, boosting: boolean) {
    if (!this.active || this.muted || !this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain) {
      return;
    }
    const spec = AIRCRAFT_BY_ID[this.aircraftId];
    const clamped = Math.max(0, Math.min(1.5, speedRatio01));
    const freq = spec.audioBaseHz * (0.75 + clamped * 0.95 + (boosting ? 0.32 : 0));
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.22 + clamped * 0.25 + (boosting ? 0.2 : 0), t, 0.1);
  }

  public playSwapWhoosh() {
    if (this.muted || !this.ensureContext() || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.24);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playDiscoveryChime() {
    if (this.muted || !this.ensureContext() || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const start = this.ctx.currentTime;
    notes.forEach((hz, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = start + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.45, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public dispose() {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
  }
}
