import type { ReactElement } from "react";
import { SPRING_PRESS } from "@/lib/ease";
import { CARD_TEXT_FONT, CARD_TITLE_FONT } from "@/lib/og-fonts";
import { allComponents, findCategory } from "@/lib/registry";

export const OG_SIZE = { width: 1200, height: 630 };

// Dark mode tokens from src/styles/globals.css (the site's main obsidian theme).
const BG = "#09090b";
const CARD = "#111113";
const SURFACE_2 = "#18181b";
const SURFACE_3 = "#242429";
const FG = "#f4f4f5";
const FG_SOFT = "rgba(244, 244, 245, 0.86)";
const ACCENT = "#fafafa";
const ACCENT_FG = "#09090b";
const MUTED = "#a1a1aa";
const INK_3 = "#71717a";
const BORDER = "rgba(255, 255, 255, 0.085)";
const BORDER_STRONG = "rgba(255, 255, 255, 0.16)";
const SKY = "#60a5fa";
const SUCCESS = "#4ade80";

const CARD_SHADOW = "inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 18px 40px rgba(0, 0, 0, 0.48)";

const TOTAL_ITEMS = allComponents().length;
const COMPONENT_COUNT = findCategory("components")?.components.length ?? 0;
const MICRO_COUNT = findCategory("micro-interactions")?.components.length ?? 0;
const SOUND_COUNT = findCategory("sounds")?.components.length ?? 0;

const FADER_CHANNELS = [
  { id: "ch1", value: 74, active: false },
  { id: "ch2", value: 38, active: false },
  { id: "ch3", value: 88, active: true },
  { id: "ch4", value: 56, active: false },
] as const;

const WAVE_BARS = [
  { id: "w0", h: 12, tone: "dim" },
  { id: "w1", h: 24, tone: "mid" },
  { id: "w2", h: 44, tone: "bright" },
  { id: "w3", h: 68, tone: "bright" },
  { id: "w4", h: 82, tone: "sky" },
  { id: "w5", h: 58, tone: "bright" },
  { id: "w6", h: 72, tone: "bright" },
  { id: "w7", h: 46, tone: "mid" },
  { id: "w8", h: 54, tone: "mid" },
  { id: "w9", h: 34, tone: "dim" },
  { id: "w10", h: 22, tone: "dim" },
  { id: "w11", h: 14, tone: "dim" },
  { id: "w12", h: 8, tone: "dim" },
] as const;

const STAGE_DOT_COLS = 18;
const STAGE_DOT_ROWS = 20;

type OgOptions = {
  title?: string;
  description?: string;
  label?: string;
  command?: string;
  logoSrc?: string;
  homepage?: boolean;
};

/** Small sculpted 3-channel fader emblem drawn in SVG. */
function FaderMark({ size = 36 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: SURFACE_2,
        border: `1px solid ${BORDER_STRONG}`,
        boxSizing: "border-box",
        boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.1)",
        flexShrink: 0,
      }}
    >
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
      >
        <line x1="5" y1="3" x2="5" y2="21" stroke={INK_3} strokeWidth="2" strokeLinecap="round" />
        <line x1="12" y1="3" x2="12" y2="21" stroke={INK_3} strokeWidth="2" strokeLinecap="round" />
        <line x1="19" y1="3" x2="19" y2="21" stroke={INK_3} strokeWidth="2" strokeLinecap="round" />
        <rect x="2.5" y="12.5" width="5" height="3.6" rx="1.2" fill={FG} />
        <rect x="9.5" y="5.2" width="5" height="3.6" rx="1.2" fill={ACCENT} />
        <rect x="16.5" y="9.5" width="5" height="3.6" rx="1.2" fill={SKY} />
      </svg>
    </div>
  );
}

/** Command key icon in SVG so Satori never depends on Unicode glyph coverage. */
function CommandGlyph({ size = 14, color = FG }: { size?: number; color?: string }) {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
    </svg>
  );
}

/** Play triangle icon for synthesized sound pad chips. */
function PlayGlyph({ size = 9, color = FG }: { size?: number; color?: string }) {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill={color}
    >
      <path d="M2.5 1.8L10 6L2.5 10.2V1.8Z" />
    </svg>
  );
}

