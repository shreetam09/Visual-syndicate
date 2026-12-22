import { createMesh } from './meshes/primitives'
import { buildCamera } from './meshes/cameras'
import { buildLens } from './meshes/lenses'
import { buildMicrophone } from './meshes/microphone'
import { buildWireless, buildVideoMic } from './meshes/audio'
import { buildStudioLight, buildWand } from './meshes/lighting'
import { buildSpeedlight, buildPocketFlash } from './meshes/flashes'
import { buildDrone } from './meshes/drones'
import { buildGimbal } from './meshes/gimbal'

const builders = {
  'dji-rs-4': buildGimbal,
  'digitek-dwm-101': buildWireless,
  'rode-videomic-go-ii': buildVideoMic,
  'comica-cvm-wm300': buildWireless,
  'hiffin-hf-250pro': buildStudioLight,
  'hiffin-hf-350pro': buildStudioLight,
  'digitek-dcl-150w': buildStudioLight,
  'digitek-dcl-300w': buildStudioLight,
  'godox-lc30bi': buildStudioLight,
  'hiffin-hf-550': buildWand,
  'digitek-dsl-25w': buildWand,
  'godox-tt520ii': buildSpeedlight,
  'godox-tt350ii': buildSpeedlight,
  'godox-v100': buildSpeedlight,
  'godox-ad200': buildPocketFlash,
  'dji-air-3': buildDrone,
  'dji-mini-3': buildDrone,
}

export function construct(id, body, design, micOnly = false) {
  const mesh = createMesh()
  if (Object.hasOwn(builders, id)) builders[id](mesh, id)
  else if (id === 'dji-mic-mini-2') buildMicrophone(mesh, micOnly)
  else if (body || id === 'zve10' || id === 'z50ii') buildCamera(mesh, id, body)
  else buildLens(mesh, id, design)
  return mesh.objects
}
