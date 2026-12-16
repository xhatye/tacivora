import {useEffect, useRef, useState, type ReactNode} from 'react';
import {usePreviewMotion} from './usePreviewMotion';

export default function FlowClip({name, children}: {name: string; children: ReactNode}) {
  const region = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const active = usePreviewMotion(region, true);

  useEffect(() => {
    if (active) setLoaded(true);
  }, [active]);

  useEffect(() => {
    const player = video.current;
    if (!player || !loaded) return;
    if (active) void player.play().catch(() => {});
    else player.pause();
  }, [active, loaded]);

  return (
    <div className="pv-flow-visual" ref={region} aria-hidden="true">
      {children}
      <video
        ref={video}
        className="pv-flow-clip"
        data-visible={hasFrame}
        src={loaded ? '/brand/flow-' + name + '.mp4?v=3' : undefined}
        preload="none"
        muted
        loop
        playsInline
        onPlaying={() => setHasFrame(true)}
        onError={() => setHasFrame(false)}
      />
    </div>
  );
}
