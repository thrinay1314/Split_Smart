const Group = require('../models/Group');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const User = require('../models/User');
const { simplifyDebts } = require('../utils/debtSimplifier');

// Helper to generate a unique 6-digit uppercase alphanumeric invite code
const generateUniqueInviteCode = async () => {
  let inviteCode;
  let codeExists = true;
  while (codeExists) {
    inviteCode = 'GRP-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const existing = await Group.findOne({ inviteCode });
    if (!existing) {
      codeExists = false;
    }
  }
  return inviteCode;
};

// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
const createGroup = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      res.statusCode = 400;
      throw new Error('Please add a group name');
    }

    const inviteCode = await generateUniqueInviteCode();

    const group = await Group.create({
      name,
      description: description || '',
      inviteCode,
      members: [req.user.id],
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      group,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all groups user is member of
// @route   GET /api/groups
// @access  Private
const getGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({ members: req.user.id }).populate('members', 'name email upiId phone');
    
    const groupsWithBalances = await Promise.all(
      groups.map(async (group) => {
        const expenses = await Expense.find({ group: group._id });
        const settlements = await Settlement.find({ group: group._id, status: 'completed' });

        let netBalance = 0;

        // 1. Calculate from expenses
        expenses.forEach((exp) => {
          if (exp.payer.toString() === req.user.id) {
            netBalance += exp.amount;
          }
          exp.splits.forEach((split) => {
            if (split.user.toString() === req.user.id) {
              netBalance -= split.amount;
            }
          });
        });

        // 2. Adjust for settlements
        settlements.forEach((set) => {
          if (set.payer.toString() === req.user.id) {
            netBalance += set.amount;
          }
          if (set.payee.toString() === req.user.id) {
            netBalance -= set.amount;
          }
        });

        return {
          ...group.toObject(),
          userNetBalance: Math.round(netBalance * 100) / 100,
        };
      })
    );

    res.json({
      success: true,
      count: groupsWithBalances.length,
      groups: groupsWithBalances,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get group details by ID
// @route   GET /api/groups/:id
// @access  Private
const getGroupById = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members', 'name email upiId phone')
      .populate('createdBy', 'name email');

    if (!group) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify requesting user is member of this group
    const isMember = group.members.some((m) => m._id.toString() === req.user.id);
    if (!isMember) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group');
    }

    res.json({
      success: true,
      group,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Join group using invite code
// @route   POST /api/groups/join
// @access  Private
const joinGroup = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) {
      res.statusCode = 400;
      throw new Error('Please provide an invite code');
    }

    const group = await Group.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
    if (!group) {
      res.statusCode = 404;
      throw new Error('Invalid invite code');
    }

    // Check if user is already a member
    if (group.members.includes(req.user.id)) {
      res.statusCode = 400;
      throw new Error('You are already a member of this group');
    }

    // Add user to group members
    group.members.push(req.user.id);
    await group.save();

    const populatedGroup = await Group.findById(group._id).populate('members', 'name email upiId phone');

    res.json({
      success: true,
      message: `Successfully joined group: ${group.name}`,
      group: populatedGroup,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get running ledger balances for a group
// @route   GET /api/groups/:id/balances
// @access  Private
const getGroupBalances = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify member
    if (!group.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group data');
    }

    // Get all expenses in group
    const expenses = await Expense.find({ group: group._id });
    
    // Get all COMPLETED settlements in group
    const settlements = await Settlement.find({ group: group._id, status: 'completed' });

    // Initialize balance sheet
    // netBalance[userId] = sum(paid by user) - sum(user owes)
    // we also adjust for settlements:
    // if A pays B $X in a settlement:
    // A's net balance increases by X (A paid B, reducing A's debt or increasing credit)
    // B's net balance decreases by X (B received X, reducing B's credit or increasing debt)
    const netBalances = {};
    group.members.forEach((mId) => {
      netBalances[mId.toString()] = 0;
    });

    // 1. Calculate from expenses
    expenses.forEach((exp) => {
      const payerId = exp.payer.toString();
      const amount = exp.amount;

      // Add full paid amount to payer's credit
      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += amount;
      }

      // Subtract owed amounts from each split member
      exp.splits.forEach((split) => {
        const splitUserId = split.user.toString();
        if (netBalances[splitUserId] !== undefined) {
          netBalances[splitUserId] -= split.amount;
        }
      });
    });

    // 2. Adjust for settlements
    settlements.forEach((set) => {
      const payerId = set.payer.toString(); // Debtor who paid
      const payeeId = set.payee.toString(); // Creditor who received
      const amount = set.amount;

      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += amount; // Reduces their debt
      }
      if (netBalances[payeeId] !== undefined) {
        netBalances[payeeId] -= amount; // Reduces their credit
      }
    });

    // Convert keys to user objects
    const members = await User.find({ _id: { $in: group.members } }, 'name email upiId phone');
    const balanceDetails = members.map((member) => {
      const mIdStr = member._id.toString();
      return {
        user: member,
        netBalance: Math.round(netBalances[mIdStr] * 100) / 100, // round to 2 decimals
      };
    });

    res.json({
      success: true,
      balances: balanceDetails,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get simplified debts using greedy algorithm
// @route   GET /api/groups/:id/simplify
// @access  Private
const getSimplifiedDebts = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify member
    if (!group.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group data');
    }

    // Get all expenses in group
    const expenses = await Expense.find({ group: group._id });
    
    // Get all COMPLETED settlements in group
    const settlements = await Settlement.find({ group: group._id, status: 'completed' });

    // Initialize balance sheet
    const netBalances = {};
    group.members.forEach((mId) => {
      netBalances[mId.toString()] = 0;
    });

    // 1. Calculate from expenses
    expenses.forEach((exp) => {
      const payerId = exp.payer.toString();
      const amount = exp.amount;

      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += amount;
      }

      exp.splits.forEach((split) => {
        const splitUserId = split.user.toString();
        if (netBalances[splitUserId] !== undefined) {
          netBalances[splitUserId] -= split.amount;
        }
      });
    });

    // 2. Adjust for settlements
    settlements.forEach((set) => {
      const payerId = set.payer.toString();
      const payeeId = set.payee.toString();
      const amount = set.amount;

      if (netBalances[payerId] !== undefined) {
        netBalances[payerId] += amount;
      }
      if (netBalances[payeeId] !== undefined) {
        netBalances[payeeId] -= amount;
      }
    });

    // Get transactions list
    const rawTransactions = simplifyDebts(netBalances);

    // Populate user info for 'from' and 'to' in transactions
    const userIds = new Set();
    rawTransactions.forEach((t) => {
      userIds.add(t.from);
      userIds.add(t.to);
    });

    const users = await User.find({ _id: { $in: Array.from(userIds) } }, 'name email upiId phone');
    const userMap = {};
    users.forEach((u) => {
      userMap[u._id.toString()] = u;
    });

    const transactions = rawTransactions.map((t) => ({
      from: userMap[t.from] || { _id: t.from, name: 'Unknown User' },
      to: userMap[t.to] || { _id: t.to, name: 'Unknown User' },
      amount: t.amount,
    }));

    res.json({
      success: true,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroupById,
  joinGroup,
  getGroupBalances,
  getSimplifiedDebts,
};

