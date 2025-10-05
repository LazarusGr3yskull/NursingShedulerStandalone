import React, { useEffect } from 'react';

interface CssFieldProps {
  opacity?: number;
}

export function CssField({ opacity = 1.0 }: CssFieldProps) {
  useEffect(() => {
    // Inject CSS styles
    const styleId = 'quantum-field-css';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .quantum-field-css {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: -1;
        pointer-events: none;
        background:
          radial-gradient(900px 600px at 60% 40%, rgba(106,13,173,0.08), transparent 60%),
          radial-gradient(600px 400px at 80% 70%, rgba(142,45,226,0.06), transparent 60%),
          linear-gradient(120deg, #5b0c9a, #6a0dad, #8E2DE2, #b19cd9);
        background-size: 200% 200%, 200% 200%, 200% 200%;
        animation: quantum-pan 56s linear infinite, quantum-twinkle 16s ease-in-out infinite;
        filter: saturate(1.04) brightness(1.02);
      }

      @keyframes quantum-pan {
        0% { background-position: 0% 50%, 100% 50%, 0% 50%; }
        25% { background-position: 50% 30%, 50% 70%, 25% 50%; }
        50% { background-position: 100% 50%, 0% 50%, 50% 50%; }
        75% { background-position: 50% 70%, 50% 30%, 75% 50%; }
        100% { background-position: 0% 50%, 100% 50%, 100% 50%; }
      }

      @keyframes quantum-twinkle {
        0%, 100% { 
          opacity: 0.95; 
          filter: saturate(1.03) brightness(1.02) hue-rotate(0deg); 
        }
        25% { 
          opacity: 0.98; 
          filter: saturate(1.05) brightness(1.04) hue-rotate(2deg); 
        }
        50% { 
          opacity: 1.0; 
          filter: saturate(1.08) brightness(1.06) hue-rotate(4deg); 
        }
        75% { 
          opacity: 0.98; 
          filter: saturate(1.05) brightness(1.04) hue-rotate(2deg); 
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .quantum-field-css {
          animation: none;
          filter: saturate(1.04) brightness(1.02);
          opacity: 0.9;
        }
      }

      @media (max-width: 768px) {
        .quantum-field-css {
          background-size: 150% 150%, 150% 150%, 150% 150%;
          animation-duration: 40s, 12s;
        }
      }
    `;
    
    document.head.appendChild(style);
    console.info('[BG/css] Styles injected');

    return () => {
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  return (
    <div
      className="quantum-field-css"
      style={{
        opacity: Math.max(0, Math.min(1, opacity))
      }}
    />
  );
}



