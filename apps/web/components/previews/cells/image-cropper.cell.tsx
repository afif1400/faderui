"use client";

import {
  ImageCropper,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "@/components/ui/image-cropper";

const SCENE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2a66c8"/><stop offset="65%" stop-color="#bf5520"/><stop offset="100%" stop-color="#f4f4f1"/></linearGradient></defs><rect width="640" height="420" fill="url(#sky)"/><circle cx="470" cy="128" r="50" fill="#fcfcfa" opacity="0.9"/><path d="M0 295 130 185l110 92 130-128 125 120 85-58 60 36v173H0z" fill="#2b2c30" opacity="0.72"/><path d="M0 340l165-78 118 68 152-76 205 84v82H0z" fill="#16171a" opacity="0.88"/><path d="M0 385q160-30 320-8t320-6v49H0z" fill="#0e0f10"/></svg>`,
)}`;

export function ImageCropperCell() {
  return (
    <ImageCropper aria-label="Crop the picture" src={SCENE} aspectRatio={16 / 9} minWidth={64} minHeight={64} sound className="w-full">
      <ImageCropperViewport>
        <ImageCropperImage alt="Mountains at sunset" />
        <ImageCropperSelection>
          <ImageCropperGrid />
        </ImageCropperSelection>
        {(["nw", "ne", "se", "sw"] as const).map((position) => (
          <ImageCropperHandle key={position} position={position} />
        ))}
      </ImageCropperViewport>
    </ImageCropper>
  );
}
