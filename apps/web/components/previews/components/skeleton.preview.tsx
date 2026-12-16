"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonBlock, SkeletonCircle, SkeletonLine } from "@/components/ui/skeleton";

const WAVE = [18, 34, 52, 40, 66, 84, 58, 72, 96, 70, 48, 62, 88, 74, 44, 56, 78, 60, 36, 50, 68, 42, 26, 14];

export function SkeletonPreview() {
  const [loading, setLoading] = useState(true);

  // Stands in for a request: the recording arrives after a moment.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 2600);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <div className="w-full rounded-2xl border border-border bg-card p-4 shadow-xs">
        <Skeleton
          loading={loading}
          label="Recording"
          placeholder={
            <div className="flex flex-col gap-4">
              <SkeletonBlock height={128} />
              <div className="flex items-center gap-3">
                <SkeletonCircle size={40} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <SkeletonLine width="46%" />
                  <SkeletonLine width="72%" size="sm" />
                </div>
              </div>
              <div className="flex flex-col">
                <SkeletonLine />
                <SkeletonLine width="84%" />
              </div>
            </div>
          }
        >
          <article className="flex flex-col gap-4">
            <div
              aria-hidden="true"
              className="flex h-32 items-center justify-center gap-1 rounded-xl border border-border bg-surface-2 px-6"
            >
              {WAVE.map((height, index) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: the wave is a fixed drawing.
                  key={index}
                  className="w-1.5 rounded-full bg-foreground/80"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Avatar size="md">
                <AvatarFallback>MO</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm leading-5 font-semibold text-foreground">Mara Okafor</h3>
                <p className="text-xs leading-4 text-muted-foreground">Field recording, Lisbon harbour</p>
              </div>
            </div>
            <p className="text-sm leading-5 text-muted-foreground">
              Ferries, gulls and a slow tide, taped at first light from the end of the long pier.
            </p>
          </article>
        </Skeleton>
      </div>
      <Button variant="outline" size="sm" aria-disabled={loading} onClick={() => setLoading(true)}>
        <RotateCw aria-hidden="true" className="size-3.5" />
        Load again
      </Button>
    </div>
  );
}
