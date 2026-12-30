// Preserve Vietnamese accents where folding would conflate an insult with a chemistry term.
export function moderateText(input: unknown) {
  const raw = String(input ?? '').normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\ufeff]/g,'');
  const words = raw.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const plain = words.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
  const abuse = /(?:^| )(?:đụ|địt|lồn|cặc|đéo|đĩ|óc chó|đồ ngu|ngu như chó|ngu vãi|đồ chó|chết mẹ|vãi lồn)(?: |$)/u.test(words)
    || /(?:^| )(?:d *[i1] *t *m *[e3]|d *u *m *[a4]|d *c *m|d *m *m|v *c *l|d *[i1] *t *c *[uư]|f *u *c *k|oc cho|do ngu|ngu nhu cho|con di|vai lon)(?: |$)/.test(plain);
  if (abuse) return {approved:false, reason:'Có từ ngữ xúc phạm hoặc thô tục. Hãy sửa lại trước khi gửi.'};
  if (/(?:^| )(?:keo nha cai|casino online|ban tai khoan|cho vay nong|nhan qua mien phi|kiem tien nhanh|ca do bong da)(?: |$)/.test(plain)
    || /(\bhttps?:\/\/[^\s]+)(?:\s+\1){2,}/i.test(raw))
    return {approved:false, reason:'Hãy bỏ nội dung quảng cáo hoặc liên kết lặp lại.'};
  return {approved:true,reason:''};
}
