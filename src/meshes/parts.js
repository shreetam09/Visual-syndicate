import { Matrix4 } from 'three'
import { texture } from './primitives'

// Pieces added after this call share the same travel in the exploded view.
export function separate(mesh, x = 0, y = 0, z = 0) {
  const pose = new Matrix4()
  mesh.pose = progress => pose.makeTranslation(x * progress, y * progress, z * progress)
}

export function display(title, value, accent = '#71ddff') {
  return texture(288, 144, (ctx, w, h) => {
    const panel = ctx.createLinearGradient(0, 0, w, h)
    panel.addColorStop(0, '#254252')
    panel.addColorStop(.35, '#10222e')
    panel.addColorStop(1, '#070d13')
    ctx.fillStyle = panel
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = accent
    ctx.font = 'bold 26px Arial'
    ctx.fillText(title, 15, 32, 185)
    for (let i = 0; i < 4; i++) ctx.fillRect(222 + i * 12, 12, 8, 18)
    ctx.font = 'bold 61px Arial'
    ctx.fillStyle = '#f3f7fa'
    ctx.fillText(value, 13, 100, 257)
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = i < 16 ? accent : i < 20 ? '#f1b047' : '#364d57'
      ctx.fillRect(14 + i * 10.5, 115, 8, 14)
    }
  })
}
