const Expense = require('../models/Expense');
const Group = require('../models/Group');

// Helper to calculate split amounts based on splitType
const calculateSplits = (amount, splitType, rawSplits) => {
  // rawSplits is an array of { user, percentage, share, amount }
  if (!rawSplits || rawSplits.length === 0) {
    throw new Error('Splits must be specified');
  }

  const roundedAmount = Math.round(amount * 100) / 100;
  let computedSplits = [];

  switch (splitType) {
    case 'equal': {
      // Divide equally among participants
      const count = rawSplits.length;
      const baseShare = Math.floor((roundedAmount / count) * 100) / 100;
      let totalAssigned = baseShare * count;
      let remainder = Math.round((roundedAmount - totalAssigned) * 100) / 100;

      computedSplits = rawSplits.map((item, idx) => {
        // Distribute remainder pennies one-by-one to early participants
        let userAmount = baseShare;
        if (remainder > 0) {
          userAmount += 0.01;
          remainder = Math.round((remainder - 0.01) * 100) / 100;
        }
        return {
          user: item.user,
          amount: Math.round(userAmount * 100) / 100,
        };
      });
      break;
    }
    
    case 'exact': {
      // Verify that sums match
      let sum = 0;
      computedSplits = rawSplits.map((item) => {
        const val = Number(item.amount) || 0;
        sum += val;
        return {
          user: item.user,
          amount: Math.round(val * 100) / 100,
        };
      });

      if (Math.abs(sum - roundedAmount) > 0.02) {
        throw new Error(`Total of exact split amounts (${sum}) must equal expense amount (${roundedAmount})`);
      }
      break;
    }

    case 'percentage': {
      // Verify that percentages sum to 100%
      let pctSum = 0;
      rawSplits.forEach((item) => {
        pctSum += Number(item.percentage) || 0;
      });

      if (Math.abs(pctSum - 100) > 0.1) {
        throw new Error('Percentages must sum to 100%');
      }

      let totalAssigned = 0;
      computedSplits = rawSplits.map((item, idx) => {
        const pct = Number(item.percentage) || 0;
        let userAmount = Math.round((roundedAmount * (pct / 100)) * 100) / 100;
        totalAssigned += userAmount;
        return {
          user: item.user,
          percentage: pct,
          amount: userAmount,
        };
      });

      // Adjust for rounding errors
      totalAssigned = Math.round(totalAssigned * 100) / 100;
      const difference = Math.round((roundedAmount - totalAssigned) * 100) / 100;
      if (difference !== 0 && computedSplits.length > 0) {
        computedSplits[0].amount = Math.round((computedSplits[0].amount + difference) * 100) / 100;
      }
      break;
    }

    case 'shares': {
      // Sum the total shares
      let totalShares = 0;
      rawSplits.forEach((item) => {
        totalShares += Number(item.share) || 0;
      });

      if (totalShares <= 0) {
        throw new Error('Total shares must be greater than 0');
      }

      let totalAssigned = 0;
      computedSplits = rawSplits.map((item) => {
        const share = Number(item.share) || 0;
        const userAmount = Math.round((roundedAmount * (share / totalShares)) * 100) / 100;
        totalAssigned += userAmount;
        return {
          user: item.user,
          share: share,
          amount: userAmount,
        };
      });

      // Adjust for rounding errors
      totalAssigned = Math.round(totalAssigned * 100) / 100;
      const difference = Math.round((roundedAmount - totalAssigned) * 100) / 100;
      if (difference !== 0 && computedSplits.length > 0) {
        computedSplits[0].amount = Math.round((computedSplits[0].amount + difference) * 100) / 100;
      }
      break;
    }

    default:
      throw new Error('Invalid split type');
  }

  return computedSplits;
};

