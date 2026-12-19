import { readFile } from 'node:fs/promises'

export async function openPostgres(connectionString, folder = './.data') {
  let engine
  if (connectionString) {
    const { Pool } = await import('pg')
    engine = new Pool({
      connectionString,
      max: 8,
      connectionTimeoutMillis: 8000,
    })
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    engine = new PGlite(folder)
  }
  const close = () => (connectionString ? engine.end() : engine.close())
  try {
    await prepareStudio(engine)
  } catch (error) {
    await close()
    throw error
  }
  return {
    insert: (values) =>
      engine.query(
        'INSERT INTO enquiries(id,created,owner,name,email,service,brief) VALUES($1,$2,$3,$4,$5,$6,$7)',
        values,
      ),
    readCatalog: async () =>
      (
        await engine.query(
          "SELECT version,payload,gear FROM studio WHERE id='catalog'",
        )
      ).rows[0],
    saveCatalog: async (version, next, payload, gear = null) => {
      const result =
        version === 'initial'
          ? await engine.query(
              "INSERT INTO studio(id,version,payload,gear) VALUES('catalog',$1,$2,$3) ON CONFLICT DO NOTHING RETURNING version",
              [next, payload, gear],
            )
          : await engine.query(
              "UPDATE studio SET version=$1,payload=$2,gear=$4 WHERE id='catalog' AND version=$3 RETURNING version",
              [next, payload, version, gear],
            )
      return result.rows.length === 1
    },
    async inbox(offset, search, limit) {
      const where =
        "WHERE strpos(lower(name||' '||email||' '||service||' '||brief||' '||id::text), lower($1))>0"
      const { rows } = await engine.query(
        'SELECT id,created,name,email,service,brief FROM enquiries ' +
          where +
          ' ORDER BY created DESC,id DESC LIMIT $2 OFFSET $3',
        [search, limit, offset],
      )
      const count = await engine.query(
        'SELECT count(*) AS n FROM enquiries ' + where,
        [search],
      )
      return { enquiries: rows, total: Number(count.rows[0].n) }
    },
    close,
  }
}

// Skip all schema changes for a runtime role on a provisioned database.
// Even CREATE INDEX IF NOT EXISTS can require ownership of enquiries.
export async function prepareStudio(engine) {
  const ready = await engine.query(`
    SELECT to_regclass('enquiries') IS NOT NULL
       AND to_regclass('enquiries_created') IS NOT NULL
       AND to_regclass('studio') IS NOT NULL AS provisioned
  `)
  if (!ready.rows[0].provisioned) {
    const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
    if (engine.exec) await engine.exec(schema)
    else await engine.query(schema)
  }
  const column = await engine.query(
    "SELECT 1 FROM pg_attribute WHERE attrelid = 'studio'::regclass AND attname = 'gear' AND NOT attisdropped",
  )
  if (!column.rows.length)
    await engine.query('ALTER TABLE studio ADD COLUMN IF NOT EXISTS gear text')
  const access = await engine.query(`
    SELECT has_column_privilege('studio', 'gear', 'SELECT')
       AND has_column_privilege('studio', 'gear', 'INSERT')
       AND has_column_privilege('studio', 'gear', 'UPDATE') AS allowed
  `)
  if (!access.rows[0].allowed)
    throw new Error('Studio requires SELECT, INSERT and UPDATE on studio.gear.')
}
