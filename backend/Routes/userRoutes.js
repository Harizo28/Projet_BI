// backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize('admin'), userController.getDashboard);
router.get('/stock', authenticate, authorize('admin', 'manager'), userController.getStock);
router.put('/stock/:productId', authenticate, authorize('admin', 'manager'), userController.updateStock);
router.get('/', authenticate, authorize('admin'), userController.getAll);
router.put('/:id/role', authenticate, authorize('admin'), userController.updateRole);
router.put('/:id/toggle', authenticate, authorize('admin'), userController.toggleActive);
router.delete('/:id', authenticate, authorize('admin'), userController.delete);

module.exports = router;