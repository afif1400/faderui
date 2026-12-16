import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  cropImage,
  type ImageCrop,
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  type ImageCropperMode,
  ImageCropperRotate,
  ImageCropperSelection,
  type ImageCropperShape,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@/components/ui/image-cropper";
import { tickSound } from "@/lib/sounds/tick";

afterEach(cleanup);

const TEST_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#2a66c8"/></svg>',
)}`;

function loadImage(img: HTMLImageElement, width = 640, height = 420) {
  Object.defineProperty(img, "naturalWidth", { configurable: true, value: width });
  Object.defineProperty(img, "naturalHeight", { configurable: true, value: height });
  fireEvent.load(img);
}

describe("ImageCropper", () => {
  test("re-exports cropImage, passes axe, supports keyboard/controls, localized labels, and UI SDK agent", async () => {
    expect(typeof cropImage).toBe("function");

    const agent = createAgent();
    let latestCrop: Required<ImageCrop> | null = null;

    const { container, getByRole } = render(
      <div>
        <ImageCropper
          aria-label="Cover cropper"
          src={TEST_IMAGE}
          maxZoom={3}
          labels={{
            selectionLabel: "Active crop box",
            zoomLabel: "Magnification",
            rotateLabel: "Turn clockwise",
          }}
          onCropChange={(crop) => {
            latestCrop = crop;
          }}
        >
          <ImageCropperViewport>
            <ImageCropperImage alt="Sample landscape" />
            <ImageCropperSelection>
              <ImageCropperGrid />
            </ImageCropperSelection>
            <ImageCropperHandle position="nw" />
            <ImageCropperHandle position="se" />
          </ImageCropperViewport>
          <ImageCropperZoom />
          <ImageCropperRotate />
          <ImageCropperFlip />
        </ImageCropper>

        <ImageCropper aria-label="Locked cropper" src={TEST_IMAGE} disabled>
          <ImageCropperViewport>
            <ImageCropperImage alt="Locked landscape" />
            <ImageCropperSelection />
          </ImageCropperViewport>
        </ImageCropper>
      </div>,
    );

    // Let happy-dom's initial complete/0x0 microtask settle before simulating image load.
    await act(async () => {});

    const images = container.querySelectorAll<HTMLImageElement>(
      'img[data-slot="image-cropper-image"]',
    );
    for (const img of images) loadImage(img);

    const getCrop = () => {
      if (!latestCrop) throw new Error("Expected latestCrop to be populated after image load");
      return latestCrop;
    };

    expect(latestCrop).not.toBeNull();
    expect((await axe(container)).violations).toEqual([]);

    const selection = getByRole("slider", { name: "Active crop box" });
    expect(selection).toBeTruthy();
    expect(getByRole("slider", { name: "Magnification" })).toBeTruthy();

    const startX = getCrop().x;
    act(() => {
      selection.focus();
    });
    fireEvent.keyDown(selection, { key: "ArrowRight", shiftKey: true });
    expect(getCrop().x).toBeGreaterThan(startX);

    const rotateBtn = getByRole("button", { name: "Turn clockwise" });
    fireEvent.click(rotateBtn);
    expect(getCrop().rotation).toBe(90);

    const snap = agent.snapshot();
    const coverEntry = snap.find(
      (item) => item.component === "image-cropper" && item.label === "Cover cropper",
    );
    if (!coverEntry) throw new Error("Expected Cover cropper in agent snapshot");

    const flipRes = await act(() =>
      agent.act({ steps: [{ ref: coverEntry.ref, action: "flip", args: ["horizontal"] }] }),
    );
    expect(flipRes.ok).toBe(true);
    expect(getCrop().flipX).toBe(true);

    const zoomRes = await act(() =>
      agent.act({ steps: [{ ref: coverEntry.ref, action: "setZoom", args: [2] }] }),
    );
    expect(zoomRes.ok).toBe(true);

    const lockedEntry = snap.find(
      (item) => item.component === "image-cropper" && item.label === "Locked cropper",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked cropper", action: "rotate", args: [1] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of the state on every part", () => {
    // The exported types name what the props take.
    const shape: ImageCropperShape = "circle";
    const mode: ImageCropperMode = "box";
    render(
      <ImageCropper src="data:," shape={shape} mode={mode} className={() => "fn-root"}>
        <ImageCropperViewport className={(state) => `fn-viewport-${state.mode}`}>
          <ImageCropperImage alt="" className={() => "fn-image"} />
          <ImageCropperSelection className={(state) => `fn-selection-${state.shape}`}>
            <ImageCropperGrid className={() => "fn-grid"} />
          </ImageCropperSelection>
          <ImageCropperHandle position="se" className={() => "fn-handle"} />
        </ImageCropperViewport>
        <ImageCropperZoom className={() => "fn-zoom"} />
        <ImageCropperRotate className={() => "fn-rotate"} />
        <ImageCropperFlip className={() => "fn-flip"} />
      </ImageCropper>,
    );

    const parts = ["root", "viewport-box", "image", "selection-circle", "grid", "handle", "zoom", "rotate", "flip"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("sound plays for a crop adjustment, not for the first crop as the image loads", async () => {
    const play = spyOn(tickSound, "play").mockImplementation(() => {});
    const reasons: string[] = [];
    const { container, getByRole } = render(
      <ImageCropper src={TEST_IMAGE} sound onCropCommit={(_, details) => reasons.push(details.reason)}>
        <ImageCropperViewport>
          <ImageCropperImage alt="Sample landscape" />
          <ImageCropperSelection />
        </ImageCropperViewport>
        <ImageCropperRotate />
      </ImageCropper>,
    );
    await act(async () => {});
    const img = container.querySelector("img");
    if (!img) throw new Error("Expected the cropper image");
    loadImage(img);
    expect(reasons).toEqual(["image-load"]);
    expect(play).toHaveBeenCalledTimes(0);

    fireEvent.click(getByRole("button", { name: "Rotate 90 degrees clockwise" }));
    expect(reasons).toEqual(["image-load", "rotate-press"]);
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });
});
