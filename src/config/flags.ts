/**
 * Feature flags for controlled rollouts and A/B testing
 * All new features should be behind flags initially
 */
export const flags = {
  // Planner engine versions
  plannerRulesMode: 'v1' as 'v1' | 'v2',
  
  // UI features
  enableNewUI: true,
  enableAnimatedBackground: true,
  enableQuantumField: true,
  
  // QuantumField settings
  qfIntensity: 0.35,          // 0..1
  qfSpeed: 0.3,               // 0..1
  qfOpacity: 1.0,             // 0..1
  
  // Engine features
  enableAdvancedScheduling: false,
  enableFairnessOptimization: false,
  
  // Debug features
  enableDebugPanel: true,
  enableVerboseLogging: false
} as const;

export type FeatureFlags = typeof flags;
