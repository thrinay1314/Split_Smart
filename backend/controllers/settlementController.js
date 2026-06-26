const Settlement = require('../models/Settlement');
const Group = require('../models/Group');

// @desc    Record a settlement payment
// @route   POST /api/settlements
// @access  Private
const createSettlement = async (req, res, next) => {
  try {
    const { group, payee, amount, upiTxnId } = req.body;

    if (!group || !payee || !amount) {
      res.statusCode = 400;
      throw new Error('Please provide group, payee, and amount');
    }

    const groupRecord = await Group.findById(group);
    if (!groupRecord) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify member (request user is the payer)
    const payerId = req.user.id;
    if (!groupRecord.members.includes(payerId) || !groupRecord.members.includes(payee)) {
      res.statusCode = 403;
      throw new Error('Payer and Payee must be group members');
    }

    const settlement = await Settlement.create({
      group,
      payer: payerId,
      payee,
      amount,
      upiTxnId: upiTxnId || '',
      status: 'pending', // Pending payee verification
    });

    const populated = await Settlement.findById(settlement._id)
      .populate('payer', 'name email upiId')
      .populate('payee', 'name email upiId');

    res.status(201).json({
      success: true,
      settlement: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm a settlement receipt (marked completed)
// @route   PUT /api/settlements/:id/confirm
// @access  Private
const confirmSettlement = async (req, res, next) => {
  try {
    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      res.statusCode = 404;
      throw new Error('Settlement record not found');
    }

    // Only the payee can confirm receipt of the settlement payment
    if (settlement.payee.toString() !== req.user.id) {
      res.statusCode = 403;
      throw new Error('Only the payee can confirm receipt of this payment');
    }

    if (settlement.status === 'completed') {
      res.statusCode = 400;
      throw new Error('This settlement is already completed');
    }

    settlement.status = 'completed';
    await settlement.save();

    const populated = await Settlement.findById(settlement._id)
      .populate('payer', 'name email')
      .populate('payee', 'name email');

    res.json({
      success: true,
      message: 'Settlement payment confirmed',
      settlement: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get group settlements list
// @route   GET /api/settlements/group/:groupId
// @access  Private
const getGroupSettlements = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    
    const groupRecord = await Group.findById(groupId);
    if (!groupRecord) {
      res.statusCode = 404;
      throw new Error('Group not found');
    }

    // Verify member
    if (!groupRecord.members.includes(req.user.id)) {
      res.statusCode = 403;
      throw new Error('Not authorized to access this group');
    }

    const settlements = await Settlement.find({ group: groupId })
      .populate('payer', 'name email upiId phone')
      .populate('payee', 'name email upiId phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: settlements.length,
      settlements,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSettlement,
  confirmSettlement,
  getGroupSettlements,
};
