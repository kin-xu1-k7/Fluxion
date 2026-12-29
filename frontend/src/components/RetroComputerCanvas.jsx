import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MEDIA_URLS } from '../utils/constants.js';
import { isReducedMotion } from '../utils/scramble.js';

const COIN_SPRITE = [
  '....xxxxxx....',
  '..xxoooooxx...',
  '.xoohhoooooox.',
  '.xohhooooooox.',
  'xoohoopppooox.',
  'xoohoopoopoox.',
  'xooooopppooox.',
  'xooooopoooooox',
  'xooooopoooooox',
  '.xooooooooodx.',
  '.xooooooooodx.',
  '..xxoooodxx...',
  '....xxxxxx....',
];

const SCROLL_STATES = [
  { p: 0, ry: -0.78, rx: 0.16, y: 0.0, s: 0.94 },
  { p: 1, ry: -0.55, rx: 0.2, y: 0.0, s: 1.0 },
  { p: 2, ry: 0.38, rx: 0.12, y: 0.0, s: 1.0 },
  { p: 3, ry: -0.22, rx: 0.42, y: -0.02, s: 1.0 },
  { p: 4.6, ry: -1.05, rx: 0.18, y: 0.2, s: 0.96 },
];

const ss = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function stateAt(P) {
  if (P <= SCROLL_STATES[0].p) return { ...SCROLL_STATES[0] };
  for (let i = 0; i < SCROLL_STATES.length - 1; i++) {
    const a = SCROLL_STATES[i];
    const b = SCROLL_STATES[i + 1];
    if (P <= b.p) {
      const k = ss((P - a.p) / (b.p - a.p));
      return {
        ry: a.ry + (b.ry - a.ry) * k,
        rx: a.rx + (b.rx - a.rx) * k,
        y: a.y + (b.y - a.y) * k,
        s: a.s + (b.s - a.s) * k,
      };
    }
  }
  return { ...SCROLL_STATES[SCROLL_STATES.length - 1] };
}

