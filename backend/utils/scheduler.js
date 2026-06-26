const Expense = require('../models/Expense');

const processRecurringExpenses = async () => {
  try {
    const now = new Date();
    // Find all recurring expenses whose next occurrence has passed
    const recurringExpenses = await Expense.find({
      isRecurring: true,
      nextOccurrence: { $lte: now },
      recurringInterval: { $in: ['weekly', 'monthly'] },
    });

    if (recurringExpenses.length === 0) {
      return;
    }

    console.log(`[Scheduler] Found ${recurringExpenses.length} recurring expenses to process.`);

    for (const original of recurringExpenses) {
      // 1. Log a new copy of this expense for the current occurrence
      await Expense.create({
        group: original.group,
        description: `${original.description} (Recurring)`,
        amount: original.amount,
        category: original.category,
        payer: original.payer,
        splitType: original.splitType,
        splits: original.splits.map((s) => ({
          user: s.user,
          amount: s.amount,
          percentage: s.percentage,
          share: s.share,
        })),
        date: now,
        isRecurring: false,
        recurringInterval: 'none',
        nextOccurrence: null,
      });

      // 2. Calculate next occurrence date
      const nextDate = new Date(original.nextOccurrence);
      if (original.recurringInterval === 'weekly') {
        nextDate.setDate(nextDate.getDate() + 7);
      } else if (original.recurringInterval === 'monthly') {
        nextDate.setMonth(nextDate.setMonth() + 1);
      }
      
      original.nextOccurrence = nextDate;
      await original.save();
      console.log(`[Scheduler] Processed: "${original.description}". Next occurrence set to ${nextDate.toISOString()}`);
    }
  } catch (error) {
    console.error('[Scheduler] Error processing recurring expenses:', error.message);
  }
};

const startScheduler = () => {
  // Run on startup
  processRecurringExpenses();

  // Run every 6 hours (6 * 60 * 60 * 1000 ms)
  const INTERVAL = 6 * 60 * 60 * 1000;
  setInterval(processRecurringExpenses, INTERVAL);
  console.log('[Scheduler] Recurring expense checking worker started.');
};

module.exports = { startScheduler };
