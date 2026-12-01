import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BackdropLayer } from '../../types/aigameria';
import { easeExpoOut } from '../../utils/backdropProgression';

interface HolographicBackdropStageProps {
  targetLayer: BackdropLayer;
  typingEnergy: number;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uTexCurrent;
  uniform sampler2D uTexIncoming;
  uniform float uHasCurrent;
  uniform float uHasIncoming;
  uniform float uProgress;
  uniform float uTime;
  uniform float uTypingEnergy;
  uniform vec3 uAccentColor;
  uniform float uPlaneAspect;
  uniform float uTexCurrentAspect;
  uniform float uTexIncomingAspect;

  varying vec2 vUv;

  vec2 fitCoverUv(vec2 uv, float texAspect, float planeAspect, float zoom) {
    vec2 centered = (uv - 0.5) / max(zoom, 0.001) + 0.5;
    if (texAspect > planeAspect) {
      float scale = planeAspect / max(texAspect, 0.001);
      centered.x = (centered.x - 0.5) * scale + 0.5;
    } else {
      float scale = texAspect / max(planeAspect, 0.001);
      centered.y = (centered.y - 0.5) * scale + 0.5;
    }
    return clamp(centered, 0.0, 1.0);
  }

  // Subtle hexagonal / honeycomb interference distance
  float hexPattern(vec2 p) {
    p *= vec2(1.0, 1.7320508);
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float edge = max(abs(gv.x), dot(abs(gv), normalize(vec2(1.0, 1.7320508))));
    return smoothstep(0.36, 0.5, edge);
  }

  void main() {
    // Gentle 3D breathing zoom on resting layer, plus Z-depth push (1.06 -> 1.0) on incoming reveal
    float currentZoom = 1.02 + sin(uTime * 0.35) * 0.012 + uTypingEnergy * 0.018;
    float incomingZoom = mix(1.06, 1.0, uProgress) + sin(uTime * 0.35) * 0.008;

    vec2 uvA = fitCoverUv(vUv, uTexCurrentAspect, uPlaneAspect, currentZoom);
    vec2 uvB = fitCoverUv(vUv, uTexIncomingAspect, uPlaneAspect, incomingZoom);

    vec3 fallbackStudio = mix(vec3(0.03, 0.06, 0.13), uAccentColor * 0.42, 0.45 * (1.0 - vUv.y));
    vec3 colA = uHasCurrent > 0.5 ? texture2D(uTexCurrent, uvA).rgb : fallbackStudio;
    vec3 colB = uHasIncoming > 0.5 ? texture2D(uTexIncoming, uvB).rgb : colA;

    // Luminous holographic scan-wave sweeping across the 3D plane (1100ms cubic-bezier dissolve)
    float hex = hexPattern(vec2(vUv.x * 26.0, vUv.y * 44.0));
    float sweepCenter = mix(-0.18, 1.18, uProgress);
    float distortedY = vUv.y + (hex - 0.5) * 0.09 + sin(vUv.x * 16.0 + uTime * 2.4) * 0.015;
    float revealMask = smoothstep(sweepCenter + 0.14, sweepCenter - 0.14, distortedY);
    revealMask = mix(revealMask, 1.0, smoothstep(0.92, 1.0, uProgress));
    if (uProgress <= 0.001) revealMask = 0.0;

    vec3 baseColor = mix(colA, colB, revealMask);

    // Wavefront glow & fine hexagonal/scanline interference
    float waveBand = exp(-pow((distortedY - sweepCenter) / 0.055, 2.0)) * sin(uProgress * 3.14159265);
    float fineScanline = 0.5 + 0.5 * sin(vUv.y * 340.0 + uTime * 3.0);
    float gridEnergy = (0.04 + uTypingEnergy * 0.14) * (0.45 + 0.55 * hex) * fineScanline;

    // Ambient rim light pulse driven by typingEnergy + active accentHex
    float rimMask = pow(1.0 - smoothstep(0.0, 0.72, distance(vUv, vec2(0.5, 0.44))), 1.5);
    vec3 rimGlow = uAccentColor * (0.08 + uTypingEnergy * 0.22) * (1.0 - rimMask * 0.65);

    vec3 waveHighlight = mix(uAccentColor, vec3(0.75, 0.96, 1.0), 0.35) * waveBand * (0.85 + 0.45 * hex);
    vec3 finalRgb = baseColor + rimGlow + uAccentColor * gridEnergy + waveHighlight;

    gl_FragColor = vec4(finalRgb, 1.0);
  }
`;

const DUST_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uTypingEnergy;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.35 + aPhase) * 0.14;
    pos.x += cos(uTime * 0.25 + aPhase * 1.3) * 0.10;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (1.0 + uTypingEnergy * 0.35) * (240.0 / max(-mvPos.z, 1.0));
    gl_Position = projectionMatrix * mvPos;
    vAlpha = 0.28 + 0.32 * sin(uTime * 0.9 + aPhase);
  }
`;

const DUST_FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec3 uAccentColor;
  varying float vAlpha;

