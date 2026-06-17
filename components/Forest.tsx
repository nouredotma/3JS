"use client"

import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Environment } from "@react-three/drei"
import * as THREE from "three"
import {
  createBarkTexture,
  createBroadGeometry,
  createConiferGeometry,
  createTreeSlot as buildTreeSlot,
  createTrunkGeometry,
  updateTreeInstances,
  type TreeSlot,
} from "@/lib/forest-trees"

const TREE_COUNT = 700
const BUSH_COUNT = 350
const FOREST_WIDTH = 70
const SPAWN_AHEAD_MIN = 35
const SPAWN_AHEAD_MAX = 110
const BEHIND_DISTANCE = 30
const SIDE_DISTANCE = FOREST_WIDTH / 2 + 12
const SCROLL_SPEED = 0.018
const KEY_SPEED = 0.35
const HORIZONTAL_SCROLL_SPEED = 0.014
const LOOK_SENSITIVITY = 0.003
const MAX_PITCH = Math.PI / 2 - 0.02

function getMovementAxes(yaw: number) {
  return {
    forwardX: -Math.sin(yaw),
    forwardZ: -Math.cos(yaw),
    rightX: Math.cos(yaw),
    rightZ: -Math.sin(yaw),
  }
}

function randomRange(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function createTreeSlot(cameraX: number, cameraZ: number): TreeSlot {
  return buildTreeSlot(
    cameraX,
    cameraZ,
    randomRange,
    FOREST_WIDTH / 2,
    SPAWN_AHEAD_MIN,
    SPAWN_AHEAD_MAX,
  )
}

function createBushSlot(cameraX: number, cameraZ: number) {
  return {
    x: cameraX + randomRange(-FOREST_WIDTH / 2, FOREST_WIDTH / 2),
    z: cameraZ - randomRange(8, SPAWN_AHEAD_MAX),
    scale: randomRange(0.35, 0.9),
    rotation: Math.random() * Math.PI * 2,
  }
}

function useForestMovement(
  targetX: React.MutableRefObject<number>,
  targetZ: React.MutableRefObject<number>,
  lookYaw: React.MutableRefObject<number>,
) {
  useEffect(() => {
    const pressed = new Set<string>()
    const movementKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"])

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { forwardX, forwardZ, rightX, rightZ } = getMovementAxes(lookYaw.current)
      const forwardMove = -event.deltaY * SCROLL_SPEED
      const strafeMove = event.deltaX * HORIZONTAL_SCROLL_SPEED

      targetX.current += forwardX * forwardMove + rightX * strafeMove
      targetZ.current += forwardZ * forwardMove + rightZ * strafeMove
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (movementKeys.has(event.key)) {
        event.preventDefault()
        pressed.add(event.key)
      }
    }

    const onKeyUp = (event: KeyboardEvent) => {
      pressed.delete(event.key)
    }

    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)

    const interval = window.setInterval(() => {
      const { forwardX, forwardZ, rightX, rightZ } = getMovementAxes(lookYaw.current)

      if (pressed.has("ArrowUp")) {
        targetX.current += forwardX * KEY_SPEED
        targetZ.current += forwardZ * KEY_SPEED
      }
      if (pressed.has("ArrowDown")) {
        targetX.current -= forwardX * KEY_SPEED
        targetZ.current -= forwardZ * KEY_SPEED
      }
      if (pressed.has("ArrowLeft")) {
        targetX.current -= rightX * KEY_SPEED
        targetZ.current -= rightZ * KEY_SPEED
      }
      if (pressed.has("ArrowRight")) {
        targetX.current += rightX * KEY_SPEED
        targetZ.current += rightZ * KEY_SPEED
      }
    }, 16)

    return () => {
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.clearInterval(interval)
    }
  }, [targetX, targetZ, lookYaw])
}

function usePointerLook(
  lookYaw: React.MutableRefObject<number>,
  lookPitch: React.MutableRefObject<number>,
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let dragging = false
    let lastX = 0
    let lastY = 0

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      dragging = true
      lastX = event.clientX
      lastY = event.clientY
      container.setPointerCapture(event.pointerId)
      container.style.cursor = "grabbing"
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return

      const deltaX = event.clientX - lastX
      const deltaY = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY

      lookYaw.current -= deltaX * LOOK_SENSITIVITY
      lookPitch.current = THREE.MathUtils.clamp(
        lookPitch.current - deltaY * LOOK_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      )
    }

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return
      dragging = false
      if (container.hasPointerCapture(event.pointerId)) {
        container.releasePointerCapture(event.pointerId)
      }
      container.style.cursor = "grab"
    }

    container.style.cursor = "grab"
    container.addEventListener("pointerdown", onPointerDown)
    container.addEventListener("pointermove", onPointerMove)
    container.addEventListener("pointerup", endDrag)
    container.addEventListener("pointercancel", endDrag)
    container.addEventListener("lostpointercapture", () => {
      dragging = false
      container.style.cursor = "grab"
    })

    return () => {
      container.removeEventListener("pointerdown", onPointerDown)
      container.removeEventListener("pointermove", onPointerMove)
      container.removeEventListener("pointerup", endDrag)
      container.removeEventListener("pointercancel", endDrag)
      container.style.cursor = ""
    }
  }, [lookYaw, lookPitch, containerRef])
}

