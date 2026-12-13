"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type Shape = "atom" | "globe" | "crystal" | "helix" | "beacon" | "knot" | "wave" | "lattice" | "gyroscope";
type SceneProps = { shape: Shape; color: string; energy: number; paused: boolean; reset: number; rotation: number; onUnavailable: () => void };

function OrbitRing({ radius, rotation, color }: { radius: number; rotation: [number, number, number]; color: string }) {
  return <mesh rotation={rotation}><torusGeometry args={[radius, .012, 8, 120]} /><meshBasicMaterial color={color} transparent opacity={.64} /></mesh>;
}

function Field({ shape, color, energy, paused, reset, rotation }: SceneProps) {
  const field = useRef<THREE.Group>(null);
  const satellites = useRef<THREE.Group>(null);
  const clock = useRef(0);
  const { invalidate } = useThree();
  const points = useMemo(() => {
    const positions = new Float32Array(150 * 3);
    for (let i = 0; i < 150; i++) {
      const angle = i * 2.39996;
      const y = 1 - (i / 149) * 2;
      const radius = Math.sqrt(1 - y * y);
      positions[i * 3] = Math.cos(angle) * radius * 2.7;
      positions[i * 3 + 1] = y * 2.7;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 2.7;
    }
    return positions;
  }, []);
  useEffect(() => { clock.current = 0; if (field.current) field.current.rotation.set(.1, 0, .1); invalidate(); }, [reset, invalidate]);
  useEffect(() => { invalidate(); }, [energy, paused, invalidate]);
  useFrame((state, delta) => {
    if (paused) return;
    clock.current += Math.min(delta, .05) * energy;
    if (field.current) {
      field.current.rotation.y = THREE.MathUtils.lerp(field.current.rotation.y, clock.current * .13 + state.pointer.x * .36, .045);
      field.current.rotation.x = THREE.MathUtils.lerp(field.current.rotation.x, .13 - state.pointer.y * .22, .045);
      field.current.position.y = Math.sin(clock.current * .55) * .065;
    }
    if (satellites.current) satellites.current.rotation.y = clock.current * .35;
  });

  return <group rotation={[0, rotation, 0]}><group ref={field} scale={.95 + (energy - 1) * .07}>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[points, 3]} /></bufferGeometry><pointsMaterial color={color} size={.025} transparent opacity={.55} sizeAttenuation /></points>
    {shape === "atom" && <>
      <mesh><icosahedronGeometry args={[.7, 2]} /><meshPhysicalMaterial color={color} metalness={.75} roughness={.16} emissive={color} emissiveIntensity={.2 * energy} /></mesh>
      <mesh scale={1.04}><icosahedronGeometry args={[.7, 1]} /><meshBasicMaterial color="#d8fdff" wireframe transparent opacity={.35} /></mesh>
      <OrbitRing radius={1.8} rotation={[1.1, .3, .2]} color={color} /><OrbitRing radius={1.8} rotation={[.3, .8, 1.1]} color="#bfa8ff" /><OrbitRing radius={1.8} rotation={[.9, -.8, -.4]} color="#ffd58f" />
      <group ref={satellites}>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i * 1.047) * 1.8, Math.sin(i * 1.047) * .9, Math.sin(i * 1.047) * 1.4]}><sphereGeometry args={[.065, 12, 12]} /><meshBasicMaterial color={i % 2 ? "#ffd58f" : color} /></mesh>)}</group>
    </>}
    {shape === "globe" && <>
      <mesh><icosahedronGeometry args={[1.65, 2]} /><meshBasicMaterial color={color} wireframe transparent opacity={.2} /></mesh>
      <mesh scale={.67}><icosahedronGeometry args={[1.65, 0]} /><meshPhysicalMaterial color={color} metalness={.85} roughness={.14} emissive={color} emissiveIntensity={.12} /></mesh>
      <OrbitRing radius={2.12} rotation={[1.3, 0, -.35]} color={color} />
      <group ref={satellites}>{Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 1.65, Math.sin(i * .85) * 1.25, Math.sin(i * 2.4) * 1.65]}><sphereGeometry args={[.065, 10, 10]} /><meshBasicMaterial color={i % 3 ? color : "#fff0bf"} /></mesh>)}</group>
    </>}
    {shape === "crystal" && <>
      {[0, 1, 2].map((i) => <group key={i} position={[(i - 1) * 1.1, i === 1 ? .3 : -.2, i === 1 ? .2 : -.4]} rotation={[.2, i * .7, .15]}><mesh scale={[.65, 1.25, .65]}><octahedronGeometry args={[1, 0]} /><meshPhysicalMaterial color={i === 1 ? color : "#a08de2"} metalness={.8} roughness={.15} emissive={color} emissiveIntensity={.08 * energy} /></mesh><mesh scale={[.69, 1.3, .69]}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color={color} wireframe transparent opacity={.5} /></mesh></group>)}
      <OrbitRing radius={2} rotation={[1.4, .1, -.15]} color={color} />
    </>}
    {shape === "helix" && <group rotation={[0, 0, -.3]}>
      {Array.from({ length: 22 }, (_, i) => {
        const y = (i - 10.5) * .16; const angle = i * .45;
        return <group key={i} position={[0, y, 0]}><mesh position={[Math.cos(angle) * .85, 0, Math.sin(angle) * .85]}><sphereGeometry args={[.09, 12, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.4} metalness={.65} roughness={.2} /></mesh><mesh position={[-Math.cos(angle) * .85, 0, -Math.sin(angle) * .85]}><sphereGeometry args={[.09, 12, 12]} /><meshStandardMaterial color="#c2a0ff" emissive="#a277ff" emissiveIntensity={.4} /></mesh><mesh rotation={[0, -angle, Math.PI / 2]}><cylinderGeometry args={[.012, .012, 1.7, 6]} /><meshBasicMaterial color={color} transparent opacity={.26} /></mesh></group>;
      })}
      <OrbitRing radius={1.6} rotation={[0, .6, 0]} color="#b8a0ff" />
    </group>}
    {shape === "beacon" && <>
      <mesh rotation={[0, .3, Math.PI / 4]}><octahedronGeometry args={[.75, 0]} /><meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={.22 * energy} metalness={.8} roughness={.15} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => <group key={i} position={[0, (i - 2) * .45, 0]}><OrbitRing radius={.8 + Math.abs(i - 2) * .42} rotation={[Math.PI / 2, 0, 0]} color={i % 2 ? "#c6a2ff" : color} /></group>)}
      <mesh><cylinderGeometry args={[.008, .008, 4.5, 8]} /><meshBasicMaterial color={color} transparent opacity={.4} /></mesh>
    </>}
    {shape === "knot" && <>
      <mesh><torusKnotGeometry args={[1.05, .23, 160, 18, 2, 3]} /><meshPhysicalMaterial color={color} metalness={.9} roughness={.18} emissive={color} emissiveIntensity={.1} /></mesh>
      <mesh scale={1.025}><torusKnotGeometry args={[1.05, .23, 96, 9, 2, 3]} /><meshBasicMaterial color={color} wireframe transparent opacity={.2} /></mesh>
      <OrbitRing radius={2} rotation={[1.2, -.25, .4]} color="#bda0ff" />
    </>}
    {shape === "wave" && <group rotation={[.3, .2, -.2]}>
      {Array.from({ length: 17 }, (_, i) => <mesh key={i} position={[(i - 8) * .18, Math.sin(i * .5) * .28, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1, 1, .6 + energy * .3]}><torusGeometry args={[.85 + Math.sin(i * .5) * .3, .016, 8, 80]} /><meshBasicMaterial color={i % 4 ? color : "#d8b4ff"} transparent opacity={.5 + i * .02} /></mesh>)}
    </group>}
    {shape === "lattice" && <group rotation={[.35,.4,.1]}>{Array.from({ length: 27 }, (_, i) => { const x = i % 3 - 1, y = Math.floor(i / 3) % 3 - 1, z = Math.floor(i / 9) - 1; return <group key={i} position={[x * 1.1,y * 1.1,z * 1.1]}><mesh><sphereGeometry args={[.1,12,12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.5} metalness={.7} roughness={.2} /></mesh>{x < 1 && <mesh position={[.55,0,0]} rotation={[0,0,Math.PI / 2]}><cylinderGeometry args={[.012,.012,1.1,6]} /><meshBasicMaterial color={color} transparent opacity={.4} /></mesh>}{y < 1 && <mesh position={[0,.55,0]}><cylinderGeometry args={[.012,.012,1.1,6]} /><meshBasicMaterial color={color} transparent opacity={.4} /></mesh>}{z < 1 && <mesh position={[0,0,.55]} rotation={[Math.PI / 2,0,0]}><cylinderGeometry args={[.012,.012,1.1,6]} /><meshBasicMaterial color={color} transparent opacity={.4} /></mesh>}</group>; })}</group>}
    {shape === "gyroscope" && <><mesh><sphereGeometry args={[.48,24,24]} /><meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={.1 * energy} metalness={.9} roughness={.15} /></mesh><group ref={satellites}><OrbitRing radius={1} rotation={[.3,.1,0]} color={color} /><OrbitRing radius={1.45} rotation={[1.2,.5,.2]} color="#b9a0ff" /><OrbitRing radius={1.9} rotation={[.5,1.2,.8]} color={color} /></group><mesh rotation={[.2,0,.5]}><cylinderGeometry args={[.018,.018,4.1,12]} /><meshStandardMaterial color="#b2e3da" metalness={.9} roughness={.15} /></mesh></>}
  </group></group>;
}

