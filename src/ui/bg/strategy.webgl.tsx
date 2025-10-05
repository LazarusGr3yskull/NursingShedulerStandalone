import React, { useEffect, useRef, useState } from 'react';

interface WebGLFieldProps {
  intensity?: number;
  speed?: number;
  opacity?: number;
}

const VERTEX_SHADER_WEBGL2 = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = (a_pos + 1.0) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER_WEBGL2 = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_speed;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float t = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    t += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return t;
}

vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 m1 = mix(u_c1, u_c2, smoothstep(0.0, 0.6, t));
  vec3 m2 = mix(u_c2, u_c3, smoothstep(0.4, 1.0, t));
  return mix(m1, m2, smoothstep(0.35, 0.9, t));
}

void main() {
  vec2 uv = v_uv;
  vec2 a = vec2(u_res.x / u_res.y, 1.0);
  vec2 p = (uv * 2.0 - 1.0) * a;
  
  float t = u_time * (0.06 + 0.24 * u_speed);
  
  vec2 warp1 = vec2(fbm(3.0 * p + vec2(0.0, t)), fbm(3.0 * p + vec2(t, 0.0)));
  vec2 warp2 = vec2(fbm(1.8 * p - vec2(t * 0.5, t * 0.3)), fbm(1.8 * p + vec2(t * 0.2, -t * 0.4)));
  
  vec2 w = (warp1 * 0.020 + warp2 * 0.010) * (0.25 + 0.75 * u_intensity);
  
  float f = fbm(2.0 * p + w * 4.0 + vec2(t * 0.3, -t * 0.25));
  float g = fbm(5.0 * p + w * 8.0 - vec2(t * 0.15, t * 0.2));
  
  vec3 col = palette(0.45 + 0.35 * f + 0.1 * g);
  
  float r = length(p);
  float vig = smoothstep(1.25, 0.25, r);
  col *= mix(0.85, 1.05, vig);
  
  fragColor = vec4(col, 1.0);
}`;

const VERTEX_SHADER_WEBGL1 = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = (a_pos + 1.0) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER_WEBGL1 = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_speed;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float t = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    t += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return t;
}

vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 m1 = mix(u_c1, u_c2, smoothstep(0.0, 0.6, t));
  vec3 m2 = mix(u_c2, u_c3, smoothstep(0.4, 1.0, t));
  return mix(m1, m2, smoothstep(0.35, 0.9, t));
}

void main() {
  vec2 uv = v_uv;
  vec2 a = vec2(u_res.x / u_res.y, 1.0);
  vec2 p = (uv * 2.0 - 1.0) * a;
  
  float t = u_time * (0.06 + 0.24 * u_speed);
  
  vec2 warp1 = vec2(fbm(3.0 * p + vec2(0.0, t)), fbm(3.0 * p + vec2(t, 0.0)));
  vec2 warp2 = vec2(fbm(1.8 * p - vec2(t * 0.5, t * 0.3)), fbm(1.8 * p + vec2(t * 0.2, -t * 0.4)));
  
  vec2 w = (warp1 * 0.020 + warp2 * 0.010) * (0.25 + 0.75 * u_intensity);
  
  float f = fbm(2.0 * p + w * 4.0 + vec2(t * 0.3, -t * 0.25));
  float g = fbm(5.0 * p + w * 8.0 - vec2(t * 0.15, t * 0.2));
  
  vec3 col = palette(0.45 + 0.35 * f + 0.1 * g);
  
  float r = length(p);
  float vig = smoothstep(1.25, 0.25, r);
  col *= mix(0.85, 1.05, vig);
  
  gl_FragColor = vec4(col, 1.0);
}`;

function hexToRgb(hex: string): [number, number, number] {
  const s = hex.replace('#', '');
  const n = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return [r / 255, g / 255, b / 255];
}

export function WebGLField({ intensity = 0.35, speed = 0.3, opacity = 1.0 }: WebGLFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Try WebGL2 first, then WebGL1
    let gl = canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true
    });

    if (!gl) {
      gl = canvas.getContext('webgl', {
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true
      });
    }

    if (!gl) {
      console.warn('[BG/webgl] No WebGL support');
      setFallback(true);
      return;
    }

    const isWebGL2 = gl.getParameter(gl.VERSION).includes('WebGL 2.0');
    console.info(`[BG/webgl] Using ${isWebGL2 ? 'WebGL2' : 'WebGL1'}`);

    // Choose shaders based on WebGL version
    const vertShader = isWebGL2 ? VERTEX_SHADER_WEBGL2 : VERTEX_SHADER_WEBGL1;
    const fragShader = isWebGL2 ? FRAGMENT_SHADER_WEBGL2 : FRAGMENT_SHADER_WEBGL1;

    let program: WebGLProgram | null = null;
    let raf = 0;
    let startTime = performance.now();

    function compileShader(type: number, source: string): WebGLShader | null {
      if (!gl) return null;
      const shader = gl.createShader(type);
      if (!shader) return null;
      
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        console.error('[BG/webgl] Shader compile error:', error);
        gl.deleteShader(shader);
        return null;
      }
      
      return shader;
    }

    try {
      const vs = compileShader(gl.VERTEX_SHADER, vertShader);
      const fs = compileShader(gl.FRAGMENT_SHADER, fragShader);
      
      if (!vs || !fs) {
        throw new Error('Shader compilation failed');
      }

      program = gl.createProgram();
      if (!program) throw new Error('Program creation failed');
      
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        throw new Error(`Program link failed: ${error}`);
      }

      gl.useProgram(program);

      // Setup quad
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      
      const posLoc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      // Uniforms
      const uTime = gl.getUniformLocation(program, 'u_time');
      const uRes = gl.getUniformLocation(program, 'u_res');
      const uIntensity = gl.getUniformLocation(program, 'u_intensity');
      const uSpeed = gl.getUniformLocation(program, 'u_speed');
      const uC1 = gl.getUniformLocation(program, 'u_c1');
      const uC2 = gl.getUniformLocation(program, 'u_c2');
      const uC3 = gl.getUniformLocation(program, 'u_c3');

      const [r1, g1, b1] = hexToRgb('#6a0dad');
      const [r2, g2, b2] = hexToRgb('#8E2DE2');
      const [r3, g3, b3] = hexToRgb('#b19cd9');

      gl.uniform3f(uC1, r1, g1, b1);
      gl.uniform3f(uC2, r2, g2, b2);
      gl.uniform3f(uC3, r3, g3, b3);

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
        gl.uniform2f(uRes, canvas.width, canvas.height);
      }

      function animate() {
        if (!gl || !program) return;
        
        raf = requestAnimationFrame(animate);
        const time = (performance.now() - startTime) / 1000;
        
        gl.uniform1f(uTime, time);
        gl.uniform1f(uIntensity, Math.max(0, Math.min(1, intensity)));
        gl.uniform1f(uSpeed, Math.max(0, Math.min(1, speed)));
        
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      resize();
      window.addEventListener('resize', resize);
      animate();

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        if (gl) {
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      };

    } catch (error) {
      console.error('[BG/webgl] Initialization failed:', error);
      setFallback(true);
    }
  }, [intensity, speed]);

  if (fallback) {
    return null; // Will fall back to next strategy
  }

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