  void main() {
    float dist = distance(gl_PointCoord, vec2(0.5));
    if (dist > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, dist);
    gl_FragColor = vec4(mix(vec3(0.85, 0.95, 1.0), uAccentColor, 0.65), soft * soft * vAlpha);
  }
`;

const MAX_HISTORY = 8;
const TRANSITION_DURATION_MS = 1100;
const MAX_TILT_RAD = THREE.MathUtils.degToRad(4);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HolographicBackdropStage({
  targetLayer,
  typingEnergy,
}: HolographicBackdropStageProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  // Multi-layer texture stack metadata
  const [currentLayer, setCurrentLayer] = useState<BackdropLayer>(targetLayer);
  const [incomingLayer, setIncomingLayer] = useState<BackdropLayer | null>(null);
  const [layerHistory, setLayerHistory] = useState<BackdropLayer[]>([targetLayer]);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Live mutable refs read inside the WebGL animation loop (zero scene teardown on state change)
  const typingEnergyRef = useRef(typingEnergy);
  const targetTiltRef = useRef({ x: 0, y: 0 });
  const targetAccentRef = useRef(new THREE.Color(targetLayer.accentHex || '#22D3EE'));
  const loadedTexturesRef = useRef<Map<string, { texture: THREE.Texture; aspect: number }>>(
    new Map(),
  );
  const activeUrlRef = useRef<string>('');
  const shaderMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const transitionRef = useRef<{
    active: boolean;
    startTime: number;
    pendingLayer: BackdropLayer | null;
  }>({
    active: false,
    startTime: 0,
    pendingLayer: null,
  });

  typingEnergyRef.current = typingEnergy;
  useEffect(() => {
    targetAccentRef.current.set(targetLayer.accentHex || '#22D3EE');
  }, [targetLayer.accentHex]);

  // Preload every incoming imageUrl silently (new Image() with crossOrigin="anonymous")
  useEffect(() => {
    let cancelled = false;
    const url = targetLayer.imageUrl;
    if (!url || url === activeUrlRef.current) return;

    const triggerTextureTransition = (
      texture: THREE.Texture,
      aspect: number,
      layer: BackdropLayer,
    ) => {
      const mat = shaderMatRef.current;
      if (!mat) return;

      // First boot texture mounts immediately with no black flash
      if (!activeUrlRef.current || mat.uniforms.uHasCurrent.value < 0.5) {
        mat.uniforms.uTexCurrent.value = texture;
        mat.uniforms.uTexCurrentAspect.value = aspect;
        mat.uniforms.uHasCurrent.value = 1.0;
        mat.uniforms.uProgress.value = 0.0;
        activeUrlRef.current = layer.imageUrl;
        setCurrentLayer(layer);
        setIncomingLayer(null);
        setIsTransitioning(false);
        return;
      }

      // Snap any in-progress dissolve cleanly before starting the next progressive sweep
      if (transitionRef.current.active && transitionRef.current.pendingLayer) {
        mat.uniforms.uTexCurrent.value = mat.uniforms.uTexIncoming.value;
        mat.uniforms.uTexCurrentAspect.value = mat.uniforms.uTexIncomingAspect.value;
        activeUrlRef.current = transitionRef.current.pendingLayer.imageUrl;
        setCurrentLayer(transitionRef.current.pendingLayer);
      }

      mat.uniforms.uTexIncoming.value = texture;
      mat.uniforms.uTexIncomingAspect.value = aspect;
      mat.uniforms.uHasIncoming.value = 1.0;
      mat.uniforms.uProgress.value = 0.0;
      transitionRef.current = {
        active: true,
        startTime: performance.now(),
        pendingLayer: layer,
      };
      setIncomingLayer(layer);
      setIsTransitioning(true);
      setLayerHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== layer.id);
        return [...filtered.slice(-(MAX_HISTORY - 1)), layer];
      });
    };

    const cached = loadedTexturesRef.current.get(url);
    if (cached) {
      triggerTextureTransition(cached.texture, cached.aspect, targetLayer);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;

      const aspect =
        img.naturalWidth > 0 && img.naturalHeight > 0
          ? img.naturalWidth / img.naturalHeight
          : 9 / 16;

      loadedTexturesRef.current.set(url, { texture: tex, aspect });
      triggerTextureTransition(tex, aspect, targetLayer);
    };
    img.onerror = () => {
      // Keep current layer seamlessly if an external image fails
    };
    img.src = url;

    return () => {
      cancelled = true;
    };
  }, [targetLayer]);

  // Mount Three.js WebGL scene ONCE inside isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x06080f, 1);

    const getBounds = () => {
      const w = mountEl.clientWidth || window.innerWidth || 390;
      const h = mountEl.clientHeight || window.innerHeight || 844;
      return { w, h, aspect: w / Math.max(h, 1) };
    };

    const initial = getBounds();
    renderer.setSize(initial.w, initial.h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, initial.aspect, 0.1, 20);
    camera.position.set(0, 0, 3.2);

    // 3D Textured Holographic Plane sized to cover viewport with generous tilt overscan
    const planeGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const dummyTex = new THREE.DataTexture(new Uint8Array([8, 12, 22, 255]), 1, 1, THREE.RGBAFormat);
    dummyTex.needsUpdate = true;

    const planeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTexCurrent: { value: dummyTex },
        uTexIncoming: { value: dummyTex },
        uHasCurrent: { value: 0.0 },
        uHasIncoming: { value: 0.0 },
        uProgress: { value: 0.0 },
        uTime: { value: 0.0 },
        uTypingEnergy: { value: 0.0 },
        uAccentColor: { value: new THREE.Color(targetLayer.accentHex || '#22D3EE') },
        uPlaneAspect: { value: initial.aspect },
        uTexCurrentAspect: { value: 9 / 16 },
        uTexIncomingAspect: { value: 9 / 16 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthWrite: false,
    });
    shaderMatRef.current = planeMat;

    const backdropMesh = new THREE.Mesh(planeGeo, planeMat);
    const syncPlaneScale = (aspect: number) => {
      const dist = 3.2;
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(42) / 2) * dist;
      const visW = visH * aspect;
      // 1.15x overscan prevents edge reveal during ±4deg damped tilt & Z-breathing
      backdropMesh.scale.set(visW * 1.16, visH * 1.16, 1);
      planeMat.uniforms.uPlaneAspect.value = aspect;
    };
    syncPlaneScale(initial.aspect);
    scene.add(backdropMesh);

    // Floating Micro-Dust Light Particles
    const dustCount = 64;
    const dustGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(dustCount * 3);
    const sizes = new Float32Array(dustCount);
    const phases = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
      positions[i * 3 + 2] = 0.25 + Math.random() * 0.9;
      sizes[i] = 0.03 + Math.random() * 0.055;
      phases[i] = Math.random() * Math.PI * 2;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const dustMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTypingEnergy: { value: 0 },
        uAccentColor: { value: new THREE.Color(targetLayer.accentHex || '#22D3EE') },
      },
      vertexShader: DUST_VERTEX_SHADER,
      fragmentShader: DUST_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    dustMatRef.current = dustMat;

    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Load initial texture immediately if not already cached
    const initialCached = loadedTexturesRef.current.get(targetLayer.imageUrl);
    if (initialCached) {
      planeMat.uniforms.uTexCurrent.value = initialCached.texture;
      planeMat.uniforms.uTexCurrentAspect.value = initialCached.aspect;
      planeMat.uniforms.uHasCurrent.value = 1.0;
      activeUrlRef.current = targetLayer.imageUrl;
    } else {
      const bootImg = new Image();
      bootImg.crossOrigin = 'anonymous';
      bootImg.onload = () => {
        if (disposed) return;
        const tex = new THREE.Texture(bootImg);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        const aspect =
          bootImg.naturalWidth > 0 && bootImg.naturalHeight > 0
            ? bootImg.naturalWidth / bootImg.naturalHeight
            : 9 / 16;
        loadedTexturesRef.current.set(targetLayer.imageUrl, { texture: tex, aspect });
        if (planeMat.uniforms.uHasCurrent.value < 0.5) {
          planeMat.uniforms.uTexCurrent.value = tex;
          planeMat.uniforms.uTexCurrentAspect.value = aspect;
          planeMat.uniforms.uHasCurrent.value = 1.0;
          activeUrlRef.current = targetLayer.imageUrl;
        }
      };
      bootImg.src = targetLayer.imageUrl;
    }

    const handlePointer = (clientX: number, clientY: number) => {
      const nx = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      targetTiltRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      targetTiltRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const onPointerMove = (e: PointerEvent) => handlePointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) handlePointer(t.clientX, t.clientY);
    };

    const onResize = () => {
      const next = getBounds();
      camera.aspect = next.aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(next.w, next.h);
      syncPlaneScale(next.aspect);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);

    // Pre-allocated animation state (zero per-frame heap allocations)
    const startMs = performance.now();
    let lastMs = startMs;
    let frameId = 0;
    let disposed = false;
    let smoothEnergy = 0;
    let smoothTiltX = 0;
    let smoothTiltY = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const nowMs = performance.now();
      const delta = Math.min((nowMs - lastMs) / 1000, 0.1);
      lastMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      smoothEnergy = THREE.MathUtils.damp(smoothEnergy, typingEnergyRef.current, 6.5, delta);
      smoothTiltX = THREE.MathUtils.damp(smoothTiltX, targetTiltRef.current.x, 4.2, delta);
      smoothTiltY = THREE.MathUtils.damp(smoothTiltY, targetTiltRef.current.y, 4.2, delta);

      // Camera breathing + keystroke perspective nudge + ±4deg pointer/touch damped tilt
      const breathX = Math.sin(elapsed * 0.42) * 0.032;
      const breathY = Math.cos(elapsed * 0.34) * 0.024;
      const breathZ = 3.2 - Math.sin(elapsed * 0.28) * 0.045 - smoothEnergy * 0.09;

      camera.position.set(
        breathX + smoothTiltX * 0.09 + smoothEnergy * 0.045,
        breathY - smoothTiltY * 0.07,
        breathZ,
      );
      camera.lookAt(0, 0, 0);

      backdropMesh.rotation.y = smoothTiltX * MAX_TILT_RAD + smoothEnergy * 0.026;
      backdropMesh.rotation.x = smoothTiltY * MAX_TILT_RAD * 0.85;

      // Update uniforms
      planeMat.uniforms.uTime.value = elapsed;
      planeMat.uniforms.uTypingEnergy.value = smoothEnergy;
      planeMat.uniforms.uAccentColor.value.lerp(targetAccentRef.current, 1 - Math.exp(-5 * delta));

      dustMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uTypingEnergy.value = smoothEnergy;
      dustMat.uniforms.uAccentColor.value.copy(planeMat.uniforms.uAccentColor.value);

      // Advance 1100ms GLSL Holographic Dissolve & Scan-Wave Transition
      if (transitionRef.current.active) {
        const rawT = (performance.now() - transitionRef.current.startTime) / TRANSITION_DURATION_MS;
        const eased = easeExpoOut(rawT);
        planeMat.uniforms.uProgress.value = eased;

        if (rawT >= 1) {
          planeMat.uniforms.uTexCurrent.value = planeMat.uniforms.uTexIncoming.value;
          planeMat.uniforms.uTexCurrentAspect.value = planeMat.uniforms.uTexIncomingAspect.value;
          planeMat.uniforms.uHasCurrent.value = 1.0;
          planeMat.uniforms.uProgress.value = 0.0;
          if (transitionRef.current.pendingLayer) {
            activeUrlRef.current = transitionRef.current.pendingLayer.imageUrl;
            setCurrentLayer(transitionRef.current.pendingLayer);
          }
          transitionRef.current = { active: false, startTime: 0, pendingLayer: null };
          setIncomingLayer(null);
          setIsTransitioning(false);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);

      planeGeo.dispose();
      planeMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      dummyTex.dispose();
      loadedTexturesRef.current.forEach(({ texture }) => texture.dispose());
      loadedTexturesRef.current.clear();

      shaderMatRef.current = null;
      dustMatRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
    // Intentionally mount Three.js WebGL context once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeDisplayLayer = incomingLayer ?? currentLayer;
  const vignetteStyle = useMemo(
    () => ({
      background:
        'linear-gradient(180deg, rgba(6,8,15,0.82) 0%, rgba(6,8,15,0.32) 45%, rgba(6,8,15,0.75) 100%)',
    }),
    [],
  );

  return (
    <div
      data-testid="holographic-backdrop-stage"
      data-active-layer-id={activeDisplayLayer.id}
      data-active-tag={activeDisplayLayer.environmentTag}
      data-history-count={layerHistory.length}
      data-typing-energy={typingEnergy.toFixed(2)}
      data-transitioning={isTransitioning ? 'true' : 'false'}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06080F]"
    >
      {/* Immediate High-Res Studio Underlay (prevents any pitch-black frame prior to WebGL first paint) */}
      <img
        src={activeDisplayLayer.imageUrl}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity duration-700"
      />

      {/* Dedicated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="holographic-backdrop-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {/* HUD Legibility Vignette (z-[1], pointer-events-none) */}
      <div
        data-testid="backdrop-legibility-vignette"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={vignetteStyle}
      />
    </div>
  );
}
