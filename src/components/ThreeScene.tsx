'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { T } from './Language';

function release(model: THREE.Object3D) {
  model.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) {
        value.dispose();
        value.image?.close?.();
      }
      material.dispose();
    }
  });
}

export default function ThreeScene({ url }: { url: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2f2f2);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(2, 3, 4);
    scene.add(light);
    const draw = () => renderer.render(scene, camera);
    controls.addEventListener('change', draw);
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      draw();
    });
    resize.observe(host);
    let closed = false;
    const decoder = new DRACOLoader().setDecoderPath('/draco/');
    const manager = new THREE.LoadingManager();
    let resourceFailed = false;
    manager.onError = () => { resourceFailed = true; };
    const loader = new GLTFLoader(manager).setDRACOLoader(decoder);
    loader.load(url, async ({ scene: model }) => {
      if (closed) { release(model); return; }
      try {
        if (resourceFailed) throw new Error('Falha ao carregar textura');
        // Textures can share one source across multiple material slots.
        const sources = new Set<THREE.Source>();
        model.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          for (const material of materials) {
            for (const value of Object.values(material)) {
              if (value instanceof THREE.Texture) sources.add(value.source);
            }
          }
        });
        const limit = Math.min(2048, renderer.capabilities.maxTextureSize);
        for (const source of sources) {
          if (closed) break;
          const image = source.data;
          const scale = limit / Math.max(image.width, image.height);
          if (scale >= 1 || typeof createImageBitmap !== 'function') continue;
          source.data = await createImageBitmap(image, {
            resizeWidth: Math.max(1, Math.round(image.width * scale)),
            resizeHeight: Math.max(1, Math.round(image.height * scale)),
            premultiplyAlpha: 'none', colorSpaceConversion: 'none',
          });
          image.close?.();
        }
      } catch {
        release(model);
        if (!closed) setFailed(true);
        return;
      }
      if (closed) { release(model); return; }
      setLoading(false);
      const bounds = new THREE.Box3().setFromObject(model);
      const sphere = bounds.getBoundingSphere(new THREE.Sphere());
      const radius = sphere.radius || 1;
      camera.near = radius / 100;
      camera.far = radius * 100;
      camera.position.copy(sphere.center).addScalar(radius * 1.8);
      camera.updateProjectionMatrix();
      controls.target.copy(sphere.center);
      scene.add(model);
      controls.update();
      draw();
    }, undefined, () => { if (!closed) setFailed(true); });
    return () => {
      closed = true;
      resize.disconnect();
      controls.dispose();
      decoder.dispose();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [url]);
  return <>{loading && !failed && <p role="status"><T text="Carregando modelo 3D..." /></p>}{failed && <p role="status"><T text="Não foi possível abrir o modelo 3D." /></p>}
    <div ref={mount} className={failed ? 'hidden' : 'w-full h-80 mt-3'} /></>;
}
