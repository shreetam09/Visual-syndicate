import { createMesh } from './meshes/primitives'
import { buildCamera } from './meshes/cameras'
import { buildLens } from './meshes/lenses'
import { buildMicrophone } from './meshes/microphone'

export function construct(id, body, design, micOnly = false) {
  const mesh = createMesh()
  if (id === 'dji-mic-mini-2') buildMicrophone(mesh, micOnly)
  else if (body || id === 'zve10' || id === 'z50ii') buildCamera(mesh, id, body)
  else buildLens(mesh, id, design)
  return mesh.objects
}
