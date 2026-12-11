"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  cropImage,
  type ImageCrop,
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@/components/ui/image-cropper";

const SAMPLE_SCENE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2a66c8"/><stop offset="65%" stop-color="#bf5520"/><stop offset="100%" stop-color="#f4f4f1"/></linearGradient></defs><rect width="640" height="420" fill="url(#sky)"/><circle cx="470" cy="128" r="50" fill="#fcfcfa" opacity="0.9"/><path d="M0 295 130 185l110 92 130-128 125 120 85-58 60 36v173H0z" fill="#2b2c30" opacity="0.72"/><path d="M0 340l165-78 118 68 152-76 205 84v82H0z" fill="#16171a" opacity="0.88"/><path d="M0 385q160-30 320-8t320-6v49H0z" fill="#0e0f10"/></svg>`,
)}`;

const ASPECT_OPTIONS = [
  { label: "Free", value: undefined },
  { label: "1:1", value: 1 },
  { label: "16:9", value: 16 / 9 },
] as const;

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

export function ImageCropperPreview() {
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(16 / 9);
  const [crop, setCrop] = useState<Required<ImageCrop> | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleExport() {
    if (!crop) return;
    try {
      const file = await cropImage(SAMPLE_SCENE, crop, { width: 160 });
      if (!mountedRef.current) return;
      setPreviewUrl(URL.createObjectURL(file));
    } catch {
      // Ignore canvas/image decode failures in restricted environments.
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {ASPECT_OPTIONS.map((option) => (
            <Button
              key={option.label}
              size="sm"
              variant={aspectRatio === option.value ? "primary" : "outline"}
              onClick={() => setAspectRatio(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="secondary" disabled={!crop} onClick={handleExport}>
          Crop preview
        </Button>
      </div>

      <ImageCropper
        aria-label="Horizon artwork cropper"
        src={SAMPLE_SCENE}
        aspectRatio={aspectRatio}
        minWidth={64}
        minHeight={64}
        maxZoom={3}
        sound
        onCropChange={(next) => setCrop(next)}
      >
        <ImageCropperViewport>
          <ImageCropperImage alt="Geometric mountain horizon" />
          <ImageCropperSelection>
            <ImageCropperGrid />
          </ImageCropperSelection>
          {HANDLES.map((position) => (
            <ImageCropperHandle key={position} position={position} />
          ))}
        </ImageCropperViewport>

        <div className="flex items-center gap-2">
          <ImageCropperZoom className="flex-1" />
          <ImageCropperRotate />
          <ImageCropperFlip />
        </div>
      </ImageCropper>

      {previewUrl ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-2">
          <img
            src={previewUrl}
            alt="Cropped output preview"
            className="h-12 w-auto rounded-md border border-border object-cover"
          />
          <span className="text-xs tabular-nums text-muted-foreground">
            {crop ? `${crop.width} × ${crop.height} px` : ""}
          </span>
        </div>
      ) : null}
    </div>
  );
}