/** Subtle dot-grid backdrop and precision frame hairlines. */
function StudioBackdrop() {
  const dots: Array<{ key: string; cx: number; cy: number }> = [];
  for (let row = 0; row < STAGE_DOT_ROWS; row += 1) {
    for (let col = 0; col < STAGE_DOT_COLS; col += 1) {
      dots.push({
        key: `d-${row}-${col}`,
        cx: 668 + col * 27,
        cy: 62 + row * 26,
      });
    }
  }

  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        left: 0,
        top: 0,
        width: 1200,
        height: 630,
      }}
    >
      {/* Ambient studio lighting over obsidian canvas */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 540,
          top: -70,
          width: 740,
          height: 740,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(96,165,250,0.15) 0%, rgba(96,165,250,0.045) 38%, rgba(9,9,11,0) 70%)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: -120,
          top: -150,
          width: 560,
          height: 560,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(250,250,250,0.065) 0%, rgba(9,9,11,0) 68%)",
        }}
      />

      {/* Full-canvas architectural hairlines + stage dot field */}
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        width={1200}
        height={630}
        viewBox="0 0 1200 630"
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <rect
          x="24"
          y="24"
          width="1152"
          height="582"
          rx="20"
          fill="none"
          stroke={BORDER}
          strokeWidth="1"
        />
        <line x1="640" y1="24" x2="640" y2="606" stroke={BORDER} strokeWidth="1" />
        {/* Precision corner registration ticks */}
        <line x1="24" y1="54" x2="36" y2="54" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="54" y1="24" x2="54" y2="36" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="1164" y1="54" x2="1176" y2="54" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="1146" y1="24" x2="1146" y2="36" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="24" y1="576" x2="36" y2="576" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="54" y1="594" x2="54" y2="606" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="1164" y1="576" x2="1176" y2="576" stroke={BORDER_STRONG} strokeWidth="1" />
        <line x1="1146" y1="594" x2="1146" y2="606" stroke={BORDER_STRONG} strokeWidth="1" />

        {dots.map((dot) => (
          <circle
            key={dot.key}
            cx={dot.cx}
            cy={dot.cy}
            r="1.15"
            fill="rgba(255, 255, 255, 0.085)"
          />
        ))}
      </svg>
    </div>
  );
}

