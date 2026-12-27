import { afterEach, describe, expect, it, vi } from 'vitest';

import { createLabTourStore } from '../src/store/useLabTour';

vi.mock('../src/store/useAppStore', () => ({ useAppStore: { getState: () => ({ vessels: {} }) } }));

afterEach(() => { vi.unstubAllGlobals(); });

const lesson = '?experiment=agcl_curdy_precipitation';
const auto = '?mode=auto&reaction=agno3_nacl';
const links = ['', auto, lesson, lesson + '&observe=1', '?experiment=missing&observe=1'];
for (const profile of ['new', 'paused', 'completed', 'blocked']) {
  describe(profile, () => {
    it.each(links)('tour on entry %s', search => {
      const saved = profile === 'paused' || profile === 'completed';
      const setItem = vi.fn();
      vi.stubGlobal('localStorage', {
        getItem() {
          if (profile === 'blocked') throw Error('storage disabled');
          return saved ? JSON.stringify({ index: 2, completed: profile === 'completed', done: [], vesselId: null }) : null;
        },
        setItem,
      });
      const state = createLabTourStore().getState;
      state().initialize(true, search);
      expect(state().active).toBe(!saved && search !== auto && !search.startsWith(lesson));
      expect(state().index).toBe(saved ? 2 : 0);
      expect(setItem).not.toHaveBeenCalled();
      state().start();
      expect(state().active).toBe(true);
      state().pause();
      expect(state().active).toBe(false);
      expect(state().index).toBe(profile === 'paused' ? 2 : 0);
    });
  });
}