function CameraRig({
  targetX,
  targetZ,
  lookYaw,
  lookPitch,
}: {
  targetX: React.MutableRefObject<number>
  targetZ: React.MutableRefObject<number>
  lookYaw: React.MutableRefObject<number>
  lookPitch: React.MutableRefObject<number>
}) {
  const { camera } = useThree()
  const currentX = useRef(0)
  const currentZ = useRef(0)

  useFrame((_, delta) => {
    currentX.current = THREE.MathUtils.damp(currentX.current, targetX.current, 6, delta)
    currentZ.current = THREE.MathUtils.damp(currentZ.current, targetZ.current, 6, delta)
    camera.position.set(currentX.current, 1.65, currentZ.current)
    camera.rotation.order = "YXZ"
    camera.rotation.y = lookYaw.current
    camera.rotation.x = lookPitch.current
  })

  return null
}

function setBushMatrices(
  mesh: THREE.InstancedMesh,
  bushes: { x: number; z: number; scale: number; rotation: number }[],
  dummy: THREE.Object3D,
) {
  bushes.forEach((bush, index) => {
    dummy.position.set(bush.x, 0.35 * bush.scale, bush.z)
    dummy.rotation.set(0, bush.rotation, 0)
    dummy.scale.set(1.1 * bush.scale, 0.8 * bush.scale, 1.1 * bush.scale)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  })

  mesh.instanceMatrix.needsUpdate = true
}

