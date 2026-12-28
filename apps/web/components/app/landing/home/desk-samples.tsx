"use client";

import { Bold, Italic, Underline } from "lucide-react";
import { useTranslations } from "use-intl";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import {
  ImageCropper,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "@/components/ui/image-cropper";
import { JogWheel } from "@/components/ui/jog-wheel";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";

// The few pieces of the desk that are set differently from the library's small versions.

// Grey and blue: orange on this screen is what the AI changed.
const SCENE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb6cf"/><stop offset=".55" stop-color="#e9d9c8"/><stop offset="1" stop-color="#f7efe6"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d9bb0"/><stop offset="1" stop-color="#c3c5cc"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6b80"/><stop offset="1" stop-color="#8f98a6"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3947"/><stop offset="1" stop-color="#4b5564"/></linearGradient></defs><rect width="640" height="420" fill="url(#sky)"/><circle cx="452" cy="138" r="44" fill="#fff8ee"/><path d="M0 268 92 196l66 44 98-104 112 118 70-52 88 70 114-66v214H0z" fill="url(#a)"/><path d="M0 322l120-84 86 62 108-92 126 104 82-44 118 60v92H0z" fill="url(#b)"/><path d="M0 372q88-58 178-30t190-18 272 22v74H0z" fill="url(#c)"/></svg>`,
)}`;

export function CropSample() {
  const t = useTranslations("Landing.hero.samples");
  return (
    <ImageCropper aria-label={t("crop")} src={SCENE} aspectRatio={16 / 9} minWidth={64} minHeight={64} sound className="w-full">
      <ImageCropperViewport>
        <ImageCropperImage alt={t("picture")} />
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

export function WheelSample() {
  const t = useTranslations("Landing.hero.samples");
  return <JogWheel aria-label={t("frame")} defaultValue={79} size={196} detents={24} sound />;
}

export function SwitchSample() {
  const t = useTranslations("Landing.hero.samples");
  return (
    <>
      <Switch aria-label={t("wifi")} defaultChecked sound className="scale-150" />
      <Switch aria-label={t("bluetooth")} sound className="scale-150" />
    </>
  );
}

export function PublishSample() {
  const t = useTranslations("Landing.hero.samples");
  return (
    <>
      <SegmentedControl defaultValue="week" aria-label={t("range")} sound>
        <SegmentedControlItem value="day">{t("day")}</SegmentedControlItem>
        <SegmentedControlItem value="week">{t("week")}</SegmentedControlItem>
      </SegmentedControl>
      <Button size="lg" sound>
        {t("publish")}
      </Button>
    </>
  );
}

const CODE = `const agent = createAgent();

agent.snapshot();
await agent.act({ steps });
`;
const KEYWORD = "text-[color-mix(in_oklab,color-mix(in_oklch,var(--sky)_55%,var(--destructive))_88%,var(--foreground))]";
const CALL = "text-[color-mix(in_oklab,var(--sky)_88%,var(--foreground))]";

/** Colored by hand: the highlighter of the other code blocks is a large download for four lines. */
export function CodeSample() {
  return (
    <CodeBlock
      files={[
        {
          name: "agent.ts",
          code: CODE,
          highlightLines: [4],
          highlighted: (
            <>
              <span className={KEYWORD}>const</span> agent = <span className={CALL}>createAgent</span>();{"\n\n"}
              agent.<span className={CALL}>snapshot</span>();{"\n"}
              <span className={KEYWORD}>await</span> agent.<span className={CALL}>act</span>({"{ steps }"});
            </>
          ),
        },
      ]}
    />
  );
}

const STYLES = [
  ["bold", Bold],
  ["italic", Italic],
  ["underline", Underline],
] as const;

export function StyleSample() {
  const t = useTranslations("Landing.hero.samples");
  return (
    <ToggleGroup
      multiple
      defaultValue={["bold"]}
      aria-label={t("style")}
      size="lg"
      sound
      className="w-full justify-between border-0 bg-transparent p-0 shadow-none"
    >
      {STYLES.map(([style, Glyph]) => (
        <Toggle key={style} value={style} aria-label={t(style)} className="not-data-[pressed]:bg-surface-2">
          <ToggleIcon>
            <Glyph className="size-5!" />
          </ToggleIcon>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
