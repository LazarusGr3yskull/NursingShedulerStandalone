import React, { useEffect, useRef, useState } from 'react';

interface Canvas2DFieldProps {
  intensity?: number;
  speed?: number;
  opacity?: number;
}

// Simple Perlin-like noise approximation
function noise2D(x: number, y: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

function fbm2D(x: number, y: number, octaves: number = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  
  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise2D(x * frequency, y * frequency);
    amplitude *= 0.5;
    frequency *= 2;
  }
  
  return value;
}

function hexToRgb(hex: string): [number, number, number] {
  const s = hex.replace('#', '');
  const n = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return [r, g, b];
}

function interpolateColor(t: number, c1: [number, number, number], c2: [number, number, number]): [number, number, number] {
  t = Math.max(0, Math.min(1, t));
  return [
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t
  ];
}

export function Canvas2DField({ intensity = 0.35, speed = 0.3, opacity = 1.0 }: Canvas2DFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(0);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(prev => prev + 0.016 * speed);
    }, 16);

    return () => clearInterval(interval);
  }, [speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.floor(window.innerWidth * dpr * scale);
      const h = Math.floor(window.innerHeight * dpr * scale);
      
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    }

    function render() {
      if (!ctx) return;
      
      const width = canvas.width;
      const height = canvas.height;
      
      // Clear canvas
      ctx.clearRect(0, 0, width, height);
      
      // Create image data for pixel manipulation
      const imageData = ctx.createImageData(width, height);
      const data = imageData.data;
      
      // Color palette
      const c1: [number, number, number] = hexToRgb('#6a0dad');
      const c2: [number, number, number] = hexToRgb('#8E2DE2');
      const c3: [number, number, number] = hexToRgb('#b19cd9');
      
      // Generate noise field
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          
          // Normalize coordinates
          const nx = x / width;
          const ny = y / height;
          
          // Create multiple noise layers
          const noise1 = fbm2D(nx * 3 + time * 0.1, ny * 3 + time * 0.05, 3);
          const noise2 = fbm2D(nx * 6 + time * 0.15, ny * 6 + time * 0.1, 2);
          const noise3 = fbm2D(nx * 12 + time * 0.2, ny * 12 + time * 0.15, 1);
          
          // Combine noise layers
          const combined = (noise1 * 0.5 + noise2 * 0.3 + noise3 * 0.2) * intensity;
          
          // Create color based on noise value
          let t = (combined + 1) * 0.5; // Normalize to 0-1
          t = Math.max(0, Math.min(1, t));
          
          let color: [number, number, number];
          if (t < 0.5) {
            color = interpolateColor(t * 2, c1, c2);
          } else {
            color = interpolateColor((t - 0.5) * 2, c2, c3);
          }
          
          // Add subtle animation
          const anim = Math.sin(time * 2 + nx * 10 + ny * 10) * 0.1;
          const finalT = Math.max(0, Math.min(1, t + anim));
          
          // Apply vignette effect
          const centerX = 0.5;
          const centerY = 0.5;
          const dist = Math.sqrt((nx - centerX) ** 2 + (ny - centerY) ** 2);
          const vignette = Math.max(0, 1 - dist * 1.5);
          
          // Set pixel color
          data[i] = color[0] * vignette;     // R
          data[i + 1] = color[1] * vignette; // G
          data[i + 2] = color[2] * vignette; // B
          data[i + 3] = 255 * opacity;       // A
        }
      }
      
      // Put image data to canvas
      ctx.putImageData(imageData, 0, 0);
      
      raf = requestAnimationFrame(render);
    }

    resize();
    window.addEventListener('resize', resize);
    render();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [time, intensity, opacity, scale]);

  // Performance fallback: reduce scale if FPS is too low
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    
    function measureFPS() {
      frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - lastTime >= 1000) {
        const fps = frameCount;
        frameCount = 0;
        lastTime = currentTime;
        
        if (fps < 30 && scale > 0.5) {
          console.warn(`[BG/canvas2d] Low FPS (${fps}), reducing scale from ${scale} to ${scale * 0.5}`);
          setScale(prev => prev * 0.5);
        }
      }
      
      requestAnimationFrame(measureFPS);
    }
    
    requestAnimationFrame(measureFPS);
  }, [scale]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
        pointerEvents: 'none',
        opacity: Math.max(0, Math.min(1, opacity))
      }}
    />
  );
}