/** 4-channel precision vertical fader module (244 x 296). */
function FaderBankModule() {
  const trackHeight = 182;
  const capHeight = 18;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: 244,
        height: 296,
        boxSizing: "border-box",
        borderRadius: 18,
        background: CARD,
        border: `1px solid ${BORDER_STRONG}`,
        padding: "16px 18px 14px 18px",
        boxShadow: CARD_SHADOW,
      }}
    >
      {/* Module header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: "0.12em",
            color: MUTED,
          }}
        >
          FADERS
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "3px 9px",
            borderRadius: 999,
            background: SURFACE_2,
            border: `1px solid ${BORDER}`,
            fontSize: 11,
            fontWeight: 500,
            color: FG,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 6,
              height: 6,
              borderRadius: 999,
              background: SKY,
            }}
          />
          <div style={{ display: "flex" }}>4 CH</div>
        </div>
      </div>

      {/* 4 vertical tracks with ruler scale ticks */}
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: trackHeight,
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 4px",
          boxSizing: "border-box",
        }}
      >
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          width={206}
          height={trackHeight}
          viewBox={`0 0 206 ${trackHeight}`}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {[0.12, 0.31, 0.5, 0.69, 0.88].map((ratio, idx) => {
            const y = Math.round(trackHeight * ratio);
            const major = idx === 0 || idx === 2 || idx === 4;
            return (
              <g key={ratio}>
                <line
                  x1="0"
                  y1={y}
                  x2="206"
                  y2={y}
                  stroke={major ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.04)"}
                  strokeWidth="1"
                />
                <line
                  x1="0"
                  y1={y}
                  x2={major ? "6" : "3"}
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.22)"
                  strokeWidth="1"
                />
                <line
                  x1={major ? "200" : "203"}
                  y1={y}
                  x2="206"
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.22)"
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </svg>

        {FADER_CHANNELS.map((ch) => {
          const fillHeight = Math.round((ch.value / 100) * trackHeight);
          const capTop = Math.max(
            0,
            Math.min(trackHeight - capHeight, trackHeight - fillHeight - Math.round(capHeight / 2)),
          );
          return (
            <div
              key={ch.id}
              style={{
                display: "flex",
                position: "relative",
                width: 38,
                height: trackHeight,
                justifyContent: "center",
                alignItems: "flex-end",
              }}
            >
              {/* Recessed track channel */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  width: 10,
                  height: trackHeight,
                  borderRadius: 999,
                  background: BG,
                  border: `1px solid ${BORDER}`,
                  boxSizing: "border-box",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    height: fillHeight,
                    borderRadius: 999,
                    background: ch.active
                      ? `linear-gradient(180deg, ${SKY} 0%, ${ACCENT} 36%, ${INK_3} 100%)`
                      : `linear-gradient(180deg, ${ACCENT} 0%, ${INK_3} 100%)`,
                  }}
                />
              </div>

              {/* Sculpted hardware fader cap */}
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  left: 2,
                  top: capTop,
                  width: 34,
                  height: capHeight,
                  borderRadius: 6,
                  background: ACCENT,
                  border: ch.active ? `1.5px solid ${SKY}` : "1px solid rgba(255,255,255,0.92)",
                  boxSizing: "border-box",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.72)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    width: 16,
                    height: 2,
                    borderRadius: 999,
                    background: ACCENT_FG,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Numeric readouts */}
      <div
        style={{
          display: "flex",
          width: "100%",
          justifyContent: "space-between",
          padding: "0 4px",
          boxSizing: "border-box",
        }}
      >
        {FADER_CHANNELS.map((ch) => (
          <div
            key={`${ch.id}-val`}
            style={{
              display: "flex",
              width: 38,
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 500,
              color: ch.active ? FG : MUTED,
            }}
          >
            {ch.value}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Stacked switches + speed segmented control + command keycaps (210 x 296). */
function ControlsColumn() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        width: 210,
        height: 296,
      }}
    >
      {/* Switch card (210 x 160) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 210,
          height: 160,
          boxSizing: "border-box",
          borderRadius: 18,
          background: CARD,
          border: `1px solid ${BORDER_STRONG}`,
          padding: "14px 16px 15px 16px",
          boxShadow: CARD_SHADOW,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 10,
            borderBottom: `1px solid ${BORDER}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                display: "flex",
                width: 8,
                height: 8,
                borderRadius: 999,
                background: SUCCESS,
                boxShadow: "0 0 0 3px rgba(74, 222, 128, 0.2)",
              }}
            />
            <div style={{ display: "flex", fontSize: 12, fontWeight: 500, color: FG }}>UI SDK</div>
          </div>
          <div style={{ display: "flex", fontSize: 11, fontWeight: 500, color: MUTED }}>Agent</div>
        </div>

        {/* Switch 1: ON */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", fontSize: 15, fontWeight: 500, color: FG }}>Motion</div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              width: 48,
              height: 26,
              borderRadius: 999,
              background: ACCENT,
              padding: 3,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                width: 20,
                height: 20,
                borderRadius: 999,
                background: ACCENT_FG,
              }}
            />
          </div>
        </div>

        {/* Switch 2: OFF */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", fontSize: 15, fontWeight: 500, color: MUTED }}>Mute</div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              width: 48,
              height: 26,
              borderRadius: 999,
              background: SURFACE_3,
              border: `1px solid ${BORDER_STRONG}`,
              padding: 3,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                width: 18,
                height: 18,
                borderRadius: 999,
                background: MUTED,
              }}
            />
          </div>
        </div>
      </div>

      {/* Segmented speed + keycaps card (210 x 122) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 210,
          height: 122,
          boxSizing: "border-box",
          borderRadius: 18,
          background: CARD,
          border: `1px solid ${BORDER_STRONG}`,
          padding: "14px 16px",
          boxShadow: CARD_SHADOW,
        }}
      >
        {/* Segmented Control */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            height: 36,
            borderRadius: 10,
            background: BG,
            border: `1px solid ${BORDER}`,
            padding: 3,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              flex: 1,
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 500,
              color: MUTED,
            }}
          >
            0.5x
          </div>
          <div
            style={{
              display: "flex",
              flex: 1,
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 7,
              background: ACCENT,
              fontSize: 12,
              fontWeight: 500,
              color: ACCENT_FG,
            }}
          >
            1x
          </div>
          <div
            style={{
              display: "flex",
              flex: 1,
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 500,
              color: MUTED,
            }}
          >
            2x
          </div>
        </div>

        {/* Sculpted keycaps row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", fontSize: 13, fontWeight: 500, color: MUTED }}>
            Command
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 34,
                height: 32,
                borderRadius: 8,
                background: SURFACE_2,
                border: `1px solid ${BORDER_STRONG}`,
                borderBottom: "3px solid rgba(255, 255, 255, 0.14)",
                boxSizing: "border-box",
              }}
            >
              <CommandGlyph size={14} color={FG} />
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 34,
                height: 32,
                borderRadius: 8,
                background: SURFACE_2,
                border: `1px solid ${BORDER_STRONG}`,
                borderBottom: "3px solid rgba(255, 255, 255, 0.14)",
                boxSizing: "border-box",
                fontSize: 14,
                fontWeight: 500,
                color: FG,
              }}
            >
              K
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Spring physics response curve plotted from lib/ease.ts tokens (244 x 200). */
function SpringCurveModule() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: 244,
        height: 200,
        boxSizing: "border-box",
        borderRadius: 18,
        background: CARD,
        border: `1px solid ${BORDER_STRONG}`,
        padding: "14px 18px 13px 18px",
        boxShadow: CARD_SHADOW,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: "0.12em",
            color: MUTED,
          }}
        >
          SPRING
        </div>
        <div style={{ display: "flex", fontSize: 12, fontWeight: 500, color: FG }}>
          {`${SPRING_PRESS.stiffness} / ${SPRING_PRESS.damping}`}
        </div>
      </div>

      {/* Spring response plot */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          width={206}
          height={112}
          viewBox="0 0 206 112"
          fill="none"
        >
          <defs>
            <linearGradient id="springArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SKY} stopOpacity="0.25" />
              <stop offset="100%" stopColor={SKY} stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Baseline + target settle line + peak guide */}
          <line x1="6" y1="98" x2="200" y2="98" stroke={BORDER} strokeWidth="1" />
          <line
            x1="6"
            y1="30"
            x2="200"
            y2="30"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line x1="76" y1="15" x2="76" y2="98" stroke="rgba(96, 165, 250, 0.2)" strokeWidth="1" />
          <line x1="6" y1="14" x2="6" y2="98" stroke={BORDER} strokeWidth="1" />

          {/* Filled curve area */}
          <path
            d="M 6 98 C 26 96, 42 54, 62 24 C 73 9, 86 15, 100 28 C 114 37, 128 31, 146 29 C 166 29, 184 30, 200 30 L 200 98 Z"
            fill="url(#springArea)"
          />
          {/* Crisp spring trajectory */}
          <path
            d="M 6 98 C 26 96, 42 54, 62 24 C 73 9, 86 15, 100 28 C 114 37, 128 31, 146 29 C 166 29, 184 30, 200 30"
            stroke={ACCENT}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Overshoot peak marker */}
          <circle cx="76" cy="15" r="7" fill="rgba(96, 165, 250, 0.26)" />
          <circle cx="76" cy="15" r="3.5" fill={SKY} stroke={ACCENT} strokeWidth="1.5" />
          {/* Start & settle anchors */}
          <circle cx="6" cy="98" r="3" fill={FG} />
          <circle cx="200" cy="30" r="2.5" fill={MUTED} />
        </svg>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 11,
          fontWeight: 500,
          color: MUTED,
        }}
      >
        <div style={{ display: "flex", color: FG }}>Press</div>
        <div style={{ display: "flex" }}>Panel</div>
        <div style={{ display: "flex" }}>Glide</div>
      </div>
    </div>
  );
}