function detectSoftwareGl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function RetroComputerCanvas({ getScrollP, stageRef }) {
  const canvasRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reduced = isReducedMotion();
    const isSoftwareGl = detectSoftwareGl();

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 30);

    const keyLight = new THREE.DirectionalLight(0xffe1c4, 2.4);
    keyLight.position.set(-1.6, 2.4, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8a3d, 2.2);
    rimLight.position.set(2.2, 1.2, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xff9d5c, 0.6);
    fillLight.position.set(1.5, -0.4, 2);
    scene.add(fillLight);

    scene.add(new THREE.AmbientLight(0x6b3a20, 0.6));

    const pc = new THREE.Group();
    scene.add(pc);
    const raw = new THREE.Group();
    pc.add(raw);
    const center = new THREE.Vector3(-0.004, 0.2985, 0.045);
    raw.position.copy(center).multiplyScalar(-1);

    // Live curved CRT screen texture
    const sc = document.createElement('canvas');
    sc.width = 640;
    sc.height = 400;
    const sx = sc.getContext('2d');
    const screenTex = new THREE.CanvasTexture(sc);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    let screenMode = 'load';
    let glitch = 0;

    // Precompute gradients once instead of allocating twice every frame
    const bgGrad = sx.createRadialGradient(
      sc.width / 2,
      sc.height / 2,
      20,
      sc.width / 2,
      sc.height / 2,
      sc.width * 0.62
    );
    bgGrad.addColorStop(0, '#4a1a06');
    bgGrad.addColorStop(1, '#120400');

    const vigGrad = sx.createRadialGradient(
      sc.width / 2,
      sc.height / 2,
      sc.width * 0.25,
      sc.width / 2,
      sc.height / 2,
      sc.width * 0.7
    );
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, 'rgba(0,0,0,.6)');

    function drawScreen(t) {
      const W = sc.width;
      const H = sc.height;
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.clearRect(0, 0, W, H);
      sx.save();
      sx.beginPath();
      sx.roundRect(6, 6, W - 12, H - 12, 46);
      sx.clip();

      sx.fillStyle = bgGrad;
      sx.fillRect(0, 0, W, H);

      sx.shadowColor = '#ff5a10';
      sx.shadowBlur = 10;
      sx.fillStyle = '#ffb36b';

      if (screenMode === 'load') {
        sx.font = '700 40px "Sometype Mono", ui-monospace, monospace';
        sx.fillText('> LOAD WINDOW', 92, 140);
        sx.fillText('> PRUNE OK', 92, 200);
        if (Math.floor(t * 2) % 2 === 0) sx.fillRect(94, 228, 24, 8);
        sx.font = '500 20px "Sometype Mono", ui-monospace, monospace';
        sx.globalAlpha = 0.72;
        sx.fillText('SLIDING_WINDOW  200 OK', 94, 318);
        sx.globalAlpha = 1;
      } else if (screenMode === 'logo') {
        sx.textAlign = 'center';
        sx.font = '700 84px "Sometype Mono", ui-monospace, monospace';
        sx.fillText('FLUXION', W / 2, 204);
        sx.font = '500 21px "Sometype Mono", ui-monospace, monospace';
        sx.globalAlpha = 0.76;
        sx.fillText('REDIS LUA  ATOMIC STATE', W / 2, 250);
        sx.globalAlpha = 1;
        for (let i = 0; i < 4; i++) {
          sx.save();
          sx.translate(W / 2 - 66 + i * 36, 298);
          sx.transform(1, 0, -0.5, 1, 0, 0);
          sx.fillRect(0, 0, 22, 26);
          sx.restore();
        }
        sx.textAlign = 'left';
      } else {
        const px = 13;
        const cols = 22;
        const x0 = W / 2 - (cols * px) / 2;
        const base = 300;
        sx.shadowBlur = 0;
        for (let i = 0; i < cols; i++) {
          const d = Math.abs(i - cols / 2 + 0.5) / (cols / 2);
          const h = Math.max(
            1,
            Math.round(
              (1 - d * d) *
                (9 + 3 * Math.sin(t * 9 + i * 1.7) + 2 * Math.sin(t * 13.3 + i * 0.6))
            )
          );
          for (let j = 0; j < h; j++) {
            const k = j / h;
            sx.fillStyle = k < 0.35 ? '#ffd27a' : k < 0.7 ? '#ff8a3d' : '#d8380c';
            sx.fillRect(x0 + i * px, base - (j + 1) * px, px - 1, px - 1);
          }
        }
        const cpx = 12;
        const cx0 = W / 2 - 7 * cpx;
        const cy0 = 120 + Math.round(Math.sin(t * 3) * 2) * 2;
        COIN_SPRITE.forEach((row, j) =>
          [...row].forEach((ch, i) => {
            if (ch === '.') return;
            sx.fillStyle =
              ch === 'x' || ch === 'p' || ch === 'd'
                ? '#c2500e'
                : ch === 'h'
                  ? '#fff0c9'
                  : '#ffb347';
            sx.fillRect(cx0 + i * cpx, cy0 + j * cpx, cpx, cpx);
          })
        );
        sx.shadowBlur = 10;
        sx.fillStyle = '#ffb36b';
        sx.font = '700 25px "Sometype Mono", ui-monospace, monospace';
        sx.textAlign = 'center';
        sx.fillText('TOKEN +1  BUCKET OK', W / 2, 352);
        sx.textAlign = 'left';
      }

      sx.shadowBlur = 0;
      sx.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = (t * 30) % 4; y < H; y += 4) {
        sx.fillRect(0, y, W, 1.6);
      }
      sx.fillStyle = vigGrad;
      sx.fillRect(0, 0, W, H);

      if (glitch > 0.02) {
        for (let i = 0; i < 10; i++) {
          sx.fillStyle = `rgba(255,${(120 + Math.random() * 100) | 0},60,${glitch * Math.random()})`;
          sx.fillRect(0, Math.random() * H, W, 2 + Math.random() * 18);
        }
      }
      sx.restore();
      screenTex.needsUpdate = true;
    }

    const sg = { cx: -0.024, cy: 0.404, w: 0.43, h: 0.252, v0: -0.01, tilt: -0.199 };
    const sGeo = new THREE.PlaneGeometry(sg.w, sg.h, 24, 16);
    {
      const pos = sGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i);
        const v = pos.getY(i) + sg.v0;
        pos.setZ(i, 0.0958 - 0.66 * u * u - 0.87 * (v + 0.028) ** 2 + 0.0035);
      }
      sGeo.computeVertexNormals();
    }
    const screenMesh = new THREE.Mesh(
      sGeo,
      new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, toneMapped: false })
    );
    screenMesh.position.set(sg.cx, sg.cy + Math.cos(sg.tilt) * sg.v0, Math.sin(sg.tilt) * sg.v0);
    screenMesh.rotation.x = sg.tilt;
    raw.add(screenMesh);

    const glow = new THREE.PointLight(0xff6a1a, 0.5, 1.4, 1.6);
    glow.position.set(sg.cx, sg.cy - 0.05, 0.35);
    raw.add(glow);

    // Floppy disk representing Sliding Window rule set
    const lb = document.createElement('canvas');
    lb.width = 256;
    lb.height = 256;
    const drawLabel = () => {
      const c = lb.getContext('2d');
      c.fillStyle = '#1c1a19';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#ff8a3d';
      c.fillRect(34, 92, 188, 150);
      c.fillStyle = '#f2ede6';
      c.fillRect(34, 92, 188, 26);
      c.fillStyle = '#1c1a19';
      c.font = '700 20px "Sometype Mono", ui-monospace, monospace';
      c.fillText('FLUXION', 72, 112);
      c.font = '700 23px "Sometype Mono", ui-monospace, monospace';
      c.fillText('SLIDING_W', 50, 168);
      c.font = '500 15px "Sometype Mono", ui-monospace, monospace';
      c.fillText('LUA ATOMIC', 50, 200);
      c.fillStyle = '#9b9893';
      c.fillRect(70, 0, 116, 70);
      c.fillStyle = '#5d5a56';
      c.fillRect(140, 10, 26, 48);
    };
    drawLabel();
    const labelTex = new THREE.CanvasTexture(lb);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    labelTex.center.set(0.5, 0.5);
    labelTex.rotation = Math.PI;

    const fd = { w: 0.112, t: 0.0045, d: 0.116 };
    const floppy = new THREE.Group();
    const fBody = new THREE.MeshStandardMaterial({
      color: 0x1c1a19,
      roughness: 0.55,
      metalness: 0.05,
    });
    const fTop = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.5 });
    floppy.add(
      new THREE.Mesh(new THREE.BoxGeometry(fd.w, fd.t, fd.d), [
        fBody,
        fBody,
        fTop,
        fBody,
        fBody,
        fBody,
      ])
    );
    raw.add(floppy);

    // Token coin + top slot representing Token Bucket
    const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.008, 56);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffa64d,
      metalness: 1,
      roughness: 0.28,
      emissive: 0x3a1200,
    });
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.rotation.x = Math.PI / 2;
    const coinWrap = new THREE.Group();
    coinWrap.add(coin);
    raw.add(coinWrap);

    const slot = new THREE.Group();
    slot.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.004, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x8d877f, roughness: 0.5, metalness: 0.4 })
      )
    );
    const slotHole = new THREE.Mesh(
      new THREE.BoxGeometry(0.092, 0.005, 0.011),
      new THREE.MeshBasicMaterial({ color: 0x050302 })
    );
    slotHole.position.y = 0.0005;
    slot.add(slotHole);
    raw.add(slot);

    const COINXZ = { x: -0.02, z: -0.12 };
    const SLOT = { x: 0.205, y: 0.054, z: 0.43 };
    let topY = 0.597;
    let modelReady = false;

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      MEDIA_URLS.pcModelGlb,
      (g) => {
        const m = g.scene;
        m.traverse((o) => {
          if (o.isMesh && o.material) {
            o.material.envMapIntensity = 1;
          }
        });
        raw.add(m);
        pc.updateMatrixWorld(true);
        const rc = new THREE.Raycaster(
          new THREE.Vector3(COINXZ.x - center.x, 5, COINXZ.z - center.z),
          new THREE.Vector3(0, -1, 0)
        );
        const hit = rc.intersectObject(m, true)[0];
        if (hit) topY = hit.point.y + center.y;
        slot.position.set(COINXZ.x, topY + 0.001, COINXZ.z);
        modelReady = true;
      },
      undefined,
      () => {
        setFallback(true);
      }
    );

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      const mobile = window.innerWidth < 991;
      const dist = mobile
        ? camera.aspect < 1
          ? 3.0
          : 2.75
        : camera.aspect < 0.75
          ? 3.45
          : 3.05;
      camera.position.set(0, dist * 0.34, dist);
      camera.lookAt(0, mobile ? -0.02 : -0.03, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const onContextLost = (e) => {
      e.preventDefault();
      setFallback(true);
    };
    const onContextRestored = () => {
      setFallback(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const cur = {
      ry: SCROLL_STATES[0].ry,
      rx: SCROLL_STATES[0].rx,
      y: 0,
      s: SCROLL_STATES[0].s,
      fl: 0,
      cn: 0,
    };

    let lastDraw = 0;
    let inView = true;
    const observer = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    });
    if (stageRef?.current) observer.observe(stageRef.current);

    let lastSoftwareDraw = 0;
    const tick = (time, dt) => {
      if (!inView) return;
      if (isSoftwareGl && time - lastSoftwareDraw < 0.08) return;

      const P = getScrollP ? getScrollP() : 0;
      const target = stateAt(P);

      const flT =
        P < 0.55
          ? 0
          : P < 1
            ? 0.5 * ss((P - 0.55) / 0.45)
            : 0.5 + 0.5 * ss(clamp01((P - 1) / 0.6));
      const cnT = clamp01((P - 2.35) / 0.65);

      const clampedDt = Math.min(64, dt || 16.7);
      const k = 1 - Math.pow(1 - 0.1, clampedDt / 16.7);
      const kFast = Math.min(1, k * 1.3);
      cur.ry += (target.ry - cur.ry) * k;
      cur.rx += (target.rx - cur.rx) * k;
      cur.y += (target.y - cur.y) * k;
      cur.s += (target.s - cur.s) * k;
      cur.fl += (flT - cur.fl) * kFast;
      cur.cn += (cnT - cur.cn) * kFast;

      const bob = reduced ? 0 : Math.sin(time * 1.4) * 0.012;
      pc.rotation.set(cur.rx, cur.ry, reduced ? 0 : Math.sin(time * 0.9) * 0.012, 'YXZ');
      pc.position.y = cur.y + bob;
      pc.scale.setScalar(cur.s);

      const hover = 1 - clamp01(cur.fl * 2);
      const ins = clamp01((cur.fl - 0.5) * 2);
      floppy.position.set(
        SLOT.x,
        SLOT.y + hover * 0.13 + (reduced ? 0 : Math.sin(time * 2) * 0.008 * hover),
        SLOT.z + fd.d * 0.5 + hover * 0.16 - ins * (fd.d + 0.02)
      );
      floppy.rotation.set(hover * 0.55, hover * -0.35, hover * 0.12);
      floppy.visible = ins < 0.999;

      const cnE = cur.cn * cur.cn;
      coinWrap.position.set(COINXZ.x, topY + 0.3 - cnE * 0.36, COINXZ.z);
      coin.rotation.z = (1 - cur.cn) * 6.0;
      coinWrap.visible = cur.cn > 0.01 && cur.cn < 0.995;

      const mode = P < 1.55 ? 'load' : P < 2.6 ? 'logo' : 'coin';
      if (mode !== screenMode) {
        screenMode = mode;
        glitch = 1;
      }
      glitch *= 0.9;
      glow.intensity = 0.45 + 0.1 * Math.sin(time * 7) + glitch * 0.6;

      if (time - lastDraw > 1 / 24 || glitch > 0.05) {
        drawScreen(time);
        lastDraw = time;
      }
      if (modelReady) {
        renderer.render(scene, camera);
        lastSoftwareDraw = time;
      }
    };

    document.fonts?.ready?.then(() => {
      drawScreen(0);
      drawLabel();
      labelTex.needsUpdate = true;
    });

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      envTarget.dispose();
      screenTex.dispose();
      labelTex.dispose();
      sGeo.dispose();
      coinGeo.dispose();
      coinMat.dispose();
      renderer.dispose();
    };
  }, [getScrollP, stageRef]);

  return (
    <div className="scene spline-scene">
      {fallback ? (
        <div className="w-full h-full grid place-items-center p-8 text-center">
          <div className="border border-[var(--line)] bg-[#140d09]/90 px-6 py-8 max-w-xs">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] mb-2">
              3D Terminal Fallback
            </p>
            <p className="text-sm text-[var(--text)] leading-relaxed">
              Sliding Window &amp; Token Bucket run inside atomic Redis Lua scripts.
            </p>
          </div>
        </div>
      ) : (
        <canvas ref={canvasRef} aria-label="Interactive 3D retro computer illustrating FLUXION algorithms" />
      )}
    </div>
  );
}
