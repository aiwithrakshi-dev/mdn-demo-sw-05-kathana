/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const REEL_SLOTS = [
  { lang: "EN", hook: "Price reveal", winner: false, color: "#FF8A3D" },
  { lang: "KN", hook: "80:20 Peaberry", winner: true, color: "#C6F432" },
  { lang: "HI", hook: "3 Reasons", winner: false, color: "#7FB2F5" },
  { lang: "TA", hook: "Cast iron proof", winner: false, color: "#5CC98F" },
  { lang: "TE", hook: "Festive weave", winner: false, color: "#F2C14E" },
  { lang: "KN", hook: "Morning filter", winner: false, color: "#FF8A3D" },
  { lang: "EN", hook: "pH 5.5 cleanse", winner: false, color: "#5CC98F" },
  { lang: "HI", hook: "Bagru indigo", winner: false, color: "#7FB2F5" },
  { lang: "TA", hook: "Brass davara", winner: false, color: "#FF8A3D" },
];

function ReelGroup({ interactive }: { interactive: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  const cards = useMemo(() => {
    return REEL_SLOTS.map((slot, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const angle = (col - 1) * 0.34;
      const radius = 4.2;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius - radius + (slot.winner ? 0.45 : 0);
      const y = (1 - row) * 1.65;
      return { ...slot, x, y, z, rotY: -angle };
    });
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const targetRotY = interactive ? state.pointer.x * 0.1 : Math.sin(t * 0.35) * 0.08;
    const targetRotX = interactive ? -state.pointer.y * 0.06 : 0;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.05);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.05);
  });

  return (
    <group ref={groupRef}>
      {cards.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} rotation={[0, c.rotY, 0]}>
          {/* Phone bezel */}
          <mesh>
            <boxGeometry args={[0.92, 1.54, 0.06]} />
            <meshStandardMaterial color="#161920" roughness={0.45} metalness={0.25} />
          </mesh>
          {/* Screen surface */}
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[0.82, 1.42]} />
            <meshStandardMaterial color="#0E1014" roughness={0.6} />
          </mesh>
          {/* Accent top bar */}
          <mesh position={[0, 0.48, 0.04]}>
            <planeGeometry args={[0.68, 0.16]} />
            <meshBasicMaterial color={c.color} />
          </mesh>
          {/* Caption bar */}
          <mesh position={[0, -0.18, 0.04]}>
            <planeGeometry args={[0.68, 0.32]} />
            <meshBasicMaterial color="#1E222B" />
          </mesh>
          {/* Kesar playhead / CTA bar */}
          <mesh position={[0, -0.52, 0.04]}>
            <planeGeometry args={[0.68, 0.12]} />
            <meshBasicMaterial color={c.winner ? "#C6F432" : "#FF8A3D"} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function ReelWall3D({ className = "" }: { className?: string }) {
  const [canRender3D, setCanRender3D] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
    const saveData = Boolean(nav.connection?.saveData);
    let hasWebGL = false;
    try {
      const canvas = document.createElement("canvas");
      hasWebGL = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      hasWebGL = false;
    }
    setCanRender3D(hasWebGL && !reduced && !lowMem && !saveData);
  }, []);

  if (!canRender3D) {
    // Crisp token-driven static fallback (no WebGL / reduced motion / low memory)
    return (
      <div
        className={`relative rounded-[16px] bg-[var(--surface)] border border-[var(--line)] p-4 grid grid-cols-3 gap-3 ${className}`}
        aria-label="Preview wall of five-language vertical video ads"
      >
        {REEL_SLOTS.slice(0, 6).map((slot, i) => (
          <div
            key={i}
            className={`aspect-[9/16] rounded-[10px] bg-[var(--paper)] border p-2.5 flex flex-col justify-between ${
              slot.winner ? "border-[var(--winner)]" : "border-[var(--line)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="type-timecode text-[var(--ink-2)]">{slot.lang}</span>
              {slot.winner && <span className="w-2 h-2 rounded-full bg-[var(--winner)]" />}
            </div>
            <div className="type-label text-[var(--ink)]">{slot.hook}</div>
            <div className="h-1.5 rounded-full bg-[var(--primary)] w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-[16px] bg-[var(--paper)] border border-[var(--line)] overflow-hidden ${className}`}
      aria-label="Interactive 3D wall of Kathana vertical ad reels"
    >
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.4], fov: 44 }}>
        <color attach="background" args={["#0E1014"]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 5]} intensity={1.3} color="#FFE4D1" />
        <ReelGroup interactive />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-1.5 rounded-[6px] bg-[var(--surface)]/90 border border-[var(--line)]">
        <span className="type-timecode text-[var(--ink-2)]">9:16 REELS · 5 LANGUAGES</span>
        <span className="type-label text-[var(--winner)]">KN Price Reveal · Winner</span>
      </div>
    </div>
  );
}
