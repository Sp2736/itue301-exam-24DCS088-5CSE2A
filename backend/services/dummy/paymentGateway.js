/**
 * PaymentGateway — Simulated card and UPI payment processor logging [DUMMY-PAY]
 * Owner: A07 | Used by: paymentService
 */
const { dummyPaymentDelayMs } = require('../../config');

/**
 * Simulate charging a dummy payment method. Only last4 is accepted for cards.
 * @param {{ amount: number, method: string, last4?: string, upiId?: string, delayMs?: number }} input
 */
exports.charge = async ({ amount, method, last4, upiId, delayMs = dummyPaymentDelayMs }) => {
  await new Promise((r) => setTimeout(r, delayMs));
  const txn = `DUMMY-TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  if (method === 'card' && last4 === '0002') {
    console.log(`[DUMMY-PAY] DECLINED method=card last4=${last4} amount=${amount}`);
    return { ok: false, transactionId: txn, failureReason: 'Card declined (dummy)' };
  }
  if (method === 'upi' && upiId === 'fail@dummy') {
    console.log(`[DUMMY-PAY] DECLINED method=upi upi=${upiId} amount=${amount}`);
    return { ok: false, transactionId: txn, failureReason: 'UPI payment declined (dummy)' };
  }

  console.log(`[DUMMY-PAY] CHARGED txn=${txn} method=${method} amount=${amount}`);
  return { ok: true, transactionId: txn };
};
