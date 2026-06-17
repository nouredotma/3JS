import * as THREE from "three"

export type TreeSlot = {
  x: number
  z: number
  scale: number
  rotation: number
  variant: number
  trunkTone: number
  foliageTone: number
  leanX: number
  leanZ: number
}

type CrownLayer = {
  y: number
  radius: number
  height: number
  offsetX?: number
  offsetZ?: number
}

type TreeProfile = {
  height: number
  trunkRadius: number
  trunkLength: number
  coniferLayers: CrownLayer[]
  broadLayers: CrownLayer[]
  birch?: boolean
}

const TREE_PROFILES: TreeProfile[] = [
  {
    height: 10.5,
    trunkRadius: 0.13,
    trunkLength: 0.52,
    coniferLayers: [
      { y: 0.54, radius: 2.35, height: 2.9 },
      { y: 0.7, radius: 1.85, height: 2.5 },
      { y: 0.84, radius: 1.35, height: 2.1 },
      { y: 0.95, radius: 0.85, height: 1.6 },
    ],
    broadLayers: [],
  },
  {
    height: 7.2,
    trunkRadius: 0.3,
    trunkLength: 0.42,
    coniferLayers: [],
    broadLayers: [
      { y: 0.72, radius: 2.6, height: 2.4, offsetX: 0 },
      { y: 0.8, radius: 2.0, height: 1.9, offsetX: 0.55, offsetZ: 0.2 },
      { y: 0.76, radius: 1.75, height: 1.7, offsetX: -0.45, offsetZ: -0.25 },
    ],
  },
  {
    height: 13,
    trunkRadius: 0.11,
    trunkLength: 0.48,
    coniferLayers: [
      { y: 0.5, radius: 2.1, height: 3.2 },
      { y: 0.66, radius: 1.65, height: 2.8 },
      { y: 0.8, radius: 1.2, height: 2.4 },
      { y: 0.92, radius: 0.75, height: 1.9 },
    ],
    broadLayers: [],
  },
  {
    height: 8.5,
    trunkRadius: 0.09,
    trunkLength: 0.58,
    coniferLayers: [],
    broadLayers: [
      { y: 0.82, radius: 1.35, height: 1.5, offsetX: 0 },
      { y: 0.9, radius: 1.0, height: 1.2, offsetX: 0.25, offsetZ: 0.15 },
    ],
    birch: true,
  },
]

const TRUNK_TONES = [
  new THREE.Color("#3f2d1e"),
  new THREE.Color("#4a3424"),
  new THREE.Color("#352518"),
  new THREE.Color("#5c4030"),
]

const BIRCH_TRUNK = new THREE.Color("#e6e2da")
const BIRCH_MARK = new THREE.Color("#8a8478")

const FOLIAGE_TONES = [
  new THREE.Color("#1b4a2e"),
  new THREE.Color("#245c38"),
  new THREE.Color("#2f6b42"),
  new THREE.Color("#1e5234"),
  new THREE.Color("#3a7a4f"),
]

const FOLIAGE_HIGHLIGHTS = [
  new THREE.Color("#3d8a55"),
  new THREE.Color("#4a9a62"),
  new THREE.Color("#5cab70"),
]

let barkTexture: THREE.CanvasTexture | null = null

export function createBarkTexture() {
  if (barkTexture) return barkTexture

  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  ctx.fillStyle = "#3f2d1e"
  ctx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 140; i++) {
    const shade = 28 + Math.floor(Math.random() * 30)
    ctx.strokeStyle = `rgb(${shade + 20}, ${shade + 8}, ${shade})`
    ctx.lineWidth = 0.6 + Math.random() * 1.8
    ctx.beginPath()
    const x = Math.random() * 256
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(
      x + (Math.random() - 0.5) * 30,
      85,
      x + (Math.random() - 0.5) * 30,
      170,
      x + (Math.random() - 0.5) * 20,
      256,
    )
    ctx.stroke()
  }

  for (let i = 0; i < 600; i++) {
    const shade = 35 + Math.floor(Math.random() * 40)
    ctx.fillStyle = `rgba(${shade + 12}, ${shade + 4}, ${shade - 4}, 0.18)`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }

  barkTexture = new THREE.CanvasTexture(canvas)
  barkTexture.wrapS = THREE.RepeatWrapping
  barkTexture.wrapT = THREE.RepeatWrapping
  barkTexture.repeat.set(1.2, 3.5)
  barkTexture.colorSpace = THREE.SRGBColorSpace
  return barkTexture
}

export function createTreeSlot(
  cameraX: number,
  cameraZ: number,
  randomRange: (min: number, max: number) => number,
  forestHalfWidth = 35,
  spawnAheadMin = 35,
  spawnAheadMax = 110,
): TreeSlot {
  return {
    x: cameraX + randomRange(-forestHalfWidth, forestHalfWidth),
    z: cameraZ - randomRange(spawnAheadMin, spawnAheadMax),
    scale: randomRange(0.78, 1.42),
    rotation: Math.random() * Math.PI * 2,
    variant: Math.floor(Math.random() * TREE_PROFILES.length),
    trunkTone: Math.floor(Math.random() * TRUNK_TONES.length),
    foliageTone: Math.floor(Math.random() * FOLIAGE_TONES.length),
    leanX: (Math.random() - 0.5) * 0.05,
    leanZ: (Math.random() - 0.5) * 0.04,
  }
}

