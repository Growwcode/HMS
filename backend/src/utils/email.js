const nodemailer = require('nodemailer');
const env = require('../config/env');

async function sendReceiptEmail({ to, restaurantName, order, payment }) {
  if (!to) return false;

  const subject = `Receipt for Order #${order.orderNumber} - ${restaurantName}`;
  const itemLines = (order.items || [])
    .map((i) => `- ${i.quantity}x ${i.name}${i.size ? ` (${i.size})` : ''} : $${(i.unitPrice * i.quantity).toFixed(2)}`)
    .join('\n');

  const text = [
    `Thank you for dining at ${restaurantName}!`,
    `Order #: ${order.orderNumber}`,
    `Table: ${order.tableNumber}`,
    '',
    'Items:',
    itemLines,
    '',
    `Subtotal: $${Number(order.subtotal || 0).toFixed(2)}`,
    `Discount: -$${Number(order.discount || 0).toFixed(2)}`,
    `Tax: $${Number(order.tax || 0).toFixed(2)}`,
    `Tip: $${Number(payment.tip || 0).toFixed(2)}`,
    `Amount Paid: $${Number(payment.amount || 0).toFixed(2)} (${payment.method.toUpperCase()})`,
    '',
    `Paid at: ${new Date(payment.paidAt || Date.now()).toLocaleString()}`,
  ].join('\n');

  if (!env.smtp.host || !env.smtp.user) {
    console.log(`[Email Receipt Simulated -> ${to}]\n${text}`);
    return true;
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
  });

  return true;
}

module.exports = { sendReceiptEmail };
