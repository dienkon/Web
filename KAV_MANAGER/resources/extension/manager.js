/* Runs in extension origin; no externally_connectable API. */
window.managerBridge = async function ({ action, patch, tabId }) {
  if (action === 'initialize' || action === 'configure') {
    const previous = (await chrome.storage.local.get('kavState')).kavState || {};
    const state = { ...previous, ...patch, managerControlled: true, autoLoginEnabled: false, kavAccountPass: '', savedKavAccounts: [], pendingAutoLogin: false };
    await chrome.storage.local.set({ kavState: state });
    return { ok: true };
  }
  if (action === 'status') {
    const stored = await chrome.storage.local.get(['kavState', 'kavCourseProgress_v7']);
    let live = null;
    try { live = await chrome.tabs.sendMessage(tabId, { type: 'KAV_GET_LIVE_STATUS' }); } catch (_) {}
    if (live?.state) { delete live.state.kavAccountPass; delete live.state.geminiApiKey; delete live.state.savedKavAccounts; }
    return { ok: true, live, progress: stored.kavCourseProgress_v7 || null };
  }
  if (['start', 'pause', 'stop'].includes(action)) {
    const previous = (await chrome.storage.local.get('kavState')).kavState || {};
    await chrome.storage.local.set({ kavState: { ...previous, isRunning: action === 'start' } });
    try { await chrome.tabs.sendMessage(tabId, { type: 'KAV_TOGGLE_RUN', forceState: action === 'start' }); } catch (_) {}
    return { ok: true };
  }
  if (action === 'tabs') return chrome.tabs.query({ url: ['https://*.khanacademy.org/*'] });
  throw new Error('Lệnh không được hỗ trợ');
};