// @desc    Create a new expense
// @route   POST /api/expenses
// @access  Private
const createExpense = async (req, res, next) => {
  try {
    const {
      group,
      description,
      amount,
      category,
      payer,
      splitType,
      splits,
      date,
      isRecurring,
      recurringInterval,
    } = req.body;

    if (!group || !description || !amount || !payer || !splitType || !splits) {
      res.statusCode = 400;
      throw new Error('Please fill in all required fields');
    }

    // Verify group exists
    const groupRecord = await Group.findById(group);
    if (!groupRecord) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify requesting user is member
    if (!groupRecord.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group');
    }

    // Calculate computed splits
    let computedSplits;
    try {
      computedSplits = calculateSplits(amount, splitType, splits);
    } catch (err) {
      res.statusCode = 400;
      throw new Error(err.message);
    }

    // Handle recurring settings
    let nextOccurrence = null;
    if (isRecurring && recurringInterval !== 'none') {
      const intervalDate = new Date(date || Date.now());
      if (recurringInterval === 'weekly') {
        intervalDate.setDate(intervalDate.getDate() + 7);
      } else if (recurringInterval === 'monthly') {
        intervalDate.setMonth(intervalDate.getMonth() + 1);
      }
      nextOccurrence = intervalDate;
    }

    const expense = await Expense.create({
      group,
      description,
      amount,
      category: category || 'others',
      payer,
      splitType,
      splits: computedSplits,
      date: date || Date.now(),
      isRecurring: isRecurring || false,
      recurringInterval: recurringInterval || 'none',
      nextOccurrence,
    });

    res.status(201).json({
      success: true,
      expense,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an expense
// @route   PUT /api/expenses/:id
// @access  Private
const updateExpense = async (req, res, next) => {
  try {
    const {
      description,
      amount,
      category,
      payer,
      splitType,
      splits,
      date,
      isRecurring,
      recurringInterval,
    } = req.body;

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      res.statusCode = 404;
      throw new Error('Expense not found');
    }

    // Verify group membership
    const groupRecord = await Group.findById(expense.group);
    if (!groupRecord || !groupRecord.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to modify this expense');
    }

    // Calculate new splits if amount, splitType, or splits list changed
    let computedSplits = expense.splits;
    if (amount !== undefined || splitType !== undefined || splits !== undefined) {
      const finalAmount = amount !== undefined ? amount : expense.amount;
      const finalSplitType = splitType !== undefined ? splitType : expense.splitType;
      const finalSplits = splits !== undefined ? splits : expense.splits;

      try {
        computedSplits = calculateSplits(finalAmount, finalSplitType, finalSplits);
      } catch (err) {
        res.statusCode = 400;
        throw new Error(err.message);
      }
    }

    // Update fields
    expense.description = description || expense.description;
    expense.amount = amount !== undefined ? amount : expense.amount;
    expense.category = category || expense.category;
    expense.payer = payer || expense.payer;
    expense.splitType = splitType || expense.splitType;
    expense.splits = computedSplits;
    expense.date = date || expense.date;
    expense.isRecurring = isRecurring !== undefined ? isRecurring : expense.isRecurring;
    expense.recurringInterval = recurringInterval || expense.recurringInterval;

    if (expense.isRecurring && expense.recurringInterval !== 'none') {
      const intervalDate = new Date(expense.date);
      if (expense.recurringInterval === 'weekly') {
        intervalDate.setDate(intervalDate.getDate() + 7);
      } else if (expense.recurringInterval === 'monthly') {
        intervalDate.setMonth(intervalDate.getMonth() + 1);
      }
      expense.nextOccurrence = intervalDate;
    } else {
      expense.nextOccurrence = null;
    }

    await expense.save();

    res.json({
      success: true,
      expense,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      res.statusCode = 404;
      throw new Error('Expense not found');
    }

    // Verify group membership
    const groupRecord = await Group.findById(expense.group);
    if (!groupRecord || !groupRecord.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to delete this expense');
    }

    await Expense.deleteOne({ _id: expense._id });

    res.json({
      success: true,
      message: 'Expense deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all expenses in a group (with filters)
// @route   GET /api/expenses/group/:groupId
// @access  Private
const getGroupExpenses = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { search, category, payer, startDate, endDate } = req.query;

    const groupRecord = await Group.findById(groupId);
    if (!groupRecord) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify membership
    if (!groupRecord.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group');
    }

    // Build query object
    const query = { group: groupId };

    // Search filter
    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    // Category filter
    if (category && category !== 'all') {
      query.category = category;
    }

    // Payer filter
    if (payer && payer !== 'all') {
      query.payer = payer;
    }

    // Date range filter
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set end of day for proper search inclusion
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const expenses = await Expense.find(query)
      .populate('payer', 'name email upiId')
      .populate('splits.user', 'name email')
      .sort({ date: -1 });

    res.json({
      success: true,
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createExpense,
  updateExpense,
  deleteExpense,
  getGroupExpenses,
};
