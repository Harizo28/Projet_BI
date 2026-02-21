// backend/routes/productRoutes.js
const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', productController.getAll);
router.get('/admin', authenticate, authorize('admin'), productController.getAllAdmin);
router.get('/:id', productController.getOne);
router.post('/', authenticate, authorize('admin'), upload.single('image'), productController.create);
router.put('/:id', authenticate, authorize('admin'), upload.single('image'), productController.update);
router.delete('/:id', authenticate, authorize('admin'), productController.delete);

module.exports = router;