/** Synthesized Web Audio waveform + sound pad chips (210 x 200). */
function AudioSynthModule() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: 210,
        height: 200,
        boxSizing: "border-box",
        borderRadius: 18,
        background: CARD,
        border: `1px solid ${BORDER_STRONG}`,
        padding: "14px 16px 13px 16px",
        boxShadow: CARD_SHADOW,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: "0.12em",
            color: MUTED,
          }}
        >
          WEB AUDIO
        </div>
        <div style={{ display: "flex", fontSize: 12, fontWeight: 500, color: SUCCESS }}>
          0 files
        </div>
      </div>

      {/* Symmetrical synthesized transient waveform */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: 92,
          padding: "0 2px",
          boxSizing: "border-box",
        }}
      >
        {WAVE_BARS.map((bar) => (
          <div
            key={bar.id}
            style={{
              display: "flex",
              width: 7,
              height: bar.h,
              borderRadius: 999,
              background:
                bar.tone === "sky"
                  ? SKY
                  : bar.tone === "bright"
                    ? ACCENT
                    : bar.tone === "mid"
                      ? MUTED
                      : SURFACE_3,
            }}
          />
        ))}
      </div>

      {/* Mini tactile sound pads */}
      <div style={{ display: "flex", gap: 8, width: "100%" }}>
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            height: 30,
            borderRadius: 8,
            background: SURFACE_2,
            border: `1px solid ${BORDER_STRONG}`,
            boxSizing: "border-box",
            fontSize: 12,
            fontWeight: 500,
            color: FG,
          }}
        >
          <PlayGlyph size={9} color={FG} />
          <div style={{ display: "flex" }}>Click</div>
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            height: 30,
            borderRadius: 8,
            background: BG,
            border: `1px solid ${BORDER}`,
            boxSizing: "border-box",
            fontSize: 12,
            fontWeight: 500,
            color: MUTED,
          }}
        >
          <PlayGlyph size={9} color={MUTED} />
          <div style={{ display: "flex" }}>Detent</div>
        </div>
      </div>
    </div>
  );
}