function hideInstance(dummy: THREE.Object3D, x: number, z: number) {
  dummy.position.set(x, -1000, z)
  dummy.scale.set(0.0001, 0.0001, 0.0001)
  dummy.rotation.set(0, 0, 0)
  dummy.updateMatrix()
}

function setTrunkMatrix(
  dummy: THREE.Object3D,
  tree: TreeSlot,
  profile: TreeProfile,
) {
  const height = profile.height * tree.scale
  const radius = profile.trunkRadius * tree.scale
  const lean = tree.leanX

  dummy.position.set(tree.x, height * profile.trunkLength * 0.5, tree.z)
  dummy.rotation.set(lean, tree.rotation, tree.leanZ)
  dummy.scale.set(radius * 1.15, height * profile.trunkLength, radius)
  dummy.updateMatrix()
}

function setConiferLayerMatrix(
  dummy: THREE.Object3D,
  tree: TreeSlot,
  profile: TreeProfile,
  layer: CrownLayer | undefined,
  x: number,
  z: number,
) {
  if (!layer) {
    hideInstance(dummy, x, z)
    return
  }

  const height = profile.height * tree.scale
  dummy.position.set(
    tree.x,
    height * layer.y,
    tree.z,
  )
  dummy.rotation.set(0, tree.rotation, 0)
  dummy.scale.set(
    layer.radius * tree.scale,
    layer.height * tree.scale,
    layer.radius * tree.scale,
  )
  dummy.updateMatrix()
}

function setBroadLayerMatrix(
  dummy: THREE.Object3D,
  tree: TreeSlot,
  profile: TreeProfile,
  layer: CrownLayer | undefined,
  x: number,
  z: number,
) {
  if (!layer) {
    hideInstance(dummy, x, z)
    return
  }

  const height = profile.height * tree.scale
  const offsetX = (layer.offsetX ?? 0) * tree.scale
  const offsetZ = (layer.offsetZ ?? 0) * tree.scale
  const cos = Math.cos(tree.rotation)
  const sin = Math.sin(tree.rotation)

  dummy.position.set(
    tree.x + offsetX * cos - offsetZ * sin,
    height * layer.y,
    tree.z + offsetX * sin + offsetZ * cos,
  )
  dummy.rotation.set(0, tree.rotation, 0)
  const size = layer.radius * tree.scale
  dummy.scale.set(size, layer.height * tree.scale, size * 0.92)
  dummy.updateMatrix()
}

export function updateTreeInstances(
  trunkMesh: THREE.InstancedMesh,
  coniferMeshes: THREE.InstancedMesh[],
  broadMeshes: THREE.InstancedMesh[],
  trees: TreeSlot[],
  dummy: THREE.Object3D,
) {
  trees.forEach((tree, index) => {
    const profile = TREE_PROFILES[tree.variant] ?? TREE_PROFILES[0]
    const trunkColor = profile.birch
      ? BIRCH_TRUNK.clone().lerp(BIRCH_MARK, tree.trunkTone * 0.08)
      : TRUNK_TONES[tree.trunkTone % TRUNK_TONES.length].clone()

    setTrunkMatrix(dummy, tree, profile)
    trunkMesh.setMatrixAt(index, dummy.matrix)
    trunkMesh.setColorAt(index, trunkColor)

    const foliageBase = FOLIAGE_TONES[tree.foliageTone % FOLIAGE_TONES.length]
    const foliageTop = FOLIAGE_HIGHLIGHTS[tree.foliageTone % FOLIAGE_HIGHLIGHTS.length]

    coniferMeshes.forEach((mesh, layerIndex) => {
      const layer = profile.coniferLayers[layerIndex]
      setConiferLayerMatrix(dummy, tree, profile, layer, tree.x, tree.z)
      mesh.setMatrixAt(index, dummy.matrix)

      if (layer) {
        const tint = foliageBase.clone().lerp(foliageTop, layerIndex / 3)
        mesh.setColorAt(index, tint)
      }
    })

    broadMeshes.forEach((mesh, layerIndex) => {
      const layer = profile.broadLayers[layerIndex]
      setBroadLayerMatrix(dummy, tree, profile, layer, tree.x, tree.z)
      mesh.setMatrixAt(index, dummy.matrix)

      if (layer) {
        const tint = foliageBase.clone().lerp(foliageTop, 0.35 + layerIndex * 0.15)
        mesh.setColorAt(index, tint)
      }
    })
  })

  trunkMesh.instanceMatrix.needsUpdate = true
  if (trunkMesh.instanceColor) trunkMesh.instanceColor.needsUpdate = true

  coniferMeshes.forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  broadMeshes.forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
}

export function createTrunkGeometry() {
  return new THREE.CylinderGeometry(1, 1.28, 1, 12)
}

export function createConiferGeometry() {
  return new THREE.ConeGeometry(1, 1.2, 12)
}

export function createBroadGeometry() {
  return new THREE.IcosahedronGeometry(1, 1)
}
