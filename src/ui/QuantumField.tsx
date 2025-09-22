import React, { useEffect, useRef, useState } from 'react';
import './quantum.css';

type QFProps = {
  enabled?: boolean;        // Feature-Flag
  intensity?: number;       // 0..1 (wie "stark" die Verzerrung/Farbmodulation)
  speed?: number;           // 0..1 (Animationstempo)
  opacity?: number;         // 0..1 (Deckkraft der Ebene)
  palette?: { primary: string; accent: string; secondary: string };
};

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main(){
  v_uv = (a_pos + 1.0) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Kompakter fbm/Noise-Shader mit lila Palette & dezentem "psychedelic" Drift
const FRAG = `
precision highp float;
varying vec2 v_uv;
uniform vec2  u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_speed;
uniform vec3  u_c1; // primary
uniform vec3  u_c2; // accent
uniform vec3  u_c3; // secondary

// hash & noise
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = hash(i), b = hash(i+vec2(1.,0.));
  float c = hash(i+vec2(0.,1.)), d = hash(i+vec2(1.,1.));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;
}
float fbm(vec2 p){
  float t=0.0, a=0.5;
  for(int i=0;i<5;i++){
    t += a*noise(p); p*=2.02; a*=0.5;
  }
  return t;
}

// Farbrampe (lila, subtil psychedelisch)
vec3 palette(float t){
  t = clamp(t, 0.0, 1.0);
  vec3 m1 = mix(u_c1, u_c2, smoothstep(0.0,0.6,t));
  vec3 m2 = mix(u_c2, u_c3, smoothstep(0.4,1.0,t));
  return mix(m1, m2, smoothstep(0.35,0.9,t));
}

void main(){
  vec2 uv = v_uv;
  // aspect-korrektur und sanftes parallaxes Wobble
  vec2 a = vec2(u_res.x/u_res.y, 1.0);
  vec2 p = (uv*2.0-1.0)*a;

  float t = u_time * (0.06 + 0.24*u_speed);

  // zwei Noise-Felder, leicht phasenverschoben
  vec2 warp1 = vec2(fbm(3.0*p + vec2(0.0, t)), fbm(3.0*p + vec2(t, 0.0)));
  vec2 warp2 = vec2(fbm(1.8*p - vec2(t*0.5, t*0.3)), fbm(1.8*p + vec2(t*0.2, -t*0.4)));

  // Gesamt-Warp (sehr klein halten! "quantum field" = angedeutet)
  vec2 w = (warp1*0.020 + warp2*0.010) * (0.25 + 0.75*u_intensity);

  // Basisfeld + sanfter Zeitdrift
  float f = fbm(2.0*p + w*4.0 + vec2(t*0.3, -t*0.25));
  // leichte spektrale Modulation (Hue-Schimmer)
  float g = fbm(5.0*p + w*8.0 - vec2(t*0.15, t*0.2));

  // Farbe aus Palette: f steuert Helligkeit, g moduliert subtile Variation
  vec3 col = palette(0.45 + 0.35*f + 0.1*g);

  // sanfte Vignette
  float r = length(p);
  float vig = smoothstep(1.25, 0.25, r);
  col *= mix(0.85, 1.05, vig);

  // minimales Dithering gegen Banding
  float d = fract(sin(dot(uv*u_res, vec2(12.9898,78.233))) * 43758.5453);
  col += (d-0.5)/255.0;

  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  const n = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return [r / 255, g / 255, b / 255];
}

export default function QuantumField({
  enabled = true,
  intensity = 0.35,
  speed = 0.3,
  opacity = 1.0,
  palette = { primary: '#6a0dad', accent: '#8E2DE2', secondary: '#b19cd9' }
}: QFProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { 
      setFallback(true); 
      return; 
    }

    const canvas = ref.current!;
    const gl = canvas.getContext('webgl', {
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true
    });
    
    if (!gl) { 
      setFallback(true); 
      return; 
    }

    let prog: WebGLProgram | null = null;
    let raf = 0;
    let start = performance.now();
    let u_time: WebGLUniformLocation | null;
    let u_res: WebGLUniformLocation | null;
    let u_int: WebGLUniformLocation | null;
    let u_spd: WebGLUniformLocation | null;
    let u_c1: WebGLUniformLocation | null;
    let u_c2: WebGLUniformLocation | null;
    let u_c3: WebGLUniformLocation | null;

    function compile(type: number, src: string) {
      if (!gl) throw new Error('WebGL context not available');
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'shader compilation failed');
      }
      return sh;
    }

    try {
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'program linking failed');
      }
    } catch (e) {
      console.error('[QuantumField] shader init failed', e);
      setFallback(true);
      return;
    }

    gl.useProgram(prog);
    
    // Quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // uniforms
    u_time = gl.getUniformLocation(prog, 'u_time');
    u_res = gl.getUniformLocation(prog, 'u_res');
    u_int = gl.getUniformLocation(prog, 'u_intensity');
    u_spd = gl.getUniformLocation(prog, 'u_speed');
    u_c1 = gl.getUniformLocation(prog, 'u_c1');
    u_c2 = gl.getUniformLocation(prog, 'u_c2');
    u_c3 = gl.getUniformLocation(prog, 'u_c3');

    const [r1, g1, b1] = hexToRgb(palette.primary);
    const [r2, g2, b2] = hexToRgb(palette.accent);
    const [r3, g3, b3] = hexToRgb(palette.secondary);
    gl.uniform3f(u_c1!, r1, g1, b1);
    gl.uniform3f(u_c2!, r2, g2, b2);
    gl.uniform3f(u_c3!, r3, g3, b3);

    function resize() {
      if (!gl) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u_res!, canvas.width, canvas.height);
    }
    
    resize();
    window.addEventListener('resize', resize);

    function tick() {
      if (!gl) return;
      raf = requestAnimationFrame(tick);
      const t = (performance.now() - start) / 1000;
      gl.uniform1f(u_time!, t);
      gl.uniform1f(u_int!, Math.max(0, Math.min(1, intensity)));
      gl.uniform1f(u_spd!, Math.max(0, Math.min(1, speed)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [enabled, intensity, speed, palette.primary, palette.accent, palette.secondary]);

  if (!enabled) return null;

  // Fallback: CSS-Gradient
  if (fallback) return <div className="qf-fallback" aria-hidden="true" />;

  return (
    <canvas
      ref={ref}
      className="quantum-field-canvas"
      aria-hidden="true"
      style={{
        opacity: Math.max(0, Math.min(1, opacity))
      }}
    />
  );
}
