import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// Illustrative 3D coordinates on the 22 x 13.5 ground plane (DEMO DATA, not actual GIS)
const ZONE_3D_POS = {
  Z1: { x: -1.5, z: -3.2 },
  Z2: { x: -3.2, z: 3.0 },
  Z3: { x: 6.0, z: 2.6 },
  Z4: { x: 2.7, z: -0.7 },
  Z5: { x: -6.4, z: 0.5 },
}

const WTP_POS = { x: -6.9, z: -3.9 }
const BOOSTER_POS = { x: 1.0, z: 1.1 }

function drawZoneLabelCanvas(canvas, { zoneId, tankPct, pressureBar, status, isSelected }) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  const accent =
    status === 'critical' ? '#ef4444' : status === 'warning' ? '#f59e0b' : '#38bdf8'

  // Rounded pill card
  const r = 18
  ctx.save()
  ctx.fillStyle = isSelected ? 'rgba(14, 116, 144, 0.94)' : 'rgba(7, 21, 43, 0.88)'
  ctx.strokeStyle = isSelected ? '#ffffff' : accent
  ctx.lineWidth = isSelected ? 4 : 3
  ctx.beginPath()
  ctx.roundRect(6, 6, w - 12, h - 18, r)
  ctx.fill()
  ctx.stroke()

  // Pointer triangle
  ctx.beginPath()
  ctx.moveTo(w / 2 - 10, h - 12)
  ctx.lineTo(w / 2 + 10, h - 12)
  ctx.lineTo(w / 2, h - 2)
  ctx.closePath()
  ctx.fillStyle = isSelected ? '#ffffff' : accent
  ctx.fill()

  // Status dot
  ctx.beginPath()
  ctx.arc(32, 34, 9, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()

  // Zone title
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 28px Inter, system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(zoneId, 50, 35)

  // Tank % badge
  ctx.fillStyle = accent
  ctx.font = 'bold 26px Inter, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(`${Math.round(tankPct)}%`, w - 24, 35)

  // Pressure subtitle
  ctx.textAlign = 'left'
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '600 20px Inter, system-ui, sans-serif'
  ctx.fillText(`${Number(pressureBar).toFixed(2)} bar`, 24, 70)

  ctx.textAlign = 'right'
  ctx.fillStyle =
    status === 'critical' ? '#fca5a5' : status === 'warning' ? '#fcd34d' : '#7dd3fc'
  ctx.font = 'bold 17px Inter, system-ui, sans-serif'
  ctx.fillText(status.toUpperCase(), w - 24, 70)

  ctx.restore()
}

function createStaticBadgeSprite(text, subtext, accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 76
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = 'rgba(7, 21, 43, 0.88)'
  ctx.strokeStyle = accentHex
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 16)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 24px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(text, canvas.width / 2, 34)

  ctx.fillStyle = accentHex
  ctx.font = '600 16px Inter, system-ui, sans-serif'
  ctx.fillText(subtext, canvas.width / 2, 56)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(2.3, 0.72, 1)
  return sprite
}

