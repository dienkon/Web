const sum = rows => rows.reduce((total, row) => total + Number(row.amount || 0), 0);
export function dayKey(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
function daysBefore(now, days) { return dayKey(new Date(new Date(now).getTime() - days * 86400000)); }
export function financeSummary(data, period = '30', now = new Date()) {
  const today = dayKey(now), first = period === 'all' ? '' : daysBefore(now, Number(period) - 1);
  const inPeriod = date => { const key = dayKey(date); return !!key && key <= today && (!first || key >= first); };
  const orders = data.orders || [], payments = data.payments || [], payouts = data.payouts || [], expenses = data.expenses || [];
  const receipts = payments.filter(row => inPeriod(row.at)), costs = payouts.filter(row => inPeriod(row.at)), otherCosts = expenses.filter(row => inPeriod(row.at));
  const booked = orders.filter(order => inPeriod(order.createdAt)).reduce((total, order) => total + order.total, 0);
  const collected = sum(receipts), paidOut = sum(costs) + sum(otherCosts);
  const dueFor = (order, type) => Math.round(order.total * (type === 'team' ? (order.team ? order.teamRate : 0) : (order.referrer ? order.referralRate : 0)) / 100);
  const outstanding = orders.reduce((total, order) => total + Math.max(0, order.total - sum(payments.filter(row => row.orderId === order.id))), 0);
  const teamDue = orders.reduce((total, order) => total + Math.max(0, dueFor(order, 'team') - sum(payouts.filter(row => row.orderId === order.id && row.type === 'team'))), 0);
  const referralDue = orders.reduce((total, order) => total + Math.max(0, dueFor(order, 'referral') - sum(payouts.filter(row => row.orderId === order.id && row.type === 'referral'))), 0);
  const ledger = [
    ...receipts.map(row => ({ ...row, kind: 'receipt', label: row.amount < 0 ? 'Điều chỉnh thu' : 'Thu khách', cash: row.amount })),
    ...costs.map(row => ({ ...row, kind: row.type, label: row.type === 'team' ? 'Chi team' : 'Hoa hồng', cash: -row.amount })),
    ...otherCosts.map(row => ({ ...row, kind: 'expense', label: 'Chi phí khác', cash: -row.amount }))
  ].sort((a, b) => b.at.localeCompare(a.at));
  const trend = [];
  const count = period === '7' ? 7 : 6;
  for (let index = count - 1; index >= 0; index--) {
    let start, end, label;
    if (period === 'all') {
      const month = new Date(today + 'T12:00:00+07:00'); month.setUTCDate(1); month.setUTCMonth(month.getUTCMonth() - index);
      start = dayKey(month).slice(0, 7) + '-01'; const next = new Date(month); next.setUTCMonth(next.getUTCMonth() + 1); end = dayKey(next).slice(0, 7) + '-01'; label = start.slice(5, 7) + '/' + start.slice(2, 4);
    } else {
      const width = period === '7' ? 1 : 5;
      start = daysBefore(now, index * width + width - 1); end = daysBefore(now, index * width - 1); label = start.slice(8) + '/' + start.slice(5, 7);
    }
    const matches = row => { const key = dayKey(row.at); return key >= start && key < end; };
    trend.push({ label, incoming: sum(payments.filter(matches)), outgoing: sum(payouts.filter(matches)) + sum(expenses.filter(matches)) });
  }
  const breakdown = { video: 0, exercise: 0, time: 0, manual: 0 };
  for (const order of orders.filter(order => inPeriod(order.createdAt))) {
    const lines = order.lines || [], weight = lines.reduce((total, line) => total + Number(line.amount || 0), 0); let assigned = 0;
    lines.forEach((line, index) => { const amount = index === lines.length - 1 ? order.total - assigned : Math.round(order.total * (weight ? line.amount / weight : 1 / lines.length)); assigned += amount; breakdown[line.type || 'manual'] = (breakdown[line.type || 'manual'] || 0) + amount; });
  }
  return { booked, collected, paidOut, net: collected - paidOut, outstanding, teamDue, referralDue, teamPaid: sum(costs.filter(row => row.type === 'team')), referralPaid: sum(costs.filter(row => row.type === 'referral')), otherPaid: sum(otherCosts), ledger, trend, breakdown, period };
}
export function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value !== 'number' && /^[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
