import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

/**
 * Creates standard REST CRUD routes for a Mongoose model.
 */
export function createCrudRouter(
  Model,
  { sort = { createdAt: -1 }, createRoles = null, deleteRoles = null } = {}
) {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (_req, res, next) => {
    try {
      const items = await Model.find().sort(sort);
      res.json(items.map((doc) => doc.toJSON()));
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      if (createRoles && !createRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Only Admins can create this resource.' });
      }
      const { id: _ignored, ...payload } = req.body;
      const created = await Model.create(payload);
      res.status(201).json(created.toJSON());
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const { id: _ignored, ...updates } = req.body;
      const updated = await Model.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        return res.status(404).json({ error: 'Record not found.' });
      }
      res.json(updated.toJSON());
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      if (deleteRoles && !deleteRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Only Admins can delete this resource.' });
      }
      const deleted = await Model.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Record not found.' });
      }
      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
