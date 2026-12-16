import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

try {
  const key = randomBytes(32).toString('hex')
  writeFileSync(
    '.env',
    'ADMIN_API_KEY=' + key + '\nDATABASE_URL=\nPORT=3000\n',
    { flag: 'wx', mode: 0o600 },
  )
  console.log(
    'Generated your private API key in .env. Use DATABASE_URL to connect an external PostgreSQL server.',
  )
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Your existing .env was left unchanged.')
}
