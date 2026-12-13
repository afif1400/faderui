"use client";

import { useEffect, useRef, useState } from "react";
import { AudioMeter } from "@/components/micro/audio-meter";
import { Button } from "@/components/ui/button";

// A made-up signal for the demo: a slow swell with a little jitter. The meter
// itself only reads the level and samples it is given; it never opens a mic.
function useDemoSignal(running: boolean) {
  const [level, setLevel] = useState(0);
  const [samples, setSamples] = useState<number[]>([]);
  const spikeRef = useRef(0);

  useEffect(() => {
    if (!running) {
      setLevel(0);
      setSamples([]);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const swell = 0.45 + 0.25 * Math.sin(t * 1.3) + 0.08 * Math.sin(t * 7.1);
      const spike = spikeRef.current > now ? 1.08 : 0;
      const next = Math.max(spike, Math.min(0.98, swell + (Math.random() - 0.5) * 0.08));
      setLevel(next);
      setSamples(Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.55 + t * 9) * next * (0.7 + 0.3 * Math.sin(i * 0.13 + t))));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  return { level, samples, spike: () => (spikeRef.current = performance.now() + 120) };
}

export function AudioMeterPreview() {
  const [running, setRunning] = useState(false);
  const { level, samples, spike } = useDemoSignal(running);

  return (
    <div className="flex w-full max-w-80 flex-col gap-4">
      <AudioMeter label="Master" level={level} />
      <AudioMeter label="Scope" variant="scope" level={level} samples={samples} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={running ? "outline" : "primary"} onClick={() => setRunning((value) => !value)}>
          {running ? "Stop signal" : "Start signal"}
        </Button>
        <Button size="sm" variant="outline" disabled={!running} onClick={spike}>
          Send a peak
        </Button>
      </div>
    </div>
  );
}
