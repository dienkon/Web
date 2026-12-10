import React, { useEffect } from 'react';
import { Rescue3DScene } from './Rescue3DScene';
import { Rescue3DHUD } from './Rescue3DHUD';
import { rescueAvatarRef, useRescue3DStore } from './useRescue3DStore';

export const Rescue3DGame: React.FC<{ onExitToMenu: () => void }> = ({ onExitToMenu }) => {
  const selectMission = useRescue3DStore((s) => s.selectMission);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === '1') {
      const dbg = window as unknown as {
        __RESCUE3D_STORE__?: typeof useRescue3DStore;
        __RESCUE3D_AVATAR__?: typeof rescueAvatarRef;
      };
      dbg.__RESCUE3D_STORE__ = useRescue3DStore;
      dbg.__RESCUE3D_AVATAR__ = rescueAvatarRef;
    }
    const mParam = Number(params.get('mission'));
    const autoStart = params.get('autostart') === '1';
    if (Number.isFinite(mParam) && mParam >= 1) {
      selectMission(mParam - 1, autoStart);
    } else if (autoStart) {
      selectMission(0, true);
    }
  }, [selectMission]);

  return (
    <div
      className="fixed inset-0 z-30 overflow-hidden bg-[#F7FAFD] font-sans select-none"
      data-rescue-3d="true"
    >
      <Rescue3DScene />
      <Rescue3DHUD onExitToMenu={onExitToMenu} />
    </div>
  );
};
