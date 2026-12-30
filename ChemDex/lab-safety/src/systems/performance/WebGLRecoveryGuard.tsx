import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Listens for WebGL context loss/restoration on the active R3F renderer canvas,
 * preventing permanent black screens and notifying the host overlay cleanly.
 */
export function WebGLRecoveryGuard({
  onContextLost,
  onContextRestored,
}: {
  onContextLost?: () => void;
  onContextRestored?: () => void;
}) {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    const dom = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      onContextLost?.();
    };
    const handleRestored = () => {
      invalidate();
      onContextRestored?.();
    };
    dom.addEventListener('webglcontextlost', handleLost, false);
    dom.addEventListener('webglcontextrestored', handleRestored, false);
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost, false);
      dom.removeEventListener('webglcontextrestored', handleRestored, false);
    };
  }, [gl, invalidate, onContextLost, onContextRestored]);

  return null;
}