/** Shared right-hand studio console displaying real Fader UI motifs (468 x 510). */
function StudioRack() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        width: 468,
        height: 510,
      }}
    >
      <div style={{ display: "flex", gap: 14, width: 468, height: 296 }}>
        <FaderBankModule />
        <ControlsColumn />
      </div>
      <div style={{ display: "flex", gap: 14, width: 468, height: 200 }}>
        <SpringCurveModule />
        <AudioSynthModule />
      </div>
    </div>
  );
}

function titleFontSize(title: string, homepage: boolean) {
  if (homepage) return 104;
  if (title.length <= 8) return 88;
  if (title.length <= 12) return 78;
  if (title.length <= 16) return 68;
  if (title.length <= 24) return 58;
  return 46;
}

function labelDotColor(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("sound")) return SUCCESS;
  if (lower.includes("micro") || lower.includes("interaction")) return SKY;
  return ACCENT;
}

/** Formats install commands cleanly so the slug stays prominent and fits on one line. */
function splitCommand(command: string): { prefix: string; highlight: string } {
  // The command stays whole, scheme included, so it runs as printed.
  const lastSlash = command.lastIndexOf("/");
  if (lastSlash === -1) return { prefix: "", highlight: command };
  return {
    prefix: command.slice(0, lastSlash + 1),
    highlight: command.slice(lastSlash + 1),
  };
}

