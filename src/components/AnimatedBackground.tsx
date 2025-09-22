import React from 'react';

interface AnimatedBackgroundProps {
  enabled?: boolean;
}

export default function AnimatedBackground({ enabled = true }: AnimatedBackgroundProps) {
  if (!enabled) return null;

  return (
    <div className="animated-background" aria-hidden="true">
      <div className="noise-overlay" />
    </div>
  );
}
