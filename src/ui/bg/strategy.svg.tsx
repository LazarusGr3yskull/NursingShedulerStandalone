import React, { useEffect, useRef, useState } from 'react';

interface SvgFieldProps {
  opacity?: number;
}

export function SvgField({ opacity = 1.0 }: SvgFieldProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(prev => prev + 0.016); // ~60fps
    }, 16);

    return () => clearInterval(interval);
  }, []);

  // Animated seed values for turbulence
  const seed1 = Math.floor(time * 0.1) % 1000;
  const seed2 = Math.floor(time * 0.15) % 1000;
  const baseFreq1 = 0.02 + Math.sin(time * 0.3) * 0.005;
  const baseFreq2 = 0.03 + Math.cos(time * 0.2) * 0.005;

  return (
    <div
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
    >
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%'
        }}
      >
        <defs>
          {/* Primary turbulence filter */}
          <filter id="quantum-turbulence-1" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              baseFrequency={baseFreq1}
              numOctaves="4"
              seed={seed1}
              type="fractalNoise"
              result="noise1"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise1"
              scale="8"
              result="displaced1"
            />
          </filter>

          {/* Secondary turbulence filter */}
          <filter id="quantum-turbulence-2" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              baseFrequency={baseFreq2}
              numOctaves="3"
              seed={seed2}
              type="fractalNoise"
              result="noise2"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise2"
              scale="4"
              result="displaced2"
            />
          </filter>

          {/* Gradient definitions */}
          <linearGradient id="quantum-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5b0c9a" stopOpacity="0.8" />
            <stop offset="25%" stopColor="#6a0dad" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#8E2DE2" stopOpacity="0.7" />
            <stop offset="75%" stopColor="#b19cd9" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#9d4edd" stopOpacity="0.6" />
          </linearGradient>

          <radialGradient id="quantum-gradient-2" cx="60%" cy="40%" r="50%">
            <stop offset="0%" stopColor="#6a0dad" stopOpacity="0.3" />
            <stop offset="70%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="quantum-gradient-3" cx="80%" cy="70%" r="40%">
            <stop offset="0%" stopColor="#8E2DE2" stopOpacity="0.2" />
            <stop offset="60%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Base gradient background */}
        <rect
          width="100%"
          height="100%"
          fill="url(#quantum-gradient-1)"
          filter="url(#quantum-turbulence-1)"
        />

        {/* Overlay gradients for depth */}
        <rect
          width="100%"
          height="100%"
          fill="url(#quantum-gradient-2)"
          filter="url(#quantum-turbulence-2)"
          opacity="0.6"
        />

        <rect
          width="100%"
          height="100%"
          fill="url(#quantum-gradient-3)"
          opacity="0.4"
        />
      </svg>
    </div>
  );
}



