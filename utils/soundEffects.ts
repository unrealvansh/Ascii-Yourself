
const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext);
let ctx: AudioContext | null = null;

const getCtx = () => {
  if (!ctx) ctx = new AudioCtx();
  return ctx;
};

const resumeCtx = async () => {
    const c = getCtx();
    if (c.state === 'suspended') {
        try { await c.resume(); } catch (e) {}
    }
    return c;
};

let ambientState: { osc: OscillatorNode, gain: GainNode, lfo: OscillatorNode } | null = null;

export const startAmbientHum = async () => {
    if (ambientState) return;
    
    try {
        const c = await resumeCtx();
        
        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        const lfoGain = c.createGain();

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        lfo.connect(lfoGain);
        lfoGain.connect(filter.detune);

        osc.type = 'sawtooth';
        osc.frequency.value = 50;

        filter.type = 'lowpass';
        filter.frequency.value = 110;
        filter.Q.value = 5;

        lfo.type = 'sine';
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 280;

        gain.gain.value = 0.025;

        osc.start();
        lfo.start();

        ambientState = { osc, gain, lfo };
    } catch (e) {
        console.error("Ambient audio failed", e);
    }
};

export const stopAmbientHum = () => {
    if (ambientState) {
        const { osc, gain, lfo } = ambientState;
        const c = getCtx();
        const t = c.currentTime;
        
        try {
            gain.gain.setTargetAtTime(0, t, 0.1);
            
            setTimeout(() => {
                osc.stop();
                lfo.stop();
                osc.disconnect();
                lfo.disconnect();
                gain.disconnect();
            }, 200);
        } catch (e) {}
        
        ambientState = null;
    }
};

export const playStartupSound = async () => {
  try {
    const c = await resumeCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.connect(gain);
    gain.connect(c.destination);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(45, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(750, c.currentTime + 0.9);

    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, c.currentTime + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9);

    osc.start();
    osc.stop(c.currentTime + 0.9);
  } catch (e) { console.error(e); }
};

export const playScanSound = async () => {
    try {
        const c = await resumeCtx();
        
        const osc = c.createOscillator();
        const gain = c.createGain();
        const filter = c.createBiquadFilter();

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        osc.type = 'square';
        osc.frequency.setValueAtTime(1100, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(550, c.currentTime + 0.12);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(7000, c.currentTime);

        gain.gain.setValueAtTime(0.04, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.12);

        osc.start();
        osc.stop(c.currentTime + 0.12);
    } catch (e) { console.error(e); }
};

export const playAnalysisStartSound = async () => {
    try {
        const c = await resumeCtx();
        const t = c.currentTime;
        
        for (let i = 0; i < 6; i++) {
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.connect(gain);
            gain.connect(c.destination);
            
            osc.type = 'sine';
            const freq = 500 + Math.random() * 900;
            osc.frequency.setValueAtTime(freq, t + i * 0.07);
            
            gain.gain.setValueAtTime(0.025, t + i * 0.07);
            gain.gain.linearRampToValueAtTime(0, t + i * 0.07 + 0.05);
            
            osc.start(t + i * 0.07);
            osc.stop(t + i * 0.07 + 0.05);
        }
    } catch (e) { console.error(e); }
}

export const playAnalysisCompleteSound = async () => {
    try {
        const c = await resumeCtx();
        const t = c.currentTime;
        
        const notes = [440, 554.37, 659.25, 880]; 
        
        notes.forEach((f, i) => {
            const osc = c.createOscillator();
            const gain = c.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t + i * 0.07);
            
            osc.connect(gain);
            gain.connect(c.destination);
            
            gain.gain.setValueAtTime(0, t + i * 0.07);
            gain.gain.linearRampToValueAtTime(0.04, t + i * 0.07 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.45);
            
            osc.start(t + i * 0.07);
            osc.stop(t + i * 0.07 + 0.45);
        });
    } catch (e) { console.error(e); }
}

export const playButtonSound = async () => {
    try {
        const c = await resumeCtx();
        const osc = c.createOscillator();
        const gain = c.createGain();
        
        osc.connect(gain);
        gain.connect(c.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, c.currentTime + 0.04);
        
        gain.gain.setValueAtTime(0.02, c.currentTime);
        gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.04);
        
        osc.start();
        osc.stop(c.currentTime + 0.04);
    } catch (e) {}
}
