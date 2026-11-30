import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const NeuralHeroCanvas: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) {
        setFallbackActive(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setFallbackActive(true);
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x071426, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.6, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Lighting rig: warm gold key + cool electric blue rim + hemisphere fill
    const hemiLight = new THREE.HemisphereLight(0x8bc8ff, 0x071426, 0.75);
    scene.add(hemiLight);

    const goldKey = new THREE.DirectionalLight(0xf2d49a, 2.1);
    goldKey.position.set(6, 7, 5);
    scene.add(goldKey);

    const blueRim = new THREE.PointLight(0x3478f6, 12, 22);
    blueRim.position.set(-5, -2.5, 4);
    scene.add(blueRim);

    // Composite Multi-Part Enterprise Neural Core Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd6ad58,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.6,
    });

    const obsidianMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x111a2b,
      metalness: 0.65,
      roughness: 0.45,
    });

    const electricMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x3478f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.85,
      metalness: 0.3,
      roughness: 0.2,
    });

    // 1. Primary sculpted dark geometric core
    const innerGeo = new THREE.IcosahedronGeometry(1.45, 0);
    const innerMesh = new THREE.Mesh(innerGeo, obsidianMaterial);
    rootGroup.add(innerMesh);

    // 2. Outer metallic gold wireframe cage
    const cageGeo = new THREE.IcosahedronGeometry(2.05, 1);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    const cageLineMat = new THREE.LineBasicMaterial({ color: 0xd6ad58, transparent: true, opacity: 0.72 });
    const cageLines = new THREE.LineSegments(cageEdges, cageLineMat);
    rootGroup.add(cageLines);

    // 3. Precision chamfered metallic gold orbital rings
    const ringGeo1 = new THREE.TorusGeometry(2.65, 0.032, 16, 96);
    const ring1 = new THREE.Mesh(ringGeo1, goldMaterial);
    ring1.rotation.x = Math.PI * 0.38;
    ring1.rotation.y = Math.PI * 0.12;
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(3.15, 0.02, 16, 96);
    const ring2 = new THREE.Mesh(ringGeo2, electricMaterial);
    ring2.rotation.x = -Math.PI * 0.32;
    ring2.rotation.z = Math.PI * 0.25;
    rootGroup.add(ring2);

    // 4. Instanced Neural Nodes + Animated Connection Lines
    const nodeCount = 34;
    const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
    const nodeInstanced = new THREE.InstancedMesh(nodeGeo, goldMaterial, nodeCount);
    nodeInstanced.frustumCulled = false;

    const nodePositions: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 2.15 + (i % 3) * 0.48;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);
      const pos = new THREE.Vector3(x, y, z);
      nodePositions.push(pos);
      dummy.position.copy(pos);
      dummy.scale.setScalar(i % 4 === 0 ? 1.35 : 0.9);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(i, dummy.matrix);
    }
    nodeInstanced.instanceMatrix.needsUpdate = true;
    rootGroup.add(nodeInstanced);

    // Connect nearby neural nodes with electric blue synapses
    const lineCoords: number[] = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.85) {
          lineCoords.push(
            nodePositions[i].x,
            nodePositions[i].y,
            nodePositions[i].z,
            nodePositions[j].x,
            nodePositions[j].y,
            nodePositions[j].z,
          );
        }
      }
    }
    const synapseGeo = new THREE.BufferGeometry();
    synapseGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
    const synapseMat = new THREE.LineBasicMaterial({ color: 0x3478f6, transparent: true, opacity: 0.42 });
    const synapses = new THREE.LineSegments(synapseGeo, synapseMat);
    rootGroup.add(synapses);

    // 5. Floating architectural module plates
    const plateGeo = new THREE.BoxGeometry(0.62, 0.36, 0.06);
    const plates: THREE.Mesh[] = [];
    const plateCoords: [number, number, number][] = [
      [-3.1, 1.45, 0.4],
      [3.2, -1.1, 0.7],
      [2.6, 1.75, -0.8],
      [-2.7, -1.6, -0.5],
    ];
    plateCoords.forEach(([px, py, pz], idx) => {
      const plate = new THREE.Mesh(plateGeo, idx % 2 === 0 ? goldMaterial : obsidianMaterial);
      plate.position.set(px, py, pz);
      plate.rotation.set(0.25, idx * 0.6, 0.15);
      rootGroup.add(plate);
      plates.push(plate);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetMouseX = 0;
    let targetMouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        rootGroup.rotation.y += delta * 0.22;
        rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetMouseY * 0.7, 3, delta);
        rootGroup.rotation.z = THREE.MathUtils.damp(rootGroup.rotation.z, -targetMouseX * 0.45, 3, delta);
        ring1.rotation.z += delta * 0.35;
        ring2.rotation.y -= delta * 0.28;
        innerMesh.rotation.y -= delta * 0.18;
        plates.forEach((p, idx) => {
          p.position.y += Math.sin(elapsed * 1.1 + idx * 1.4) * 0.0018;
        });
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      innerGeo.dispose();
      cageGeo.dispose();
      cageEdges.dispose();
      cageLineMat.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      nodeGeo.dispose();
      synapseGeo.dispose();
      synapseMat.dispose();
      plateGeo.dispose();
      goldMaterial.dispose();
      obsidianMaterial.dispose();
      electricMaterial.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackActive) {
    return (
      <div className="w-100 h-100 rounded-4 overflow-hidden position-relative border border-secondary-subtle">
        <img
          src="/src/assets/images/hero_enterprise_ai_1796018098789.jpg"
          alt="Polo Energy AI Neural Architecture Core"
          referrerPolicy="no-referrer"
          className="w-100 h-100 object-fit-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D Polo Energy AI Neural Architecture Visualization"
      className="w-100 h-100 position-relative"
      style={{ minHeight: '420px' }}
    />
  );
};
