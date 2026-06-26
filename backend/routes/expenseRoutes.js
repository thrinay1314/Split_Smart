const express = require('express');
const {
  createExpense,
  updateExpense,
  deleteExpense,
  getGroupExpenses,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, createExpense);
router.route('/:id')
  .put(protect, updateExpense)
  .delete(protect, deleteExpense);

router.get('/group/:groupId', protect, getGroupExpenses);

module.exports = router;
