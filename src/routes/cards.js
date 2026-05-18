const { Router } = require('express');
const cardService = require('../services/cardService');

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const cards = await cardService.list();
    res.json(cards);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const card = await cardService.getById(req.params.id);
    res.json(card);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const card = await cardService.create(req.body);
    res.status(201).json(card);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const card = await cardService.update(req.params.id, req.body);
    res.json(card);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await cardService.deleteById(req.params.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/move', async (req, res, next) => {
  try {
    const card = await cardService.move(req.params.id, req.body);
    res.json(card);
  } catch (err) {
    next(err);
  }
});

router.patch('/reorder', async (req, res, next) => {
  try {
    const result = await cardService.reorder(req.body.updates);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
