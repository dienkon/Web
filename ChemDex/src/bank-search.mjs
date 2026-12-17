const digits = s => s.replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080));
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll("đ", "d");

export function indexBank(rows) {
  return rows.map(row => {
    const title = digits(row.title);
    const group = digits(row.group);
    const foldedTitle = fold(title);
    const foldedGroup = fold(group);
    const text = [foldedTitle, fold(digits(row.detail ?? "")), foldedGroup].join(" ");
    return { row, title, group, foldedTitle, foldedGroup, text };
  });
}

// Keep the original order within each tier. A match in the details still
// helps with partial queries, but AgClO3 must not bury the AgCl product.
export function searchBank(index, query, group = "") {
  const raw = digits(query.trim());
  const terms = fold(raw).split(/\s+/);
  const tiers = [[], [], [], []];
  for (const entry of index) {
    if (group && entry.row.group !== group) continue;
    if (raw && !terms.every(term => entry.text.includes(term))) continue;
    let rank = 3;
    if (raw) {
      if (entry.group === raw || entry.title === raw) rank = 0;
      else if (terms.includes(entry.foldedGroup) || terms.includes(entry.foldedTitle)) rank = 1;
      else if (terms.every(term => wholeTerm(entry.text, term))) rank = 2;
    }
    tiers[rank].push(entry.row);
  }
  return tiers.flat();
}

function wholeTerm(text, term) {
  for (let i = text.indexOf(term); i >= 0; i = text.indexOf(term, i + 1)) {
    if ((i === 0 || !/[a-z0-9]/.test(text[i - 1])) && !/[a-z0-9]/.test(text[i + term.length] ?? "")) return true;
  }
  return false;
}
