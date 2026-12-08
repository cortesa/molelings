import React, { createContext, useState } from 'react';
import './GameFrame.css';

export const FrameOverlay = createContext(null);

export function GameFrame({ embed, children }) {
  const [overlay, setOverlay] = useState(null);
  return <div className="frame-host" data-frame-embed={embed || undefined}>
    <div className="game-frame">
      <FrameOverlay.Provider value={overlay}>
        <div className="frame-viewport">{children}</div>
      </FrameOverlay.Provider>
      <div ref={setOverlay} className="frame-overlays" />
    </div>
  </div>;
}
