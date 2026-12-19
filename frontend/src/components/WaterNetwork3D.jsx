import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// Illustrative 3D coordinates on the 18 x 11 ground plane (DEMO DATA, not actual GIS)
const ZONE_3D_POS = {
  Z1: { x: -1.2, z: -2.6 },
  Z2: { x: -2.6, z: 2.4 },
  Z3: { x: 4.8, z: 2.2 },
  Z4: { x: 2.2, z: -0.6 },
  Z5: { x: -5.2, z: 0.4 },
}

const WTP_POS = { x: -5.6, z: -3.2 }
const BOOSTER_POS = { x: 0.8, z: 0.9 }

export default function WaterNetwork3D({
  zones = [],
  telemetry = [],
  alerts = [],
  selectedZoneId,
  onSelectZone,
  cameraPreset = 'iso',
  mapOpacity = 0.9,
}) {
  const mountRef = useRef(null)
  const sceneStateRef = useRef({
    tankMeshes: {},
    pipeLines: {},
    controls: null,
    camera: null,
  })

  // Apply camera presets when button clicked
  useEffect(() => {
    const { camera, controls } = sceneStateRef.current
    if (!camera || !controls) return
    if (cameraPreset === 'top') {
      camera.position.set(0, 14.5, 0.01)
    } else if (cameraPreset === 'low') {
      camera.position.set(0, 5.2, 11.5)
    } else {
      camera.position.set(0, 9.5, 10.5)
    }
    controls.target.set(0, 0.3, 0)
    controls.update()
  }, [cameraPreset])

  // Update dynamic tank levels, colors, and selection rings without rebuilding WebGL context
  useEffect(() => {
    const { tankMeshes, pipeLines, mapMaterial } = sceneStateRef.current
    if (mapMaterial) {
      mapMaterial.opacity = mapOpacity
    }

    zones.forEach((z) => {
      const entry = tankMeshes[z.zone_id]
      const pipe = pipeLines[z.zone_id]
      if (!entry) return

      const t = telemetry.find((item) => item.zone_id === z.zone_id)
      const zAlerts = alerts.filter((a) => a.zone_id === z.zone_id)
      const isCritical = zAlerts.some((a) => a.severity === 'high')
      const isWarning = zAlerts.some((a) => a.severity === 'medium')
      const isSelected = selectedZoneId === z.zone_id

      const pct = Math.max(8, Math.min(100, t?.tank_level_pct ?? 70)) / 100
      entry.waterMesh.scale.y = pct
      entry.waterMesh.position.y = 0.72 + (pct * 0.95) / 2

      const statusHex = isCritical ? 0xef4444 : isWarning ? 0xf59e0b : 0x0ea5e9
      entry.waterMat.color.setHex(isCritical ? 0xf87171 : 0x38bdf8)
      entry.ringMat.color.setHex(isSelected ? 0xffffff : statusHex)
      entry.ringMesh.scale.setScalar(isSelected ? 1.25 : 1.0)
      entry.shellMat.color.setHex(isSelected ? 0x38bdf8 : 0x94a3b8)

      if (pipe) {
        pipe.mat.color.setHex(statusHex)
        pipe.particleMat.color.setHex(isCritical ? 0xfca5a5 : 0x7dd3fc)
      }
    })
  }, [zones, telemetry, alerts, selectedZoneId, mapOpacity])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    const width = container.clientWidth || 800
    const height = container.clientHeight || 480

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x061224)
    scene.fog = new THREE.FogExp2(0x061224, 0.024)

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100)
    camera.position.set(0, 9.5, 10.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 5
    controls.maxDistance = 24
    controls.target.set(0, 0.3, 0)

    sceneStateRef.current.camera = camera
    sceneStateRef.current.controls = controls

    // Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.85)
    scene.add(ambient)

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35)
    dirLight.position.set(8, 14, 10)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.width = 1024
    dirLight.shadow.mapSize.height = 1024
    scene.add(dirLight)

    const rimLight = new THREE.PointLight(0x38bdf8, 1.2, 26)
    rimLight.position.set(-7, 5, -5)
    scene.add(rimLight)

    // Base 3D Platform Slab
    const slabGeo = new THREE.BoxGeometry(18.4, 0.35, 11.4)
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x0b1e3b,
      roughness: 0.7,
      metalness: 0.2,
    })
    const slab = new THREE.Mesh(slabGeo, slabMat)
    slab.position.y = -0.2
    slab.receiveShadow = true
    scene.add(slab)

    // Butibori Map Ground Plane
    const textureLoader = new THREE.TextureLoader()
    const mapTex = textureLoader.load('/butibori-map.jpg')
    mapTex.colorSpace = THREE.SRGBColorSpace
    const mapGeo = new THREE.PlaneGeometry(18, 11)
    const mapMat = new THREE.MeshStandardMaterial({
      map: mapTex,
      transparent: true,
      opacity: mapOpacity,
      roughness: 0.85,
    })
    const mapPlane = new THREE.Mesh(mapGeo, mapMat)
    mapPlane.rotation.x = -Math.PI / 2
    mapPlane.position.y = 0.01
    mapPlane.receiveShadow = true
    scene.add(mapPlane)
    sceneStateRef.current.mapMaterial = mapMat

    // Subtle Blueprint Grid above map
    const grid = new THREE.GridHelper(18, 18, 0x1d4ed8, 0x1e3a5f)
    grid.position.y = 0.02
    grid.material.opacity = 0.22
    grid.material.transparent = true
    scene.add(grid)

    // 3D Main Water Treatment Plant (WTP)
    const wtpGroup = new THREE.Group()
    wtpGroup.position.set(WTP_POS.x, 0, WTP_POS.z)
    const wtpBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.45, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 })
    )
    wtpBasin.position.y = 0.24
    wtpBasin.castShadow = true
    wtpGroup.add(wtpBasin)

    const wtpWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.32, 32),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.35 })
    )
    wtpWater.position.y = 0.34
    wtpGroup.add(wtpWater)

    const wtpBuilding = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.75, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 })
    )
    wtpBuilding.position.set(-1.1, 0.38, 0)
    wtpBuilding.castShadow = true
    wtpGroup.add(wtpBuilding)
    scene.add(wtpGroup)

    // 3D Booster Pump Station #2
    const boosterGroup = new THREE.Group()
    boosterGroup.position.set(BOOSTER_POS.x, 0, BOOSTER_POS.z)
    const boosterBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.6, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
    )
    boosterBody.position.y = 0.3
    boosterBody.castShadow = true
    boosterGroup.add(boosterBody)
    const boosterBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 })
    )
    boosterBeacon.position.y = 0.72
    boosterGroup.add(boosterBeacon)
    scene.add(boosterGroup)

    // Interactive 3D Elevated Tanks & Pipelines for Z1-Z5
    const clickableTargets = []
    const flowParticles = []

    const addPipeline = (from, to, zoneId) => {
      const midX = (from.x + to.x) / 2
      const midZ = (from.z + to.z) / 2
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(from.x, 0.22, from.z),
        new THREE.Vector3(midX, 0.34, midZ),
        new THREE.Vector3(to.x, 0.22, to.z),
      ])
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.085, 10, false)
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat)
      tubeMesh.castShadow = true
      scene.add(tubeMesh)

      const particleMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      const particles = []
      for (let i = 0; i < 3; i += 1) {
        const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), particleMat)
        scene.add(pMesh)
        particles.push({ mesh: pMesh, offset: i / 3 })
      }
      flowParticles.push({ curve, particles })

      if (zoneId) {
        sceneStateRef.current.pipeLines[zoneId] = { mat: tubeMat, particleMat }
      }
    }

    // Main trunk from WTP to Booster
    addPipeline(WTP_POS, BOOSTER_POS, null)

    zones.forEach((z) => {
      const pos = ZONE_3D_POS[z.zone_id]
      if (!pos) return

      const tankGroup = new THREE.Group()
      tankGroup.position.set(pos.x, 0, pos.z)

      // Zone pad on ground
      const padMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.15, 0.05, 28),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.72 })
      )
      padMesh.position.y = 0.03
      tankGroup.add(padMesh)

      // Glowing status ring
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 12, 36), ringMat)
      ringMesh.rotation.x = Math.PI / 2
      ringMesh.position.y = 0.07
      tankGroup.add(ringMesh)

      // 4 Support pillars
      const pillarGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.7, 10)
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 })
      ;[
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(pillarGeo, pillarMat)
        pillar.position.set(px, 0.35, pz)
        pillar.castShadow = true
        tankGroup.add(pillar)
      })

      // Translucent outer tank cylinder
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.35,
        roughness: 0.15,
        metalness: 0.1,
      })
      const shellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.05, 28), shellMat)
      shellMesh.position.y = 1.22
      shellMesh.userData = { zoneId: z.zone_id }
      tankGroup.add(shellMesh)
      clickableTargets.push(shellMesh)

      // Inner dynamic water column
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
      const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.95, 24), waterMat)
      waterMesh.position.y = 1.15
      waterMesh.userData = { zoneId: z.zone_id }
      tankGroup.add(waterMesh)
      clickableTargets.push(waterMesh)

      // Tank cap
      const capMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.08, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 })
      )
      capMesh.position.y = 1.78
      capMesh.castShadow = true
      tankGroup.add(capMesh)

      scene.add(tankGroup)
      sceneStateRef.current.tankMeshes[z.zone_id] = {
        waterMesh,
        waterMat,
        ringMesh,
        ringMat,
        shellMat,
      }

      const startPos = z.zone_id === 'Z3' || z.zone_id === 'Z4' ? BOOSTER_POS : WTP_POS
      addPipeline(startPos, pos, z.zone_id)
    })

    // Raycaster for clicking 3D tanks
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const handlePointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY }
    }

    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y)
      if (dist > 6) return // ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickableTargets, false)
      if (hits.length > 0 && hits[0].object.userData?.zoneId) {
        onSelectZone?.(hits[0].object.userData.zoneId)
      }
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)

    // Animation loop
    let animId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()

      flowParticles.forEach(({ curve, particles }) => {
        particles.forEach((p) => {
          const t = (elapsed * 0.32 + p.offset) % 1
          curve.getPointAt(t, p.mesh.position)
        })
      })

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    resizeObserver.observe(container)

    return () => {
      cancelAnimationFrame(animId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [zones]) // Rebuild scene only if zone list changes

  return (
    <div
      ref={mountRef}
      className="h-[460px] w-full cursor-grab active:cursor-grabbing sm:h-[520px]"
    />
  )
}
