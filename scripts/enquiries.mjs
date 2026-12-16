import { existsSync } from 'node:fs'
if (existsSync('.env')) process.loadEnvFile()
if (!process.env.ADMIN_API_KEY) throw Error('Run npm run setup first.')
const offset = Math.max(0, Number(process.argv[2]) || 0)
const response = await fetch(
  'http://127.0.0.1:' +
    (Number(process.env.PORT) || 3000) +
    '/api/admin/enquiries?offset=' +
    offset,
  { headers: { 'X-API-Key': process.env.ADMIN_API_KEY }, redirect: 'error' },
)
if (!response.ok)
  throw Error('Could not read enquiries. HTTP ' + response.status)
console.log(JSON.stringify(await response.json(), null, 2))
