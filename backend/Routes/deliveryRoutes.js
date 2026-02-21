// backend/routes/deliveryRoutes.js
const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('admin', 'manager'), deliveryController.getAll);
router.put('/:id', authenticate, authorize('admin', 'manager'), deliveryController.update);
router.get('/track/:tracking', deliveryController.track);

module.exports = router;