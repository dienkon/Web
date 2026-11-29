/**
 * KAV Video Pro v1.0 - Background Service Worker
 */
chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeText({ text: 'x2' });
  chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
});
