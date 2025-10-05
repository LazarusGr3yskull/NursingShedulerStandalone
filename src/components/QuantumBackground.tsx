import React from 'react';

interface QuantumBackgroundProps {
  enabled?: boolean;
}

export default function QuantumBackground({ enabled = true }: QuantumBackgroundProps) {
  if (!enabled) return null;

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
        background: `
          radial-gradient(800px 500px at 50% 30%, rgba(106,13,173,0.15), transparent 70%),
          radial-gradient(600px 400px at 80% 70%, rgba(142,45,226,0.1), transparent 60%),
          linear-gradient(135deg, #5b0c9a 0%, #6a0dad 25%, #8E2DE2 50%, #b19cd9 75%, #9d4edd 100%)
        `,
        backgroundSize: '200% 200%, 200% 200%, 200% 200%',
        animation: 'quantum-drift 20s ease-in-out infinite, quantum-pulse 8s ease-in-out infinite',
        filter: 'saturate(1.1) brightness(1.05)',
        opacity: 0.8
      }}
    />
  );
}

// CSS-Animationen direkt in der Komponente
const style = document.createElement('style');
style.textContent = `
  @keyframes quantum-drift {
    0%, 100% { 
      background-position: 0% 50%, 100% 50%, 0% 50%;
      filter: saturate(1.1) brightness(1.05) hue-rotate(0deg);
    }
    25% { 
      background-position: 50% 30%, 50% 70%, 25% 50%;
      filter: saturate(1.15) brightness(1.08) hue-rotate(5deg);
    }
    50% { 
      background-position: 100% 50%, 0% 50%, 50% 50%;
      filter: saturate(1.2) brightness(1.1) hue-rotate(10deg);
    }
    75% { 
      background-position: 50% 70%, 50% 30%, 75% 50%;
      filter: saturate(1.15) brightness(1.08) hue-rotate(5deg);
    }
  }
  
  @keyframes quantum-pulse {
    0%, 100% { 
      opacity: 0.8;
      transform: scale(1);
    }
    50% { 
      opacity: 0.9;
      transform: scale(1.02);
    }
  }
  
  @media (prefers-reduced-motion: reduce) {
    @keyframes quantum-drift {
      0%, 100% { 
        background-position: 0% 50%, 100% 50%, 0% 50%;
        filter: saturate(1.1) brightness(1.05);
      }
    }
    
    @keyframes quantum-pulse {
      0%, 100% { 
        opacity: 0.8;
        transform: scale(1);
      }
    }
  }
`;

// CSS nur einmal hinzufügen
if (!document.head.querySelector('style[data-quantum]')) {
  style.setAttribute('data-quantum', 'true');
  document.head.appendChild(style);
}



