// Unscoped legacy reading lists belong to this browser's guest profile.
// Never import them automatically into an authenticated account.
export function accountKey(key: string, uid?: string | null) {
  return uid ? key + ':user:' + encodeURIComponent(uid) : key;
}

export interface PostDraft { id: string; text: string }

export function readPostDraft(storage: Pick<Storage, 'getItem'>, key: string): PostDraft | null {
  try {
    const draft = JSON.parse(storage.getItem(key) ?? 'null');
    return typeof draft?.text === 'string' && typeof draft.id === 'string' && /^[a-zA-Z0-9]{20}$/.test(draft.id)
      ? { id: draft.id, text: draft.text } : null;
  } catch { return null; }
}

// A retry after an ambiguous network failure must not reset likes or comments.
export function shouldCreatePost(existing: { authorId?: string; content?: string } | undefined,
  uid: string, text: string) {
  if (!existing) return true;
  if (existing.authorId === uid && existing.content === text) return false;
  throw Error('Bản nháp đã thay đổi trong một phiên khác.');
}
