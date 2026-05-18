const pool = require('../config/db');

function cardFromDb(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    taskDescription: row.task_description,
    priority: row.priority,
    tags: typeof row.tags === 'string' ? JSON.parse(row.tags) : (row.tags || []),
    columnId: row.column_id,
    order: row.order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findAll() {
  const [rows] = await pool.execute(
    'SELECT * FROM cards ORDER BY `order` ASC'
  );
  return rows.map(cardFromDb);
}

async function findById(id) {
  const [rows] = await pool.execute(
    'SELECT * FROM cards WHERE id = ?',
    [id]
  );
  return rows.length ? cardFromDb(rows[0]) : null;
}

async function create(data) {
  await pool.execute(
    `INSERT INTO cards (id, title, description, task_description, priority, tags, column_id, \`order\`)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.id,
      data.title,
      data.description || null,
      data.taskDescription || null,
      data.priority || 'medium',
      JSON.stringify(data.tags || []),
      data.columnId || 'todo',
      data.order || 0,
    ]
  );
  return findById(data.id);
}

async function update(id, data) {
  const fields = [];
  const params = [];

  if (data.title !== undefined) { fields.push('title = ?'); params.push(data.title); }
  if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
  if (data.taskDescription !== undefined) { fields.push('task_description = ?'); params.push(data.taskDescription); }
  if (data.priority !== undefined) { fields.push('priority = ?'); params.push(data.priority); }
  if (data.tags !== undefined) { fields.push('tags = ?'); params.push(JSON.stringify(data.tags)); }

  if (fields.length === 0) return findById(id);

  params.push(id);
  await pool.execute(
    `UPDATE cards SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
  return findById(id);
}

async function deleteById(id) {
  await pool.execute('DELETE FROM cards WHERE id = ?', [id]);
}

async function move(id, columnId, order) {
  await pool.execute(
    'UPDATE cards SET column_id = ?, `order` = ? WHERE id = ?',
    [columnId, order, id]
  );
  return findById(id);
}

async function batchReorder(updates) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const { id, columnId, order } of updates) {
      await conn.execute(
        'UPDATE cards SET column_id = ?, `order` = ? WHERE id = ?',
        [columnId, order, id]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getMaxOrder(columnId) {
  const [rows] = await pool.execute(
    'SELECT MAX(`order`) AS max_order FROM cards WHERE column_id = ?',
    [columnId]
  );
  return rows[0].max_order ?? -1;
}

module.exports = { findAll, findById, create, update, deleteById, move, batchReorder, getMaxOrder };
