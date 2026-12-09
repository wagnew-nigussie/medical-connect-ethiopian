const path = require('path');
const knex = require('knex');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
});

const knexConfig = require('../../knexfile');

const envName = process.env.NODE_ENV === 'test' ? 'test' : 'development';
const config = knexConfig[envName] || knexConfig.development;

function createTestDb() {
  return knex(config);
}

async function ensureMigrations(db) {
  await db.migrate.latest();
}

async function ensureReferenceData(db) {
  if (await hasTable(db, 'regions')) {
    let region = await db('regions').where({ name: 'Test Region' }).first();
    if (!region) {
      [region] = await db('regions').insert({ name: 'Test Region' }).returning('*');
    }

    if (await hasTable(db, 'cities')) {
      const city = await db('cities').where({ name: 'Test City' }).first();
      if (!city) {
        await db('cities').insert({ name: 'Test City', region_id: region.id });
      }
    }
  }

  if (await hasTable(db, 'specialties')) {
    const specialty = await db('specialties').where({ name: 'General Practice' }).first();
    if (!specialty) {
      await db('specialties').insert({ name: 'General Practice' });
    }
  }
}

async function hasTable(db, tableName) {
  const row = await db('information_schema.tables')
    .select('table_name')
    .where({ table_schema: 'public', table_name: tableName })
    .first();
  return Boolean(row);
}

async function getTableColumns(db, tableName) {
  const rows = await db('information_schema.columns')
    .select('column_name')
    .where({ table_schema: 'public', table_name: tableName });
  return new Set(rows.map((r) => r.column_name));
}

async function filterExistingColumns(db, tableName, data = {}) {
  const cols = await getTableColumns(db, tableName);
  const filtered = {};
  for (const [key, value] of Object.entries(data)) {
    if (cols.has(key) && value !== undefined) {
      filtered[key] = value;
    }
  }
  return filtered;
}

async function insertExisting(db, tableName, data = {}) {
  const payload = await filterExistingColumns(db, tableName, data);
  return db(tableName).insert(payload).returning('*');
}

async function findFirstId(db, candidateTables = []) {
  for (const tableName of candidateTables) {
    const cols = await getTableColumns(db, tableName);
    if (cols.has('id')) {
      const rec = await db(tableName).select('id').first();
      if (rec && rec.id) return rec.id;
    }
  }
  return null;
}

async function cleanTables(db, tableNames = []) {
  if (!Array.isArray(tableNames) || tableNames.length === 0) return;

  const rows = await db('information_schema.tables')
    .select('table_name')
    .where({ table_schema: 'public' })
    .whereIn('table_name', tableNames);

  const existing = rows.map((r) => r.table_name);
  if (existing.length === 0) return;

  const quoted = existing
    .map((name) => `"${String(name).replace(/"/g, '""')}"`)
    .join(', ');

  await db.raw(`TRUNCATE TABLE ${quoted} RESTART IDENTITY CASCADE`);
}

async function closeTestDb(db) {
  if (db && typeof db.destroy === 'function') {
    await db.destroy();
  }
}

module.exports = {
  createTestDb,
  ensureMigrations,
  ensureReferenceData,
  hasTable,
  getTableColumns,
  filterExistingColumns,
  insertExisting,
  findFirstId,
  cleanTables,
  closeTestDb,
};