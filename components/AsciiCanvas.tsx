import React, { useRef, useEffect, useState } from 'react';
import { AsciiOptions } from '../types';
import { getAsciiChar } from '../utils/asciiConverter';
import { playStartupSound, playScanSound, startAmbientHum, stopAmbientHum } from '../utils/soundEffects';
import { ScanEye, Camera } from 'lucide-react';

interface AsciiCanvasProps {
  options: AsciiOptions;
  onCapture: (imageData: string) => void;
}

export const AsciiCanvas: React.FC<AsciiCanvasProps> = ({ options, onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);
  const prevFrameRef = useRef<Float32Array | null>(null);
  const animationRef = useRef<number>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    const initCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(e => console.error("Play error:", e));
          playStartupSound();
          startAmbientHum();
        }
      } catch (err) {
        console.error("Camera access error:", err);
        setError("Camera access denied. Please grant permission to continue.");
      }
    };

    initCamera();

    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
      stopAmbientHum();
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (canvasRef.current) {
        const container = canvasRef.current.parentElement;
        if (container) {
          canvasRef.current.width = container.clientWidth;
          canvasRef.current.height = container.clientHeight;
        } else {
          canvasRef.current.width = window.innerWidth;
          canvasRef.current.height = window.innerHeight;
        }
      }
    };
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    prevFrameRef.current = null;
  }, [options.fontSize]);

  useEffect(() => {
    const draw = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const hiddenCanvas = hiddenCanvasRef.current;
      
      if (!video || !canvas || !hiddenCanvas || video.readyState < 2) {
        animationRef.current = requestAnimationFrame(draw);
        return;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      const hiddenCtx = hiddenCanvas.getContext('2d', { willReadFrequently: true });

      if (!ctx || !hiddenCtx) {
        animationRef.current = requestAnimationFrame(draw);
        return;
      }

      const charH = options.fontSize;
      const charW = charH * 0.6;
      const cols = Math.floor(canvas.width / charW);
      const rows = Math.floor(canvas.height / charH);

      if (cols <= 0 || rows <= 0) {
        animationRef.current = requestAnimationFrame(draw);
        return;
      }

      if (hiddenCanvas.width !== cols || hiddenCanvas.height !== rows) {
        hiddenCanvas.width = cols;
        hiddenCanvas.height = rows;
        prevFrameRef.current = null;
      }

      hiddenCtx.save();
      hiddenCtx.translate(cols, 0);
      hiddenCtx.scale(-1, 1);
      hiddenCtx.drawImage(video, 0, 0, cols, rows);
      hiddenCtx.restore();
      
      const frameData = hiddenCtx.getImageData(0, 0, cols, rows);
      const data = frameData.data;
      const totalPixels = data.length;
      
      if (!prevFrameRef.current || prevFrameRef.current.length !== totalPixels) {
        prevFrameRef.current = new Float32Array(totalPixels);
        for (let i = 0; i < totalPixels; i++) prevFrameRef.current[i] = data[i];
      }

      const prev = prevFrameRef.current;
      const smoothing = 0.72;

      for (let i = 0; i < totalPixels; i++) {
        const blended = prev[i] + (data[i] - prev[i]) * (1 - smoothing);
        prev[i] = blended;
        data[i] = blended;
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${options.fontSize}px 'Fira Code', monospace`;
      ctx.textBaseline = 'top';

      const cFactor = (259 * (options.contrast * 255 + 255)) / (255 * (259 - options.contrast * 255));

      if (options.colorMode === 'color') {
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const offset = (y * cols + x) * 4;
            const r = data[offset];
            const g = data[offset + 1];
            const b = data[offset + 2];
            
            let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            lum = cFactor * (lum - 128) + 128;
            lum *= options.brightness;
            lum = Math.max(0, Math.min(255, lum));

            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillText(getAsciiChar(lum, options.density), x * charW, y * charH);
          }
        }
      } else {
        if (options.colorMode === 'matrix') ctx.fillStyle = '#00ff41';
        else if (options.colorMode === 'retro') ctx.fillStyle = '#f0a030';
        else ctx.fillStyle = '#e0e0e0';

        for (let y = 0; y < rows; y++) {
          let line = "";
          for (let x = 0; x < cols; x++) {
            const offset = (y * cols + x) * 4;
            const r = data[offset];
            const g = data[offset + 1];
            const b = data[offset + 2];
            
            let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            lum = cFactor * (lum - 128) + 128;
            lum *= options.brightness;
            lum = Math.max(0, Math.min(255, lum));

            line += getAsciiChar(lum, options.density);
          }
          ctx.fillText(line, 0, y * charH);
        }
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    animationRef.current = requestAnimationFrame(draw);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [options]);

  const handleCaptureClick = () => {
    if (canvasRef.current) {
      playScanSound();
      onCapture(canvasRef.current.toDataURL('image/png'));
    }
  };

  const handleSaveClick = () => {
    if (canvasRef.current) {
      playScanSound();
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const anchor = document.createElement('a');
      anchor.href = dataUrl;
      anchor.download = `ascii_capture_${Date.now()}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }
  };

  return (
    <div className="relative w-full h-full bg-black">
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 text-red-400 z-50">
          <p>{error}</p>
        </div>
      )}
      <video 
        ref={videoRef} 
        className="absolute top-0 left-0 opacity-0 pointer-events-none -z-10 w-1 h-1" 
        playsInline autoPlay muted 
      />
      <canvas ref={hiddenCanvasRef} className="hidden" />
      <canvas ref={canvasRef} className="block w-full h-full" />
      
      <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 flex items-center gap-8 z-40">
        <button 
          onClick={handleSaveClick}
          className="bg-black/60 hover:bg-green-900/80 text-green-400 border border-green-500/50 p-4 rounded-full backdrop-blur-md transition-all active:scale-95 hover:scale-105 hover:shadow-[0_0_15px_rgba(0,255,0,0.3)]"
          title="Save Screenshot"
        >
          <Camera className="w-6 h-6" />
        </button>

        <button 
          onClick={handleCaptureClick}
          className="bg-green-500/20 hover:bg-green-500/40 text-green-300 border border-green-400/50 p-6 rounded-full backdrop-blur-md transition-all active:scale-95 group relative hover:shadow-[0_0_25px_rgba(0,255,0,0.5)]"
          title="Analyze Scene"
        >
          <div className="absolute inset-0 rounded-full border border-green-400 opacity-50 animate-ping"></div>
          <ScanEye className="w-8 h-8" />
        </button>
      </div>
    </div>
  );
};
