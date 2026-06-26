const express = require('express');
const {
  createGroup,
  getGroups,
  getGroupById,
  joinGroup,
  getGroupBalances,
  getSimplifiedDebts,
} = require('../controllers/groupController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.route('/')
  .post(protect, createGroup)
  .get(protect, getGroups);

router.post('/join', protect, joinGroup);

router.route('/:id')
  .get(protect, getGroupById);

router.get('/:id/balances', protect, getGroupBalances);
router.get('/:id/simplify', protect, getSimplifiedDebts);

module.exports = router;
