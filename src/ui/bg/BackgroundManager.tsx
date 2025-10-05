import React, { useEffect, useState } from 'react';
import { useBgDiagnostics } from './diag';
import { WebGLField } from './strategy.webgl';
import { CssField } from './strategy.css';
import { SvgField } from './strategy.svg';
import { Canvas2DField } from './strategy.canvas2d';
import { DebugBadge } from './DebugBadge';

type Strategy = 'webgl' | 'css' | 'svg' | 'canvas2d' | 'none';

interface BackgroundManagerProps {
  enabled?: boolean;
  intensity?: number;
  speed?: number;
  opacity?: number;
}

export function BackgroundManager({ 
  enabled = true, 
  intensity = 0.35, 
  speed = 0.3, 
  opacity = 1.0 
}: BackgroundManagerProps) {
  const [activeStrategy, setActiveStrategy] = useState<Strategy>('none');
  const [reason, setReason] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const diag = useBgDiagnostics();

  useEffect(() => {
    if (!enabled) {
      setActiveStrategy('none');
      setReason('disabled');
      setIsLoading(false);
      return;
    }

    if (diag.prefersReducedMotion) {
      setActiveStrategy('css');
      setReason('reduced-motion');
      setIsLoading(false);
      return;
    }

    const tryStrategies = async () => {
      console.info('[BG] Starting strategy selection...');
      
      // Strategy 1: WebGL (most beautiful)
      console.info('[BG] Trying WebGL strategy...');
      const webglResult = await diag.tryProbe(
        () => <WebGLField intensity={intensity} speed={speed} opacity={opacity} />,
        5000, // 5 second test
        45   // Min 45 FPS
      );
      
      if (webglResult.ok) {
        setActiveStrategy('webgl');
        setReason('');
        setIsLoading(false);
        console.info('[BG] WebGL strategy selected');
        return;
      }
      
      console.warn(`[BG] WebGL failed: ${webglResult.reason}`);

      // Strategy 2: CSS (reliable fallback)
      console.info('[BG] Trying CSS strategy...');
      const cssResult = await diag.tryProbe(
        () => <CssField opacity={opacity} />,
        3000, // 3 second test
        0    // CSS doesn't need FPS check
      );
      
      if (cssResult.ok) {
        setActiveStrategy('css');
        setReason(`webgl-failed: ${webglResult.reason}`);
        setIsLoading(false);
        console.info('[BG] CSS strategy selected');
        return;
      }
      
      console.warn(`[BG] CSS failed: ${cssResult.reason}`);

      // Strategy 3: SVG (good quality)
      console.info('[BG] Trying SVG strategy...');
      const svgResult = await diag.tryProbe(
        () => <SvgField opacity={opacity} />,
        3000, // 3 second test
        45   // Min 45 FPS
      );
      
      if (svgResult.ok) {
        setActiveStrategy('svg');
        setReason(`css-failed: ${cssResult.reason}`);
        setIsLoading(false);
        console.info('[BG] SVG strategy selected');
        return;
      }
      
      console.warn(`[BG] SVG failed: ${svgResult.reason}`);

      // Strategy 4: Canvas2D (last resort)
      console.info('[BG] Trying Canvas2D strategy...');
      const canvas2dResult = await diag.tryProbe(
        () => <Canvas2DField intensity={intensity} speed={speed} opacity={opacity} />,
        5000, // 5 second test
        45   // Min 45 FPS
      );
      
      if (canvas2dResult.ok) {
        setActiveStrategy('canvas2d');
        setReason(`svg-failed: ${svgResult.reason}`);
        setIsLoading(false);
        console.info('[BG] Canvas2D strategy selected');
        return;
      }
      
      console.warn(`[BG] Canvas2D failed: ${canvas2dResult.reason}`);

      // All strategies failed
      setActiveStrategy('none');
      setReason(`all-failed: webgl=${webglResult.reason}, css=${cssResult.reason}, svg=${svgResult.reason}, canvas2d=${canvas2dResult.reason}`);
      setIsLoading(false);
      console.error('[BG] All strategies failed');
    };

    tryStrategies();
  }, [enabled, intensity, speed, opacity, diag]);

  // Render loading state
  if (isLoading) {
    return (
      <>
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: -1,
          background: 'linear-gradient(135deg, #5b0c9a, #6a0dad, #8E2DE2, #b19cd9)',
          opacity: 0.8
        }} />
        <DebugBadge 
          strategy="loading" 
          fps={0} 
          reason="initializing..." 
        />
      </>
    );
  }

  // Render selected strategy
  return (
    <>
      {activeStrategy === 'webgl' && (
        <WebGLField intensity={intensity} speed={speed} opacity={opacity} />
      )}
      {activeStrategy === 'css' && (
        <CssField opacity={opacity} />
      )}
      {activeStrategy === 'svg' && (
        <SvgField opacity={opacity} />
      )}
      {activeStrategy === 'canvas2d' && (
        <Canvas2DField intensity={intensity} speed={speed} opacity={opacity} />
      )}
      
      <DebugBadge 
        strategy={activeStrategy} 
        fps={diag.lastFps} 
        reason={reason}
        errors={diag.errors}
      />
    </>
  );
}