export default function PortalScene(props: SceneProps) {
  const [supported, setSupported] = useState(false);
  const onUnavailable = props.onUnavailable;
  useEffect(() => {
    // Three requires WebGL2. Probe once and release the temporary context; never
    // use a mounted canvas fallback as evidence of a renderer failure.
    const probe = document.createElement("canvas");
    try {
      const context = probe.getContext("webgl2");
      if (!context) { onUnavailable(); return; }
      context.getExtension("WEBGL_lose_context")?.loseContext();
      const timer = window.setTimeout(() => setSupported(true), 0);
      return () => clearTimeout(timer);
    } catch { onUnavailable(); }
  }, [onUnavailable]);
  if (!supported) return <div className="scene-unavailable">Opening your 3D field…</div>;
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, .1, 6.2], fov: 43 }} frameloop={props.paused ? "demand" : "always"} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} fallback={<span>3D is unavailable. Choose the lightweight visual.</span>} onCreated={({ gl }) => { gl.domElement.dataset.renderer = "sciloop-three"; }}>
    <ambientLight intensity={.4} /><pointLight position={[-3, 3, 4]} color={props.color} intensity={24 * props.energy} /><pointLight position={[3, -1, 2]} color="#b798ff" intensity={16} /><directionalLight position={[0, 4, 3]} color="#ffffff" intensity={2} />
    <Field {...props} />
  </Canvas>;
}
