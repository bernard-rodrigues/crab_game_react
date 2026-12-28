/**
 * Small, soft UI sounds made with FM synthesis (Web Audio, no files).
 *
 * Each sound is a few FM "voices": one sine wave (the modulator) wobbles the
 * pitch of another (the carrier). The modulation index sets how bright the
 * tone is; it decays faster than the volume, so every note starts with a
 * little definition and settles into a round, warm tail.
 *
 * Three ingredients keep them soft and modern rather than raw:
 * - low modulator ratios (1–2), so tones are warm instead of metallic;
 * - pairs of slightly detuned voices (a gentle chorus) on melodic notes;
 * - a short, dark reverb shared by every sound, mixed in per sound.
 * A low-pass filter and a limiter on the master bus finish the job.
 *
 * Notes come from C major (mostly pentatonic), so overlapping sounds never
 * clash.
 */

export type SoundName =
    | "menu"     // main menu appears
    | "click"    // menu / control buttons
    | "page"     // tutorial step changes
    | "pop"      // a piece pops onto the board while it is being set up
    | "start"    // a match begins
    | "select"   // a piece is picked up
    | "move"     // a piece lands
    | "victory"  // a line of four
    | "defeat"   // the CPU beat the player
    | "modal";   // a message card slides in

interface Voice {
    /** Carrier frequency in Hz. */
    freq: number;
    /** Modulator frequency as a multiple of the carrier: 1 warm, 2 rounder/hollow. */
    ratio: number;
    /** Modulation index at the start of the note (brightness). */
    index: number;
    /** Index left at the end, as a fraction of the start. */
    indexEnd?: number;
    /** Start offset in seconds, for arpeggios. */
    at?: number;
    attack?: number;
    /** Time from peak to silence, in seconds. */
    decay: number;
    /** Peak level, 0–1. */
    gain: number;
    /** Fine detune in cents (pairs of ± voices make a chorus). */
    detune?: number;
    /** Pitch slides to freq × glide over glideTime. */
    glide?: number;
    glideTime?: number;
}

interface Recipe {
    voices: Voice[];
    /** How much of the sound goes to the shared reverb, 0–1. */
    reverb: number;
}

const NOTE = {
    C4: 261.63, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5,
};

// Clean pluck: a quick touch of brightness, then a pure, round tail.
const pluck = (freq: number, at: number, gain: number, decay: number): Voice =>
    ({ freq, at, gain, decay, ratio: 1, index: 0.7, indexEnd: 0.05, attack: 0.004 });

// The same note twice, a few cents apart: wider and softer than one voice.
const chorus = (voice: Voice, cents = 6): Voice[] => [
    { ...voice, detune: -cents, gain: voice.gain * 0.6 },
    { ...voice, detune: cents, gain: voice.gain * 0.6 },
];

// Pad: slow swell, very little brightness, long release.
const pad = (freq: number, at: number, gain: number, decay = 1.4): Voice[] =>
    chorus({ freq, at, gain, decay, ratio: 1, index: 0.35, indexEnd: 0.3, attack: 0.22 }, 5);

