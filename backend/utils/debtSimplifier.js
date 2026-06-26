/**
 * Greedy Debt Simplification Algorithm
 * 
 * Minimizes the total number of transactions needed to settle all balances in a group.
 * 
 * @param {Object} netBalances - Map of user ID strings to their net balance values (positive for creditors, negative for debtors)
 * @returns {Array} List of simplified transactions: [{ from: String, to: String, amount: Number }]
 */
const simplifyDebts = (netBalances) => {
  // 1. Filter out users who are already settled (balance very close to 0)
  const users = Object.keys(netBalances).map((userId) => ({
    userId,
    balance: Math.round(netBalances[userId] * 100) / 100,
  }));

  // Separate into debtors and creditors
  // We use a threshold of 0.01 (1 paisa) to account for float precision
  let debtors = users
    .filter((u) => u.balance < -0.01)
    .sort((a, b) => a.balance - b.balance); // Ascending: most negative debt first

  let creditors = users
    .filter((u) => u.balance > 0.01)
    .sort((a, b) => b.balance - a.balance); // Descending: highest credit first

  const transactions = [];

  // Greedy matching
  while (debtors.length > 0 && creditors.length > 0) {
    const debtor = debtors[0];
    const creditor = creditors[0];

    const debtAmount = Math.abs(debtor.balance);
    const creditAmount = creditor.balance;

    // Minimum amount that can be settled in this single transaction
    const settledAmount = Math.round(Math.min(debtAmount, creditAmount) * 100) / 100;

    if (settledAmount > 0) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: settledAmount,
      });
    }

    // Update balances
    debtor.balance = Math.round((debtor.balance + settledAmount) * 100) / 100;
    creditor.balance = Math.round((creditor.balance - settledAmount) * 100) / 100;

    // Remove settled users or sort again if balances remain
    if (Math.abs(debtor.balance) < 0.01) {
      debtors.shift();
    } else {
      // Re-sort debtors since balance changed
      debtors.sort((a, b) => a.balance - b.balance);
    }

    if (Math.abs(creditor.balance) < 0.01) {
      creditors.shift();
    } else {
      // Re-sort creditors since balance changed
      creditors.sort((a, b) => b.balance - a.balance);
    }
  }

  return transactions;
};

module.exports = { simplifyDebts };
