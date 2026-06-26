const { simplifyDebts } = require('../utils/debtSimplifier');

const runTests = () => {
  console.log('--- Running Debt Simplification Algorithm Tests ---');

  // Test Case 1: Simple 3-person flow
  // Alice (+100), Bob (-30), Charlie (-70)
  const balances1 = {
    alice: 100,
    bob: -30,
    charlie: -70,
  };

  console.log('\nTest Case 1: Alice (+100), Bob (-30), Charlie (-70)');
  const txns1 = simplifyDebts(balances1);
  console.log('Transactions computed:', txns1);
  
  if (txns1.length !== 2) {
    console.error('FAIL: Expected 2 transactions, got ' + txns1.length);
    process.exit(1);
  }
  
  // Test Case 2: Multi-debtor complex flow
  // User1 (-10), User2 (-20), User3 (-30), User4 (+15), User5 (+45)
  const balances2 = {
    u1: -10,
    u2: -20,
    u3: -30,
    u4: 15,
    u5: 45,
  };

  console.log('\nTest Case 2: User1 (-10), User2 (-20), User3 (-30), User4 (+15), User5 (+45)');
  const txns2 = simplifyDebts(balances2);
  console.log('Transactions computed:', txns2);

  // Check if total transaction volume matches
  const expectedSum = 60;
  const sumTxns2 = txns2.reduce((acc, t) => acc + t.amount, 0);
  if (Math.abs(sumTxns2 - expectedSum) > 0.01) {
    console.error(`FAIL: Expected total volume ${expectedSum}, got ${sumTxns2}`);
    process.exit(1);
  }

  // Verify that everybody settles to 0 after playing out transactions
  const balanceSheet = { ...balances2 };
  txns2.forEach((t) => {
    balanceSheet[t.from] += t.amount;
    balanceSheet[t.to] -= t.amount;
  });

  console.log('Resulting balances after transactions (should all be 0):');
  Object.keys(balanceSheet).forEach((user) => {
    const bal = Math.round(balanceSheet[user] * 100) / 100;
    console.log(`  ${user}: ${bal}`);
    if (Math.abs(bal) > 0.01) {
      console.error(`FAIL: ${user} is not settled! Balance: ${bal}`);
      process.exit(1);
    }
  });

  console.log('\nALL ALGORITHM TESTS PASSED!');
};

runTests();