function InfiniteTrees({
  cameraX,
  cameraZ,
}: {
  cameraX: React.MutableRefObject<number>
  cameraZ: React.MutableRefObject<number>
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const coniferRef0 = useRef<THREE.InstancedMesh>(null)
  const coniferRef1 = useRef<THREE.InstancedMesh>(null)
  const coniferRef2 = useRef<THREE.InstancedMesh>(null)
  const coniferRef3 = useRef<THREE.InstancedMesh>(null)
  const broadRef0 = useRef<THREE.InstancedMesh>(null)
  const broadRef1 = useRef<THREE.InstancedMesh>(null)
  const broadRef2 = useRef<THREE.InstancedMesh>(null)
  const coniferRefs = [coniferRef0, coniferRef1, coniferRef2, coniferRef3]
  const broadRefs = [broadRef0, broadRef1, broadRef2]
  const bushRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const barkTexture = useMemo(() => createBarkTexture(), [])
  const trunkGeometry = useMemo(() => createTrunkGeometry(), [])
  const coniferGeometry = useMemo(() => createConiferGeometry(), [])
  const broadGeometry = useMemo(() => createBroadGeometry(), [])

  const trees = useRef<TreeSlot[]>(
    Array.from({ length: TREE_COUNT }, (_, index) =>
      createTreeSlot(0, index * -1.8),
    ),
  )

  const bushes = useRef(
    Array.from({ length: BUSH_COUNT }, (_, index) => createBushSlot(0, index * -2.4)),
  )

  const updateAllTrees = () => {
    const trunk = trunkRef.current
    const conifers = coniferRefs.map((ref) => ref.current).filter(Boolean) as THREE.InstancedMesh[]
    const broads = broadRefs.map((ref) => ref.current).filter(Boolean) as THREE.InstancedMesh[]
    if (!trunk || conifers.length !== 4 || broads.length !== 3) return
    updateTreeInstances(trunk, conifers, broads, trees.current, dummy)
  }

  useLayoutEffect(() => {
    updateAllTrees()
    if (bushRef.current) setBushMatrices(bushRef.current, bushes.current, dummy)
  }, [dummy])

  useFrame(() => {
    const camX = cameraX.current
    const camZ = cameraZ.current
    let treesUpdated = false
    let bushesUpdated = false

    trees.current.forEach((tree) => {
      if (tree.z > camZ + BEHIND_DISTANCE) {
        const next = createTreeSlot(camX, camZ)
        Object.assign(tree, next)
        treesUpdated = true
      } else if (tree.x < camX - SIDE_DISTANCE) {
        tree.x = camX + randomRange(SIDE_DISTANCE * 0.35, SIDE_DISTANCE)
        treesUpdated = true
      } else if (tree.x > camX + SIDE_DISTANCE) {
        tree.x = camX - randomRange(SIDE_DISTANCE * 0.35, SIDE_DISTANCE)
        treesUpdated = true
      }
    })

    bushes.current.forEach((bush) => {
      if (bush.z > camZ + BEHIND_DISTANCE * 0.8) {
        const next = createBushSlot(camX, camZ)
        bush.x = next.x
        bush.z = next.z
        bush.scale = next.scale
        bush.rotation = next.rotation
        bushesUpdated = true
      } else if (bush.x < camX - SIDE_DISTANCE) {
        bush.x = camX + randomRange(SIDE_DISTANCE * 0.35, SIDE_DISTANCE)
        bushesUpdated = true
      } else if (bush.x > camX + SIDE_DISTANCE) {
        bush.x = camX - randomRange(SIDE_DISTANCE * 0.35, SIDE_DISTANCE)
        bushesUpdated = true
      }
    })

    if (treesUpdated) updateAllTrees()
    if (bushesUpdated && bushRef.current) {
      setBushMatrices(bushRef.current, bushes.current, dummy)
    }
  })

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeometry, undefined, TREE_COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={barkTexture ?? undefined}
          roughness={0.94}
          metalness={0}
        />
      </instancedMesh>

      {coniferRefs.map((ref, index) => (
        <instancedMesh
          key={`conifer-${index}`}
          ref={ref}
          args={[coniferGeometry, undefined, TREE_COUNT]}
          castShadow
        >
          <meshStandardMaterial roughness={0.86} metalness={0.02} />
        </instancedMesh>
      ))}

      {broadRefs.map((ref, index) => (
        <instancedMesh
          key={`broad-${index}`}
          ref={ref}
          args={[broadGeometry, undefined, TREE_COUNT]}
          castShadow
        >
          <meshStandardMaterial roughness={0.9} metalness={0.01} />
        </instancedMesh>
      ))}

      <instancedMesh ref={bushRef} args={[undefined, undefined, BUSH_COUNT]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color="#2a5c3a" roughness={0.92} metalness={0} />
      </instancedMesh>
    </group>
  )
}

function ForestGround({
  cameraX,
  cameraZ,
}: {
  cameraX: React.MutableRefObject<number>
  cameraZ: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.position.set(cameraX.current, 0, cameraZ.current - 220)
  })

  return (
    <mesh ref={meshRef} position={[0, 0, -220]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[FOREST_WIDTH * 2.4, 520, 1, 1]} />
      <meshStandardMaterial color="#1a2e16" roughness={1} metalness={0} />
    </mesh>
  )
}

function ForestScene({
  targetX,
  targetZ,
  lookYaw,
  lookPitch,
}: {
  targetX: React.MutableRefObject<number>
  targetZ: React.MutableRefObject<number>
  lookYaw: React.MutableRefObject<number>
  lookPitch: React.MutableRefObject<number>
}) {
  return (
    <>
      <color attach="background" args={["#8eb8c8"]} />
      <fog attach="fog" args={["#9ec0cf", 18, 95]} />

      <ambientLight intensity={0.35} color="#b9d3c7" />
      <hemisphereLight args={["#c7e0d4", "#24351f", 0.55]} />
      <directionalLight
        castShadow
        position={[18, 28, 10]}
        intensity={1.35}
        color="#fff2d6"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={1}
        shadow-camera-far={120}
      />

      <Environment preset="forest" />
      <CameraRig
        targetX={targetX}
        targetZ={targetZ}
        lookYaw={lookYaw}
        lookPitch={lookPitch}
      />
      <ForestGround cameraX={targetX} cameraZ={targetZ} />
      <InfiniteTrees cameraX={targetX} cameraZ={targetZ} />
    </>
  )
}

export default function Forest() {
  const containerRef = useRef<HTMLDivElement>(null)
  const targetX = useRef(0)
  const targetZ = useRef(0)
  const lookYaw = useRef(0)
  const lookPitch = useRef(0)

  useForestMovement(targetX, targetZ, lookYaw)
  usePointerLook(lookYaw, lookPitch, containerRef)

  return (
    <div ref={containerRef} className="h-full w-full touch-none select-none">
      <Canvas
        shadows
        camera={{ position: [0, 1.65, 0], fov: 62, near: 0.1, far: 200 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false }}
      >
        <ForestScene
          targetX={targetX}
          targetZ={targetZ}
          lookYaw={lookYaw}
          lookPitch={lookPitch}
        />
      </Canvas>
    </div>
  )
}
