import { ReactElement, useEffect, useRef, useState } from 'react';

export interface ProbeResult {
  ok: boolean;
  fps: number;
  reason: string;
}

export function useBgDiagnostics() {
  const [lastFps, setFps] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const prefersReducedMotion = typeof window !== 'undefined' && 
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Console error interceptor
  useEffect(() => {
    const originalError = window.onerror;
    const originalRejection = window.onunhandledrejection;

    window.onerror = (message, source, lineno, colno, error) => {
      const errorMsg = `Error: ${message} at ${source}:${lineno}:${colno}`;
      setErrors(prev => [...prev.slice(-4), errorMsg]);
      console.warn('[BG] Console error:', errorMsg);
      return false;
    };

    window.onunhandledrejection = (event) => {
      const errorMsg = `Unhandled rejection: ${event.reason}`;
      setErrors(prev => [...prev.slice(-4), errorMsg]);
      console.warn('[BG] Unhandled rejection:', errorMsg);
    };

    return () => {
      window.onerror = originalError;
      window.onunhandledrejection = originalRejection;
    };
  }, []);

  async function probeFps(ms: number): Promise<number> {
    let frames = 0;
    const t0 = performance.now();
    
    return new Promise<number>(resolve => {
      function tick() {
        frames++;
        if (performance.now() - t0 >= ms) {
          const fps = frames * 1000 / (performance.now() - t0);
          resolve(fps);
        } else {
          requestAnimationFrame(tick);
        }
      }
      requestAnimationFrame(tick);
    });
  }

  async function tryProbe(
    render: () => ReactElement, 
    duration = 3000, 
    minFps = 0
  ): Promise<ProbeResult> {
    // Create temporary probe container
    let host = document.getElementById('bg-probe');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bg-probe';
      host.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:100px;height:100px;pointer-events:none;';
      document.body.appendChild(host);
    }

    try {
      // Render component temporarily
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(host);
      root.render(render());

      // Wait for component to initialize
      await new Promise(r => setTimeout(r, 100));

      // Measure FPS
      const fps = await probeFps(duration);
      setFps(fps);

      const ok = fps >= minFps;
      const reason = ok ? '' : `fps<${minFps}`;

      // Cleanup
      root.unmount();
      host.remove();

      console.info(`[BG] Probe completed: fps=${fps.toFixed(1)}, min=${minFps}, ok=${ok}`);
      
      return { ok, fps, reason };
    } catch (error) {
      console.error('[BG] Probe failed:', error);
      host.remove();
      return { ok: false, fps: 0, reason: `error: ${error}` };
    }
  }

  return { 
    tryProbe, 
    lastFps, 
    prefersReducedMotion, 
    errors: errors.slice(-3) // Last 3 errors
  };
}




