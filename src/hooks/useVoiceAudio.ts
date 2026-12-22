import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
export function useVoiceAudio(listening: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!listening) return;
    if (!navigator.mediaDevices?.getUserMedia) { toast.warning('Microphone waveform is unavailable in this browser.'); return; }
    let closed = false; let stream: MediaStream | undefined; let audio: AudioContext | undefined; let frame = 0;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(async media => {
      if (closed) { media.getTracks().forEach(t => t.stop()); return; }
      stream = media; audio = new AudioContext(); await audio.resume();
      const analyser = audio.createAnalyser(); analyser.fftSize = 256; audio.createMediaStreamSource(media).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        if (closed) return; const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
        if (canvas && ctx) { analyser.getByteTimeDomainData(data); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.strokeStyle = getComputedStyle(canvas).color; ctx.lineWidth = 2; ctx.beginPath(); data.forEach((v,i) => { const x=i/data.length*canvas.width,y=v/255*canvas.height; if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }); ctx.stroke(); }
        frame = requestAnimationFrame(draw);
      }; draw();
    }).catch(() => toast.warning('Microphone waveform is unavailable.'));
    return () => { closed = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()); void audio?.close(); };
  }, [listening]);
  return canvasRef;
}
export function useAlertAudio() {
  const context = useRef<AudioContext>();
  useEffect(() => () => { void context.current?.close(); }, []);
  return {
    enable: async () => { context.current ??= new AudioContext(); await context.current.resume(); },
    play: () => { const audio = context.current; if (!audio || audio.state !== 'running') return; const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.frequency.setValueAtTime(880,audio.currentTime); gain.gain.setValueAtTime(0.07,audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.35); oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime+0.35); },
  };
}
