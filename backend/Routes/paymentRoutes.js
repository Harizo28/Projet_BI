// backend/routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('admin'), paymentController.getAll);
router.put('/:id/status', authenticate, authorize('admin'), paymentController.updateStatus);

module.exports = router;