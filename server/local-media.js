import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises'
const folder = './.uploads/'
export const media = {
  async put(key, bytes) {
    await mkdir(folder, { recursive: true })
    await writeFile(folder + key, bytes, { flag: 'wx' })
  },
  async get(key) {
    try {
      return await readFile(folder + key)
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  },
  delete: (key) => unlink(folder + key),
}
