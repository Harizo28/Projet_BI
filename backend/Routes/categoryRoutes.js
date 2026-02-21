// backend/routes/categoryRoutes.js
const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', categoryController.getActive);
router.get('/all', authenticate, authorize('admin'), categoryController.getAll);
router.post('/', authenticate, authorize('admin'), upload.single('image'), categoryController.create);
router.put('/:id', authenticate, authorize('admin'), upload.single('image'), categoryController.update);
router.delete('/:id', authenticate, authorize('admin'), categoryController.delete);

module.exports = router;