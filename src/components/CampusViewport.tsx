import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CampusLocation, OVERVIEW_CAMERA } from '../data/campusLocations';
import { createProceduralTextures } from '../three/proceduralTextures';
import { buildCampusScene } from '../three/campusBuilder';

interface CampusViewportProps {
  locations: CampusLocation[];
  selectedLocationId: string | null;
  cameraRequest: {
    target: [number, number, number];
    cameraPos: [number, number, number];
    seq: number;
  };
  timeOfDay: number;
  showLabels: boolean;
  onSelectLocation: (loc: CampusLocation) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _daySky = new THREE.Color(0x7cc8f8);
const _dawnSky = new THREE.Color(0xfba979);
const _duskSky = new THREE.Color(0xf47a60);
const _nightSky = new THREE.Color(0x0d1733);
const _workColor = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfff6e0);
const _sunColorWarm = new THREE.Color(0xff9b54);
const _moonLightColor = new THREE.Color(0x8aa8e8);
const _hemiSkyDay = new THREE.Color(0x9bd8ff);
const _hemiSkyNight = new THREE.Color(0x283b6e);
const _hemiGroundDay = new THREE.Color(0x63a355);
const _hemiGroundNight = new THREE.Color(0x101829);

export const CampusViewport: React.FC<CampusViewportProps> = ({
  locations,
  selectedLocationId,
  cameraRequest,
  timeOfDay,
  showLabels,
  onSelectLocation,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Mutable refs for latest props inside the single WebGL loop
  const timeRef = useRef(timeOfDay);
  timeRef.current = timeOfDay;

  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;

  const selectedIdRef = useRef(selectedLocationId);
  selectedIdRef.current = selectedLocationId;

  const locationsRef = useRef(locations);
  locationsRef.current = locations;

  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const transitionRef = useRef<{
    active: boolean;
    target: [number, number, number];
    cameraPos: [number, number, number];
  }>({
    active: false,
    target: OVERVIEW_CAMERA.target,
    cameraPos: OVERVIEW_CAMERA.cameraPos,
  });

  useEffect(() => {
    if (cameraRequest.seq > 0) {
      transitionRef.current = {
        active: true,
        target: cameraRequest.target,
        cameraPos: cameraRequest.cameraPos,
      };
    }
  }, [cameraRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7cc8f8);
    scene.fog = new THREE.FogExp2(0x7cc8f8, 0.0034);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 480);
    camera.position.set(...OVERVIEW_CAMERA.cameraPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 3. Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    pmremGenerator.dispose();

    // 4. Lighting Rig (Sun/Moon Directional Key + Hemisphere Fill + Night Streetlights)
    const hemiLight = new THREE.HemisphereLight(0x9bd8ff, 0x63a355, 0.85);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e0, 1.85);
    keyLight.position.set(55, 78, 45);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 230;
    const d = 82;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbbe0ff, 0.4);
    fillLight.position.set(-60, 35, -50);
    scene.add(fillLight);

    // 5. Build Procedural Textures & Campus Scene
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAnisotropy);
    const campus = buildCampusScene(scene, textures, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 6. OrbitControls (360° orbit, zoom, pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 14;
    controls.maxDistance = 165;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.14;
    controls.panSpeed = 0.9;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.05;
    controls.screenSpacePanning = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    const cancelTransition = () => {
      transitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelTransition);

    // 7. Raycasting for 3D Building Click & Hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const activePointers = new Set<number>();
    let wasMultiTouch = false;

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        wasMultiTouch = true;
      } else if (e.isPrimary) {
        wasMultiTouch = false;
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasMulti = wasMultiTouch;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
      if (!e.isPrimary || wasMulti) return;

      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 8) return; // Ignore drags
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(campus.clickableObjects, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId;
        const found = locationsRef.current.find((l) => l.id === locId);
        if (found) {
          onSelectRef.current(found);
        }
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(campus.clickableObjects, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // WebGL context loss safety
    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // 8. Resize handling (window + container ResizeObserver for mobile orientation changes)
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // 9. Day/Night Lighting Updater
    const applyTimeOfDay = (hour: number) => {
      // Sun angle: 6:00 = sunrise (0), 12:00 = zenith (PI/2), 18:00 = sunset (PI)
      const sunAngle = ((hour - 6) / 12) * Math.PI;
      const sunSin = Math.sin(sunAngle);
      const sunCos = Math.cos(sunAngle);
      const daylight = THREE.MathUtils.clamp((sunSin + 0.15) / 0.55, 0, 1);
      const nightness = 1 - daylight;

      // Sun & Moon positions
      const orbitR = 135;
      campus.sunDisc.position.set(sunCos * orbitR, sunSin * 105, -55);
      campus.sunDisc.visible = sunSin > -0.08;

      const moonSin = -sunSin;
      const moonCos = -sunCos;
      campus.moonMesh.position.set(moonCos * orbitR, moonSin * 105, -55);
      campus.moonMesh.visible = moonSin > -0.05;

      // Sky & Fog color blending
      if (hour >= 5 && hour < 7.5) {
        const t = THREE.MathUtils.smoothstep(hour, 5, 7.5);
        _workColor.copy(_nightSky).lerp(_dawnSky, Math.min(1, t * 2));
        if (t > 0.5) _workColor.lerp(_daySky, (t - 0.5) * 2);
      } else if (hour >= 7.5 && hour < 16.5) {
        _workColor.copy(_daySky);
      } else if (hour >= 16.5 && hour < 19.5) {
        const t = THREE.MathUtils.smoothstep(hour, 16.5, 19.5);
        _workColor.copy(_daySky).lerp(_duskSky, Math.min(1, t * 2));
        if (t > 0.5) _workColor.lerp(_nightSky, (t - 0.5) * 2);
      } else {
        _workColor.copy(_nightSky);
      }

      (scene.background as THREE.Color).copy(_workColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_workColor);
        scene.fog.density = THREE.MathUtils.lerp(0.0029, 0.0044, nightness);
      }

      // Key light tracks Sun during day, soft cool Moon during night
      if (daylight > 0.12) {
        keyLight.position.set(
          THREE.MathUtils.clamp(sunCos * 95, -95, 95),
          Math.max(22, sunSin * 95),
          45,
        );
        const warmth = THREE.MathUtils.clamp(1 - sunSin * 1.4, 0, 1);
        keyLight.color.copy(_sunColorDay).lerp(_sunColorWarm, warmth * 0.75);
        keyLight.intensity = THREE.MathUtils.lerp(0.55, 2.05, daylight);
      } else {
        keyLight.position.set(-45, 70, -35);
        keyLight.color.copy(_moonLightColor);
        keyLight.intensity = 0.62;
      }

      // Hemisphere & Fill
      hemiLight.color.copy(_hemiSkyNight).lerp(_hemiSkyDay, daylight);
      hemiLight.groundColor.copy(_hemiGroundNight).lerp(_hemiGroundDay, daylight);
      hemiLight.intensity = THREE.MathUtils.lerp(0.45, 0.9, daylight);
      fillLight.intensity = THREE.MathUtils.lerp(0.22, 0.45, daylight);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.22, 0.65, daylight);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.1, daylight);

      // Night Lights & Building Window Glow!
      const glowFactor = THREE.MathUtils.smoothstep(nightness, 0.25, 0.85);
      campus.windowMaterials.forEach((m) => {
        m.emissiveIntensity = glowFactor * 1.35;
      });
      campus.lampBulbMaterials.forEach((m) => {
        m.emissiveIntensity = glowFactor * 2.2;
      });
      campus.signGlowMaterials.forEach((m) => {
        m.emissiveIntensity = glowFactor * 0.72;
      });
      campus.nightLights.forEach((pl) => {
        pl.intensity = glowFactor * 18;
      });

      // Stars & Clouds opacity
      campus.starsMaterial.opacity = glowFactor * 0.95;
      campus.starsPoints.visible = glowFactor > 0.02;
      campus.cloudMaterials.forEach((cm) => {
        cm.opacity = THREE.MathUtils.lerp(0.9, 0.16, nightness);
        cm.color.setHex(daylight > 0.4 ? 0xffffff : 0x64748b);
      });
    };

    // 10. Animation & Projection Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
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
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Update Day/Night lighting smoothly
      applyTimeOfDay(timeRef.current);

      // Smooth damped camera transition when selecting a location
      if (transitionRef.current.active) {
        _targetGoal.set(...transitionRef.current.target);
        _camGoal.set(...transitionRef.current.cameraPos);

        const lambda = 4.6;
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, lambda, delta);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, lambda, delta);

        if (
          camera.position.distanceTo(_camGoal) < 0.15 &&
          controls.target.distanceTo(_targetGoal) < 0.1
        ) {
          transitionRef.current.active = false;
        }
      }

      controls.update();

      // Animate waving Thai Flag
      const flagPos = campus.flagMesh.geometry.attributes.position;
      const orig = campus.flagOriginalPositions;
      for (let i = 0; i < flagPos.count; i++) {
        const x = orig[i * 3];
        const y = orig[i * 3 + 1];
        const waveAmp = (x / 3.6) * 0.24;
        const z = Math.sin(x * 2.2 - elapsed * 5.2 + y * 0.6) * waveAmp;
        flagPos.setZ(i, z);
      }
      flagPos.needsUpdate = true;

      // Animate Cars on Front Highway
      campus.cars.forEach((car) => {
        car.group.position.x += car.speed * car.dir * delta;
        if (car.dir === 1 && car.group.position.x > car.max) {
          car.group.position.x = car.min;
        } else if (car.dir === -1 && car.group.position.x < car.min) {
          car.group.position.x = car.max;
        }
      });

      // Animate Drifting Clouds
      campus.clouds.forEach((cl) => {
        cl.group.position.x += cl.speed * delta;
        if (cl.group.position.x > cl.maxX) cl.group.position.x = cl.minX;
      });

      // Render 3D Scene
      renderer.render(scene, camera);

      // Update Floating Thai Building Labels (projected 3D -> 2D)
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const camDist = camera.position.distanceTo(controls.target);

      locationsRef.current.forEach((loc) => {
        const el = labelRefs.current[loc.id];
        if (!el) return;

        if (!showLabelsRef.current) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const isSelected = selectedIdRef.current === loc.id;
        // Hide low-priority labels when zoomed far out to keep map tidy
        const visibleByZoom =
          isSelected ||
          loc.priority === 1 ||
          (loc.priority === 2 && camDist < 105) ||
          (loc.priority === 3 && camDist < 68);

        if (!visibleByZoom) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        _projVec.set(...loc.labelPos);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const sx = ((_projVec.x + 1) / 2) * cw;
        const sy = ((-_projVec.y + 1) / 2) * ch;
        const edgePad = cw < 640 ? 22 : 40;

        if (sx < edgePad || sx > cw - edgePad || sy < edgePad || sy > ch - edgePad) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      });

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
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelTransition);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      campus.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isNight = timeOfDay < 6.5 || timeOfDay >= 18.2;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Floating Thai Building Labels Layer (no backdrop-filter over WebGL!) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {locations.map((loc) => {
          const isSelected = selectedLocationId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelRefs.current[loc.id] = el;
              }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectLocation(loc);
              }}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 will-change-transform transition-opacity duration-150 group focus:outline-none`}
            >
              <span
                className={`flex items-center gap-1.5 px-2 py-0.5 text-[11px] sm:px-2.5 sm:py-1 sm:text-xs rounded-lg font-medium whitespace-nowrap shadow-md border transition-transform duration-150 group-hover:scale-105 ${
                  isSelected
                    ? 'bg-amber-500 text-white border-amber-300 shadow-lg scale-105'
                    : isNight
                      ? 'bg-slate-900/92 text-slate-100 border-slate-700 hover:bg-slate-800'
                      : 'bg-white/95 text-slate-800 border-slate-200/90 hover:bg-amber-50'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: isSelected ? '#ffffff' : loc.accentColor }}
                />
                <span>{loc.shortName}</span>
              </span>
              {/* Subtle pointer stem */}
              <span
                className={`block mx-auto w-0.5 h-2.5 ${
                  isSelected ? 'bg-amber-400' : isNight ? 'bg-slate-500/80' : 'bg-slate-400/80'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