const RECIPES: Record<SoundName, (player?: number) => Recipe> = {
    // A soft chord swelling in under the cards, voiced from the bottom up.
    menu: () => ({
        reverb: 0.4,
        voices: [
            ...pad(NOTE.C4, 0.02, 0.06),
            ...pad(NOTE.G4, 0.07, 0.05),
            ...pad(NOTE.C5, 0.12, 0.04),
            ...pad(NOTE.E5, 0.17, 0.035, 1.6),
        ],
    }),

    // Cousin of "page": same shape a fourth lower, with a touch of the
    // second harmonic (ratio 2), so it sounds rounder and a bit firmer.
    click: () => ({
        reverb: 0,
        voices: [
            { freq: NOTE.E5, ratio: 2, index: 0.35, indexEnd: 0.1, attack: 0.003, decay: 0.09, gain: 0.24, glide: 1.08, glideTime: 0.04 },
        ],
    }),

    // Light, airy tick for turning a tutorial card.
    page: () => ({
        reverb: 0,
        voices: [
            { freq: NOTE.A5, ratio: 1, index: 0.5, indexEnd: 0.1, attack: 0.003, decay: 0.09, gain: 0.2, glide: 1.12, glideTime: 0.04 },
        ],
    }),

    // A little bubble: a quick upward chirp at a random pentatonic pitch,
    // so a run of pops sounds playful but still musical.
    pop: () => {
        const scale = [NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6];
        const freq = scale[Math.floor(Math.random() * scale.length)];
        return {
            reverb: 0.15,
            voices: [
                { freq, ratio: 1, index: 0.3, indexEnd: 0.05, attack: 0.002, decay: 0.09, gain: 0.2, glide: 1.45, glideTime: 0.03 },
            ],
        };
    },

    // Rising C-major arpeggio of soft plucks: the board is set, play begins.
    start: () => ({
        reverb: 0.3,
        voices: [
            ...chorus(pluck(NOTE.C4, 0.1, 0.1, 0.45)),
            ...chorus(pluck(NOTE.E4, 0.19, 0.095, 0.45)),
            ...chorus(pluck(NOTE.G4, 0.28, 0.095, 0.45)),
            ...chorus(pluck(NOTE.C5, 0.37, 0.09, 0.9)),
        ],
    }),

    // Short, clean pluck with a faint octave on top for definition.
    // Blue a bit higher than red.
    select: (player) => {
        const freq = player === 2 ? NOTE.A4 : NOTE.C5;
        return {
            reverb: 0.18,
            voices: [
                { ...pluck(freq, 0, 0.2, 0.16), index: 0.6 },
                { ...pluck(freq * 2, 0, 0.05, 0.07), index: 0.3 },
            ],
        };
    },

    // A soft, weighted tap: the body settles a little in pitch as it lands,
    // and a very short transient on top gives it contact.
    move: (player) => {
        const freq = player === 2 ? 294 : NOTE.F4;
        return {
            reverb: 0.22,
            voices: [
                { freq, ratio: 1, index: 0.8, indexEnd: 0.05, attack: 0.003, decay: 0.2, gain: 0.26, glide: 0.94, glideTime: 0.08 },
                { freq: freq * 3, ratio: 1, index: 0.4, indexEnd: 0.1, attack: 0.001, decay: 0.03, gain: 0.05 },
            ],
        };
    },

    // Pluck arpeggio up to the octave, landing on a warm pad chord.
    victory: () => ({
        reverb: 0.4,
        voices: [
            ...chorus(pluck(NOTE.C5, 0, 0.11, 0.6)),
            ...chorus(pluck(NOTE.E5, 0.1, 0.1, 0.6)),
            ...chorus(pluck(NOTE.G5, 0.2, 0.1, 0.7)),
            ...chorus(pluck(NOTE.C6, 0.32, 0.09, 1.2)),
            ...pad(NOTE.C4, 0.3, 0.06, 1.8),
            ...pad(NOTE.E4, 0.3, 0.045, 1.8),
            ...pad(NOTE.G4, 0.3, 0.045, 1.8),
        ],
    }),

    // Gentle descending "aww", no buzzer.
    defeat: () => ({
        reverb: 0.35,
        voices: [
            ...chorus(pluck(NOTE.G4, 0, 0.085, 0.55)),
            ...chorus(pluck(NOTE.E4, 0.16, 0.085, 0.55)),
            ...chorus(pluck(NOTE.C4, 0.32, 0.085, 1.0)),
            ...pad(NOTE.C4, 0.32, 0.04, 1.4),
        ],
    }),

    // Two soft notes stepping down, as the card slides down.
    modal: () => ({
        reverb: 0.3,
        voices: [
            ...chorus(pluck(NOTE.E5, 0, 0.1, 0.35)),
            ...chorus(pluck(NOTE.B4, 0.07, 0.1, 0.55)),
        ],
    }),
};

const MASTER_GAIN = 0.8;
const LOWPASS_HZ = 4200;
const REVERB_SECONDS = 1.4;
const REVERB_RETURN = 0.55;

export interface SoundOutput {
    /** Master volume; everything passes through it. */
    dry: GainNode;
    reverb: AudioNode;
}

// A short, dark, slightly diffuse room: stereo noise, smoothed so the tail
// has no hiss, fading out exponentially. Seeded, so it is the same each time.
const createImpulse = (ctx: BaseAudioContext) => {
    const length = Math.floor(ctx.sampleRate * REVERB_SECONDS);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    let seed = 0x2f6e2b1;
    const random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const preDelay = Math.floor(ctx.sampleRate * 0.012);

    for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        let smoothed = 0;
        for (let i = preDelay; i < length; i++) {
            smoothed += 0.35 * ((random() * 2 - 1) - smoothed);
            data[i] = smoothed * Math.exp(-4.5 * (i / length) * REVERB_SECONDS);
        }
    }
    return impulse;
};

/**
 * Builds the shared output: dry and reverb buses → volume → low-pass →
 * gentle limiter → destination.
 */
