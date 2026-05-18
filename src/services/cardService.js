const cardRepository = require('../repositories/cardRepository');
const { ValidationError, NotFoundError } = require('../utils/errors');
const crypto = require('crypto');

async function list() {
  return cardRepository.findAll();
}

async function getById(id) {
  const card = await cardRepository.findById(id);
  if (!card) throw new NotFoundError('Tarjeta no encontrada');
  return card;
}

async function create(data) {
  if (!data.title || !data.title.trim()) {
    throw new ValidationError('El título es requerido');
  }
  if (data.title.trim().length > 255) {
    throw new ValidationError('El título no puede exceder 255 caracteres');
  }

  const maxOrder = await cardRepository.getMaxOrder(data.columnId || 'todo');

  return cardRepository.create({
    id: crypto.randomUUID(),
    title: data.title.trim(),
    description: (data.description || '').trim() || null,
    taskDescription: (data.taskDescription || '').trim() || null,
    priority: data.priority || 'medium',
    tags: Array.isArray(data.tags) ? data.tags : [],
    columnId: data.columnId || 'todo',
    order: maxOrder + 1,
  });
}

async function update(id, data) {
  const existing = await getById(id);

  if (data.title !== undefined && (!data.title || !data.title.trim())) {
    throw new ValidationError('El título es requerido');
  }

  return cardRepository.update(id, {
    title: data.title !== undefined ? data.title.trim() : undefined,
    description: data.description !== undefined ? (data.description.trim() || null) : undefined,
    taskDescription: data.taskDescription !== undefined ? (data.taskDescription.trim() || null) : undefined,
    priority: data.priority !== undefined ? data.priority : undefined,
    tags: data.tags !== undefined ? data.tags : undefined,
  });
}

async function deleteById(id) {
  await getById(id);
  await cardRepository.deleteById(id);
  return { success: true };
}

async function move(id, body) {
  await getById(id);
  const { columnId, order } = body;

  if (!columnId) throw new ValidationError('columnId es requerido');
  const validCols = ['todo', 'in-progress', 'done'];
  if (!validCols.includes(columnId)) throw new ValidationError('Columna inválida');

  return cardRepository.move(id, columnId, order ?? 0);
}

async function reorder(updates) {
  if (!Array.isArray(updates)) {
    throw new ValidationError('updates debe ser un array');
  }
  for (const u of updates) {
    if (!u.id || !u.columnId || u.order === undefined) {
      throw new ValidationError('Cada update requiere id, columnId y order');
    }
  }
  await cardRepository.batchReorder(updates);
  return { success: true };
}

module.exports = { list, getById, create, update, deleteById, move, reorder };
