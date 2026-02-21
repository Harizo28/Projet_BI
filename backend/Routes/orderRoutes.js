// backend/routes/orderRoutes.js
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, orderController.create);
router.get('/my-orders', authenticate, orderController.getMyOrders);
router.get('/', authenticate, authorize('admin', 'manager'), orderController.getAll);
router.get('/:id', authenticate, orderController.getOne);
router.put('/:id/status', authenticate, authorize('admin', 'manager'), orderController.updateStatus);

module.exports = router;
