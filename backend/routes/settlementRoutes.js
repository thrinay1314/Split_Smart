const express = require('express');
const {
  createSettlement,
  confirmSettlement,
  getGroupSettlements,
} = require('../controllers/settlementController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, createSettlement);
router.put('/:id/confirm', protect, confirmSettlement);
router.get('/group/:groupId', protect, getGroupSettlements);

module.exports = router;
