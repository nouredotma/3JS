"use client"

import { useMemo, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

const PETAL_COUNT = 420

function FallingPetals() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const petals = useMemo(() => {
    return Array.from({ length: PETAL_COUNT }, () => ({
      x: (Math.random() - 0.5) * 28,
      y: Math.random() * 18 + 2,
      z: (Math.random() - 0.5) * 16,
      speed: 0.4 + Math.random() * 0.9,
      drift: (Math.random() - 0.5) * 0.35,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() - 0.5) * 1.2,
      scale: 0.06 + Math.random() * 0.08,
    }))
  }, [])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return

    const time = state.clock.elapsedTime

    petals.forEach((petal, index) => {
      petal.y -= petal.speed * 0.02
      petal.x += Math.sin(time * 0.6 + index) * petal.drift * 0.01
      petal.spin += petal.spinSpeed * 0.01

      if (petal.y < -2) {
        petal.y = 16 + Math.random() * 4
        petal.x = (Math.random() - 0.5) * 28
      }

      dummy.position.set(petal.x, petal.y, petal.z)
      dummy.rotation.set(petal.spin, petal.spin * 0.5, petal.spin * 0.3)
      dummy.scale.set(petal.scale, petal.scale * 0.6, petal.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })

    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PETAL_COUNT]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#ffc8d8" transparent opacity={0.85} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

function BlossomTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.4, 8]} />
        <meshStandardMaterial color="#5c3d2e" roughness={0.9} />
      </mesh>
      {[0, 1, 2].map((layer) => (
        <mesh key={layer} position={[0, 2.8 + layer * 0.55, 0]} castShadow>
          <sphereGeometry args={[1.35 - layer * 0.22, 10, 10]} />
          <meshStandardMaterial
            color={layer === 0 ? "#ffb7c5" : layer === 1 ? "#ff9eb2" : "#ff8aa6"}
            roughness={0.75}
            metalness={0.02}
          />
        </mesh>
      ))}
    </group>
  )
}

function SceneContent() {
  return (
    <>
      <color attach="background" args={["#1a0f14"]} />
      <fog attach="fog" args={["#2a1520", 8, 32]} />
      <ambientLight intensity={0.45} color="#ffd6e0" />
      <hemisphereLight args={["#ffd0dc", "#1a1020", 0.6]} />
      <directionalLight position={[4, 8, 2]} intensity={0.9} color="#fff0f3" />
      <pointLight position={[-3, 4, -2]} intensity={0.4} color="#ff9eb2" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1f1420" roughness={1} />
      </mesh>

      <BlossomTree position={[-4.5, -0.5, -3]} />
      <BlossomTree position={[5, -0.5, -4]} />
      <BlossomTree position={[0.5, -0.5, -6]} />
      <FallingPetals />
    </>
  )
}

export default function BlossomScene() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <Canvas
        camera={{ position: [0, 2.2, 7], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false }}
      >
        <SceneContent />
      </Canvas>
      <div className="absolute inset-0 bg-gradient-to-b from-[#ffb7c520] via-transparent to-[#1a0f14cc]" />
    </div>
  )
}