export const createOutput = (ctx: BaseAudioContext, destination: AudioNode): SoundOutput => {
    const master = ctx.createGain();
    master.gain.value = MASTER_GAIN;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = LOWPASS_HZ;
    lowpass.Q.value = 0.5;

    // Catches the rare moment several sounds overlap, so nothing clips.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 12;
    limiter.ratio.value = 4;

    master.connect(lowpass).connect(limiter).connect(destination);

    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulse(ctx);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = REVERB_RETURN;
    convolver.connect(reverbReturn).connect(master);

    return { dry: master, reverb: convolver };
};

const playVoice = (ctx: BaseAudioContext, output: SoundOutput, reverb: number, startTime: number, voice: Voice) => {
    const t = startTime + (voice.at ?? 0);
    const attack = voice.attack ?? 0.005;
    const end = t + attack + voice.decay;
    const modFreq = voice.freq * voice.ratio;

    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    carrier.frequency.setValueAtTime(voice.freq, t);
    modulator.frequency.setValueAtTime(modFreq, t);
    if (voice.detune) {
        carrier.detune.value = voice.detune;
        modulator.detune.value = voice.detune;
    }

    if (voice.glide) {
        const glideEnd = t + (voice.glideTime ?? 0.08);
        carrier.frequency.exponentialRampToValueAtTime(voice.freq * voice.glide, glideEnd);
        modulator.frequency.exponentialRampToValueAtTime(modFreq * voice.glide, glideEnd);
    }

    // Frequency deviation = index × modulator frequency.
    const peakDeviation = voice.index * modFreq;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(peakDeviation, t);
    depth.gain.exponentialRampToValueAtTime(Math.max(peakDeviation * (voice.indexEnd ?? 0.1), 0.01), end);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(voice.gain, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);

    modulator.connect(depth).connect(carrier.frequency);
    carrier.connect(amp).connect(output.dry);

    if (reverb > 0) {
        const send = ctx.createGain();
        send.gain.value = reverb;
        amp.connect(send).connect(output.reverb);
    }

    carrier.start(t);
    modulator.start(t);
    carrier.stop(end + 0.05);
    modulator.stop(end + 0.05);
};

/** Schedules a sound on any context. Also used to render previews offline. */
export const renderSound = (
    ctx: BaseAudioContext,
    output: SoundOutput,
    name: SoundName,
    startTime: number,
    player?: number,
) => {
    const recipe = RECIPES[name](player);
    for (const voice of recipe.voices) playVoice(ctx, output, recipe.reverb, startTime, voice);
};

let context: AudioContext | null = null;
let output: SoundOutput | null = null;
const lastPlayed = new Map<SoundName, number>();

// The player's mute choice is remembered between visits. Storage can be
// unavailable (private mode, blocked cookies); then it lasts the session.
const MUTED_KEY = "crab-game:muted";
const readMuted = () => {
    try { return localStorage.getItem(MUTED_KEY) === "1"; } catch { return false; }
};
let muted = readMuted();

export const isMuted = () => muted;

export const setMuted = (value: boolean) => {
    muted = value;
    try { localStorage.setItem(MUTED_KEY, value ? "1" : "0"); } catch { /* session only */ }

    // Fade the master quickly instead of cutting it, so a sound that is
    // still ringing stops without a click.
    if (context && output) {
        output.dry.gain.setTargetAtTime(value ? 0 : MASTER_GAIN, context.currentTime, 0.015);
    }
};

// The same sound twice within this window is one event (for example a
// React StrictMode double effect in development).
const DEDUPE_MS = 60;

// Browsers only allow audio after a user gesture, so the context is created
// (or resumed) on the first tap or key press. Anything played before that is
// silently skipped.
const unlock = () => {
    if (!context) {
        const AudioContextClass = window.AudioContext
            ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        context = new AudioContextClass();
        output = createOutput(context, context.destination);
        if (muted) output.dry.gain.value = 0;
    }
    if (context.state === "suspended") void context.resume();
};

/** Call once at startup. Listens for the gesture that unlocks audio. */
export const initSound = () => {
    for (const type of ["pointerdown", "keydown", "touchend"]) {
        window.addEventListener(type, unlock, { capture: true, passive: true });
    }
};

/** Plays a sound now. `player` tints piece sounds (1 blue, 2 red). */
export const playSound = (name: SoundName, player?: number) => {
    if (muted || !context || !output || context.state === "closed") return;

    const now = performance.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < DEDUPE_MS) return;
    lastPlayed.set(name, now);

    renderSound(context, output, name, context.currentTime + 0.01, player);
};
