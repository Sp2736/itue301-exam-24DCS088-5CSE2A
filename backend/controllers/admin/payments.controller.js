/**
 * AdminPaymentsController — Admin payment listing, refund, and cash-at-clinic mark-paid
 * Owner: A07 | Used by: routes/admin.routes
 */
const s = require('../../services/paymentService');

exports.listPayments = async (req, res, next) => {
  try {
    const { items, ...meta } = await s.listAdmin(req.query);
    res.json({ success: true, data: items, ...meta });
  } catch (e) { next(e); }
};

exports.refundPayment = async (req, res, next) => {
  try { res.json({ success: true, data: await s.adminRefund(req.params.id) }); } catch (e) { next(e); }
};

exports.markPaid = async (req, res, next) => {
  try { res.json({ success: true, data: await s.adminMarkPaid(req.params.id) }); } catch (e) { next(e); }
};