// Keep text live so registry pages share the artwork without baking in titles.
export function ogImage({
  title = "Fader UI",
  description = "Animated React UI with motion, micro-interactions, and Web Audio.",
  label = "Component",
  command,
  homepage = true,
}: OgOptions = {}): ReactElement {
  const size = titleFontSize(title, homepage);
  const cmd = !homepage && command ? splitCommand(command) : null;

  return (
    <div
      style={{
        width: 1200,
        height: 630,
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: BG,
        color: FG,
        fontFamily: CARD_TEXT_FONT,
      }}
    >
      <StudioBackdrop />

      {/* Left editorial column pinned to exact safe area (64px left, 60px top/bottom) */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 64,
          top: 60,
          width: 544,
          height: 510,
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top bar */}
        {homepage ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <FaderMark size={40} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 16px",
                borderRadius: 999,
                background: CARD,
                border: `1px solid ${BORDER_STRONG}`,
                boxSizing: "border-box",
                boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
                fontSize: 17,
                fontWeight: 500,
                color: MUTED,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: SUCCESS,
                }}
              />
              <div style={{ display: "flex", color: FG }}>Open Source</div>
              <div style={{ display: "flex", color: INK_3 }}>·</div>
              <div style={{ display: "flex" }}>{`${TOTAL_ITEMS} copy-paste items`}</div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <FaderMark size={36} />
            <div
              style={{
                display: "flex",
                fontSize: 22,
                fontFamily: CARD_TITLE_FONT,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                color: FG,
              }}
            >
              Fader UI
            </div>
            <div style={{ display: "flex", fontSize: 22, color: INK_3 }}>/</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                borderRadius: 999,
                background: SURFACE_2,
                border: `1px solid ${BORDER_STRONG}`,
                boxSizing: "border-box",
                fontSize: 17,
                fontWeight: 500,
                color: FG,
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 7,
                  height: 7,
                  borderRadius: 999,
                  background: labelDotColor(label),
                }}
              />
              <div style={{ display: "flex" }}>{label}</div>
            </div>
          </div>
        )}

        {/* Middle headline + pitch / description */}
        <div style={{ display: "flex", flexDirection: "column", gap: homepage ? 22 : 18 }}>
          {homepage ? (
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 16,
                fontSize: size,
                fontFamily: CARD_TITLE_FONT,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 0.96,
              }}
            >
              <div style={{ display: "flex", color: ACCENT }}>Fader</div>
              <div style={{ display: "flex", color: MUTED }}>UI</div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                fontSize: size,
                fontFamily: CARD_TITLE_FONT,
                fontWeight: 700,
                letterSpacing: "-0.035em",
                lineHeight: 1.04,
                color: ACCENT,
              }}
            >
              {title}
            </div>
          )}

          <div
            style={{
              display: "flex",
              fontSize: homepage ? 28 : 23,
              fontWeight: homepage ? 500 : 400,
              lineHeight: homepage ? 1.36 : 1.44,
              color: homepage ? FG_SOFT : MUTED,
              width: homepage ? 492 : 536,
            }}
          >
            {description}
          </div>
        </div>

        {/* Bottom bar: equal-column live registry specs on homepage, install command on item pages */}
        {homepage ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              width: "100%",
              height: 84,
              boxSizing: "border-box",
              borderRadius: 16,
              background: CARD,
              border: `1px solid ${BORDER_STRONG}`,
              boxShadow: CARD_SHADOW,
            }}
          >
            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: 5,
                paddingLeft: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontFamily: CARD_TITLE_FONT,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: ACCENT,
                }}
              >
                {COMPONENT_COUNT}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <div
                  style={{
                    display: "flex",
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: ACCENT,
                  }}
                />
                <div style={{ display: "flex", fontSize: 15, fontWeight: 500, color: MUTED }}>
                  Components
                </div>
              </div>
            </div>

            <div style={{ display: "flex", width: 1, height: 40, background: BORDER_STRONG }} />

            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: 5,
                paddingLeft: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontFamily: CARD_TITLE_FONT,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: ACCENT,
                }}
              >
                {MICRO_COUNT}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <div
                  style={{
                    display: "flex",
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: SKY,
                  }}
                />
                <div style={{ display: "flex", fontSize: 15, fontWeight: 500, color: MUTED }}>
                  Interactions
                </div>
              </div>
            </div>

            <div style={{ display: "flex", width: 1, height: 40, background: BORDER_STRONG }} />

            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: 5,
                paddingLeft: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontFamily: CARD_TITLE_FONT,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: ACCENT,
                }}
              >
                {SOUND_COUNT}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <div
                  style={{
                    display: "flex",
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: SUCCESS,
                  }}
                />
                <div style={{ display: "flex", fontSize: 15, fontWeight: 500, color: MUTED }}>
                  Sounds
                </div>
              </div>
            </div>
          </div>
        ) : cmd ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              width: "100%",
              height: 54,
              boxSizing: "border-box",
              borderRadius: 14,
              background: CARD,
              border: `1px solid ${BORDER_STRONG}`,
              boxShadow: CARD_SHADOW,
              padding: "0 18px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 15,
                fontWeight: 500,
                color: SKY,
                marginRight: 10,
                flexShrink: 0,
              }}
            >
              $
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 13.5,
                fontWeight: 500,
                color: MUTED,
                whiteSpace: "nowrap",
              }}
            >
              {cmd.prefix}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 13.5,
                fontWeight: 500,
                color: FG,
                whiteSpace: "nowrap",
              }}
            >
              {cmd.highlight}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", height: 54 }} />
        )}
      </div>

      {/* Right studio console artwork pinned to exact safe area (64px right, 60px top/bottom) */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 668,
          top: 60,
          width: 468,
          height: 510,
        }}
      >
        <StudioRack />
      </div>
    </div>
  );
}
