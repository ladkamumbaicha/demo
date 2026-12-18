test('quick bids contain only the four requested increases and respect purse validation', () => {
  const a = { currentBid: 3000, bidTeam: 't1' };

  assert.deepEqual(QUICK_BID_STEPS, [1000, 2000, 3000, 5000]);
  assert.deepEqual(QUICK_BID_STEPS.map(step => quickBidTotal(a, step)), [4000, 5000, 6000, 8000]);
  assert.equal(validBid(a, { purse: 3999 }, quickBidTotal(a, 1000)), false);
  assert.equal(validBid(a, { purse: 8000 }, quickBidTotal(a, 5000)), true);
  assert.equal(suggestedBid(a, { purse: 4000 }), '4000');
});