export default function WaterNetwork3D({
  zones = [],
  telemetry = [],
  alerts = [],
  selectedZoneId,
  onSelectZone,
  cameraPreset = 'iso',
  cameraTrigger = 0,
  autoRotate = false,
  mapOpacity = 0.92,
  expanded = false,
}) {
  const mountRef = useRef(null)
  const autoRotateRef = useRef(autoRotate)
  const onSelectZoneRef = useRef(onSelectZone)

  useEffect(() => {
    autoRotateRef.current = autoRotate
    if (sceneStateRef.current.controls) {
      sceneStateRef.current.controls.autoRotate = autoRotate
    }
  }, [autoRotate])

  useEffect(() => {
    onSelectZoneRef.current = onSelectZone
  }, [onSelectZone])

  const sceneStateRef = useRef({
    tankMeshes: {},
    pipeLines: {},
    controls: null,
    camera: null,
    mapMaterial: null,
    targetCamPos: new THREE.Vector3(0, 11.2, 13.4),
    targetLookAt: new THREE.Vector3(0, 0.3, 0),
    isLerping: false,
  })

  // Smoothly animate camera presets & focus-on-zone
  useEffect(() => {
    const state = sceneStateRef.current
    if (!state.camera || !state.controls) return

    if (cameraPreset === 'top') {
      state.targetCamPos.set(0, 18.0, 0.01)
      state.targetLookAt.set(0, 0, 0)
    } else if (cameraPreset === 'low') {
      state.targetCamPos.set(0, 5.2, 13.8)
      state.targetLookAt.set(0, 0.6, 0)
    } else if (cameraPreset === 'focus' && selectedZoneId && ZONE_3D_POS[selectedZoneId]) {
      const p = ZONE_3D_POS[selectedZoneId]
      state.targetCamPos.set(p.x + 2.8, 3.8, p.z + 4.4)
      state.targetLookAt.set(p.x, 1.0, p.z)
    } else {
      state.targetCamPos.set(0, 11.2, 13.4)
      state.targetLookAt.set(0, 0.3, 0)
    }
    state.isLerping = true
  }, [cameraPreset, cameraTrigger, selectedZoneId])

  // Update dynamic tank levels, floating sprite labels, flow speeds, pulses & leak plume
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
      const isLeak = zAlerts.some((a) => a.type === 'possible_leakage')
      const isSelected = selectedZoneId === z.zone_id
      const status = isCritical ? 'critical' : isWarning ? 'warning' : 'normal'

      const tankPct = t?.tank_level_pct ?? 70
      const pressureBar = t?.pressure_bar ?? 2.3
      const inletFlow = t?.inlet_flow_lpm ?? 80

      const pct = Math.max(8, Math.min(100, tankPct)) / 100
      entry.targetScaleY = pct

      const statusHex = isCritical ? 0xef4444 : isWarning ? 0xf59e0b : 0x0ea5e9
      entry.waterMat.color.setHex(isCritical ? 0xf87171 : isWarning ? 0xfbbf24 : 0x38bdf8)
      entry.waterMat.emissive.setHex(isCritical ? 0xb91c1c : isWarning ? 0xb45309 : 0x0284c7)
      entry.ringMat.color.setHex(isSelected ? 0xffffff : statusHex)
      entry.ringMesh.scale.setScalar(isSelected ? 1.24 : 1.0)
      entry.pulseMat.color.setHex(statusHex)
      entry.shellMat.color.setHex(isSelected ? 0x7dd3fc : 0xcbd5e1)
      entry.isCritical = isCritical
      entry.isWarning = isWarning
      entry.isSelected = isSelected
      entry.isLeak = isLeak

      // Update floating 3D label texture
      drawZoneLabelCanvas(entry.labelCanvas, {
        zoneId: z.zone_id,
        tankPct,
        pressureBar,
        status,
        isSelected,
      })
      entry.labelTexture.needsUpdate = true

      if (pipe) {
        pipe.mat.color.setHex(statusHex)
        pipe.mat.emissive.setHex(isCritical ? 0x991b1b : isWarning ? 0x92400e : 0x0369a1)
        pipe.particleMat.color.setHex(isCritical ? 0xfca5a5 : isWarning ? 0xfde68a : 0x7dd3fc)
        // Faster flow particles when demand/inlet flow is higher
        pipe.speed = Math.max(0.18, Math.min(0.85, inletFlow / 210))
      }
    })
  }, [zones, telemetry, alerts, selectedZoneId, mapOpacity])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    const width = container.clientWidth || 960
    const height = container.clientHeight || 660

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x051020)
    scene.fog = new THREE.FogExp2(0x051020, 0.018)

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120)
    camera.position.set(0, 11.2, 13.4)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.065
    controls.maxPolarAngle = Math.PI / 2.12
    controls.minDistance = 4.5
    controls.maxDistance = 30
    controls.autoRotate = autoRotateRef.current
    controls.autoRotateSpeed = 0.65
    controls.target.set(0, 0.3, 0)

    const state = sceneStateRef.current
    state.camera = camera
    state.controls = controls
    state.tankMeshes = {}
    state.pipeLines = {}

    // Cancel camera lerp when user manually grabs the scene
    const cancelLerp = () => {
      state.isLerping = false
    }
    controls.addEventListener('start', cancelLerp)

    // Lighting rig for rich 3D depth
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.9)
    scene.add(ambient)

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.45)
    dirLight.position.set(10, 18, 12)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.width = 1024
    dirLight.shadow.mapSize.height = 1024
    scene.add(dirLight)

    const coolRim = new THREE.PointLight(0x38bdf8, 1.6, 36)
    coolRim.position.set(-9, 6, -6)
    scene.add(coolRim)

    const warmFill = new THREE.PointLight(0xf59e0b, 0.7, 26)
    warmFill.position.set(9, 4, 7)
    scene.add(warmFill)

    // Larger elevated 3D Command Platform Slab (22.6 x 14.1)
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(22.6, 0.48, 14.1),
      new THREE.MeshStandardMaterial({ color: 0x0b1e3b, roughness: 0.65, metalness: 0.3 })
    )
    slab.position.y = -0.25
    slab.receiveShadow = true
    scene.add(slab)

    // Glowing cyan perimeter rail around platform
    const borderEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(22.64, 0.5, 14.14))
    const borderLine = new THREE.LineSegments(
      borderEdges,
      new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.45 })
    )
    borderLine.position.y = -0.25
    scene.add(borderLine)

    // Butibori Map Ground Plane (22 x 13.5)
    const textureLoader = new THREE.TextureLoader()
    const mapTex = textureLoader.load('/butibori-map.jpg')
    mapTex.colorSpace = THREE.SRGBColorSpace
    const mapMat = new THREE.MeshStandardMaterial({
      map: mapTex,
      transparent: true,
      opacity: mapOpacity,
      roughness: 0.85,
    })
    const mapPlane = new THREE.Mesh(new THREE.PlaneGeometry(22, 13.5), mapMat)
    mapPlane.rotation.x = -Math.PI / 2
    mapPlane.position.y = 0.01
    mapPlane.receiveShadow = true
    scene.add(mapPlane)
    state.mapMaterial = mapMat

    // Blueprint grid overlay
    const grid = new THREE.GridHelper(22, 22, 0x1d4ed8, 0x1e3a5f)
    grid.position.y = 0.025
    grid.material.opacity = 0.2
    grid.material.transparent = true
    scene.add(grid)

    // 3D Main Water Treatment Plant (WTP) with rotating clarifier arm
    const wtpGroup = new THREE.Group()
    wtpGroup.position.set(WTP_POS.x, 0, WTP_POS.z)
    const wtpBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.28, 0.52, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
    )
    wtpBasin.position.y = 0.26
    wtpBasin.castShadow = true
    wtpGroup.add(wtpBasin)

    const wtpWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.38, 32),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.4,
      })
    )
    wtpWater.position.y = 0.38
    wtpGroup.add(wtpWater)

    const clarifierArm = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.06, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
    )
    clarifierArm.position.y = 0.62
    wtpGroup.add(clarifierArm)

    const wtpBuilding = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.2 })
    )
    wtpBuilding.position.set(-1.35, 0.45, 0)
    wtpBuilding.castShadow = true
    wtpGroup.add(wtpBuilding)

    const wtpBadge = createStaticBadgeSprite('WTP HUB', 'Main Intake', '#10b981')
    wtpBadge.position.set(-0.35, 1.9, 0)
    wtpGroup.add(wtpBadge)
    scene.add(wtpGroup)

    // 3D Booster Pump Station #2 with pulsing beacon
    const boosterGroup = new THREE.Group()
    boosterGroup.position.set(BOOSTER_POS.x, 0, BOOSTER_POS.z)
    const boosterBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.72, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 })
    )
    boosterBody.position.y = 0.36
    boosterBody.castShadow = true
    boosterGroup.add(boosterBody)

    const boosterBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
      })
    )
    boosterBeacon.position.y = 0.92
    boosterGroup.add(boosterBeacon)

    const boosterBadge = createStaticBadgeSprite('BOOSTER #2', 'Pump Relay', '#f59e0b')
    boosterBadge.position.set(0, 1.95, 0)
    boosterGroup.add(boosterBadge)
    scene.add(boosterGroup)

    // Interactive 3D Elevated Tanks, Animated Pipelines & Leak Plumes
    const clickableTargets = []
    const flowParticles = []

    const addPipeline = (from, to, zoneId) => {
      const midX = (from.x + to.x) / 2
      const midZ = (from.z + to.z) / 2
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(from.x, 0.24, from.z),
        new THREE.Vector3(midX, 0.42, midZ),
        new THREE.Vector3(to.x, 0.24, to.z),
      ])
      const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.1, 12, false)
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat)
      tubeMesh.castShadow = true
      scene.add(tubeMesh)

      const particleMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      const particles = []
      for (let i = 0; i < 4; i += 1) {
        const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), particleMat)
        scene.add(pMesh)
        particles.push({ mesh: pMesh, offset: i / 4 })
      }
      const entry = { curve, particles, mat: tubeMat, particleMat, speed: 0.34 }
      flowParticles.push(entry)

      if (zoneId) {
        state.pipeLines[zoneId] = entry
      }
    }

    // Main trunk from WTP to Booster
    addPipeline(WTP_POS, BOOSTER_POS, null)

    zones.forEach((z) => {
      const pos = ZONE_3D_POS[z.zone_id]
      if (!pos) return

      const tankGroup = new THREE.Group()
      tankGroup.position.set(pos.x, 0, pos.z)

      // Ground pad
      const padMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.32, 1.4, 0.06, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.78 })
      )
      padMesh.position.y = 0.03
      tankGroup.add(padMesh)

      // Static status ring
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 12, 42), ringMat)
      ringMesh.rotation.x = Math.PI / 2
      ringMesh.position.y = 0.08
      tankGroup.add(ringMesh)

      // Expanding animated radar pulse ring
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.5,
      })
      const pulseMesh = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.045, 10, 40), pulseMat)
      pulseMesh.rotation.x = Math.PI / 2
      pulseMesh.position.y = 0.09
      tankGroup.add(pulseMesh)

      // 4 steel support pillars with cross-bracing
      const pillarGeo = new THREE.CylinderGeometry(0.068, 0.082, 0.9, 10)
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.65,
        roughness: 0.3,
      })
      ;[
        [-0.45, -0.45],
        [0.45, -0.45],
        [-0.45, 0.45],
        [0.45, 0.45],
      ].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(pillarGeo, pillarMat)
        pillar.position.set(px, 0.45, pz)
        pillar.castShadow = true
        tankGroup.add(pillar)
      })

      // Translucent glass tank cylinder
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
        metalness: 0.15,
      })
      const shellMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.32, 32), shellMat)
      shellMesh.position.y = 1.56
      shellMesh.userData = { zoneId: z.zone_id }
      tankGroup.add(shellMesh)
      clickableTargets.push(shellMesh)

      // Inner dynamic water column
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
      const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.18, 28), waterMat)
      waterMesh.position.y = 1.5
      waterMesh.userData = { zoneId: z.zone_id }
      tankGroup.add(waterMesh)
      clickableTargets.push(waterMesh)

      // Glowing meniscus water surface ring
      const surfaceMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.6, 0.025, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 })
      )
      surfaceMesh.rotation.x = Math.PI / 2
      surfaceMesh.position.y = 1.5
      tankGroup.add(surfaceMesh)

      // Tank roof cap
      const capMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.78, 0.1, 32),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
      )
      capMesh.position.y = 2.26
      capMesh.castShadow = true
      tankGroup.add(capMesh)

      // Animated leak spray plume particles (visible only when leak alert active)
      const leakGroup = new THREE.Group()
      leakGroup.visible = false
      const leakDrops = []
      const leakDropMat = new THREE.MeshBasicMaterial({
        color: 0xf87171,
        transparent: true,
        opacity: 0.85,
      })
      for (let i = 0; i < 12; i += 1) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), leakDropMat)
        leakGroup.add(drop)
        leakDrops.push({
          mesh: drop,
          angle: (i / 12) * Math.PI * 2,
          phase: Math.random(),
        })
      }
      tankGroup.add(leakGroup)

      // Crisp floating 3D label sprite
      const labelCanvas = document.createElement('canvas')
      labelCanvas.width = 256
      labelCanvas.height = 96
      drawZoneLabelCanvas(labelCanvas, {
        zoneId: z.zone_id,
        tankPct: 70,
        pressureBar: 2.3,
        status: 'normal',
        isSelected: selectedZoneId === z.zone_id,
      })
      const labelTexture = new THREE.CanvasTexture(labelCanvas)
      labelTexture.colorSpace = THREE.SRGBColorSpace
      const labelSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false })
      )
      labelSprite.position.y = 3.15
      labelSprite.scale.set(2.55, 0.96, 1)
      labelSprite.userData = { zoneId: z.zone_id }
      tankGroup.add(labelSprite)
      clickableTargets.push(labelSprite)

      scene.add(tankGroup)
      state.tankMeshes[z.zone_id] = {
        waterMesh,
        waterMat,
        surfaceMesh,
        ringMesh,
        ringMat,
        pulseMesh,
        pulseMat,
        shellMat,
        labelCanvas,
        labelTexture,
        leakGroup,
        leakDrops,
        currentScaleY: 0.7,
        targetScaleY: 0.7,
        isCritical: false,
        isWarning: false,
        isSelected: selectedZoneId === z.zone_id,
        isLeak: false,
      }

      const startPos = z.zone_id === 'Z3' || z.zone_id === 'Z4' ? BOOSTER_POS : WTP_POS
      addPipeline(startPos, pos, z.zone_id)
    })

    // Raycaster for hover + click on 3D tanks
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const handlePointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickableTargets, false)
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab'
    }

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
        onSelectZoneRef.current?.(hits[0].object.userData.zoneId)
      }
    }

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)

    // Animation loop
    let animId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()

      // Smooth camera transition when switching presets or focusing a zone
      if (state.isLerping) {
        camera.position.lerp(state.targetCamPos, 0.08)
        controls.target.lerp(state.targetLookAt, 0.08)
        if (camera.position.distanceTo(state.targetCamPos) < 0.06) {
          state.isLerping = false
        }
      }

      // Rotating WTP clarifier bridge
      clarifierArm.rotation.y = elapsed * 0.45

      // Booster beacon pulse
      boosterBeacon.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.18)

      // Flow particles moving along pipelines at speed proportional to inlet flow
      flowParticles.forEach(({ curve, particles, speed }) => {
        particles.forEach((p) => {
          const t = (elapsed * speed + p.offset) % 1
          curve.getPointAt(t, p.mesh.position)
        })
      })

      // Dynamic tank water easing, bobbing surface, radar pulse rings & leak plume
      Object.values(state.tankMeshes).forEach((entry, idx) => {
        entry.currentScaleY += (entry.targetScaleY - entry.currentScaleY) * 0.08
        const bob = Math.sin(elapsed * 2.1 + idx) * 0.015
        const scaleY = Math.max(0.06, entry.currentScaleY + bob)
        entry.waterMesh.scale.y = scaleY
        const baseBottom = 0.92
        const waterHeight = scaleY * 1.18
        entry.waterMesh.position.y = baseBottom + waterHeight / 2
        entry.surfaceMesh.position.y = baseBottom + waterHeight

        // Expanding radar pulse ring (dramatic on critical/warning/selected)
        if (entry.isCritical || entry.isWarning || entry.isSelected) {
          const pulseRate = entry.isCritical ? 1.45 : entry.isWarning ? 0.95 : 0.65
          const p = (elapsed * pulseRate + idx * 0.2) % 1
          entry.pulseMesh.visible = true
          entry.pulseMesh.scale.setScalar(1 + p * (entry.isCritical ? 1.25 : 0.7))
          entry.pulseMat.opacity = (1 - p) * (entry.isCritical ? 0.85 : 0.5)
        } else {
          entry.pulseMesh.visible = false
        }

        // Animated red leakage spray plume
        entry.leakGroup.visible = entry.isLeak
        if (entry.isLeak) {
          entry.leakDrops.forEach((drop) => {
            const prog = (elapsed * 1.25 + drop.phase) % 1
            const rad = 0.45 + prog * 1.15
            drop.mesh.position.set(
              Math.cos(drop.angle) * rad,
              0.4 + Math.sin(prog * Math.PI) * 1.35,
              Math.sin(drop.angle) * rad
            )
            drop.mesh.scale.setScalar(1 - prog * 0.55)
          })
        }
      })

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // ResizeObserver for instant resizing when sidebar collapses or fullscreen toggles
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
      controls.removeEventListener('start', cancelLerp)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      Object.values(state.tankMeshes).forEach((entry) => {
        entry.labelTexture.dispose()
      })
      mapTex.dispose()
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [zones])

  return (
    <div
      ref={mountRef}
      className={`w-full transition-all duration-300 ${
        expanded ? 'h-[700px] sm:h-[780px]' : 'h-[580px] sm:h-[660px] xl:h-[720px]'
      }`}
    />
  )
}
