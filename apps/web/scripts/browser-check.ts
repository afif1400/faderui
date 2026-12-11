// Browser check: drives a popup in Chromium, WebKit and Firefox and checks its motion.
// Run: bun run check:browser [--only <case>] [--strict]
// One-time: bunx playwright install chromium webkit firefox
// --only runs one case, --engine one engine. --strict fails when a case is skipped.
// --report <engine> prints that engine's results without failing the run.
// A case with `escape: "none"` (a disclosure, which Escape does not close) skips the Escape step.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer as netServer } from "node:net";
import { cubicBezier } from "motion";
import { chromium, firefox, type LaunchOptions, type Page, webkit } from "playwright";
import { createServer } from "vite";
import { EASE_OUT, POPUP_FADE_MS } from "../lib/ease";
import { type BrowserCase, cases } from "./browser-check.cases";

const ENGINES = { chromium, webkit, firefox };
// The components play sounds, and a headless browser plays them through the speakers.
// WebKit has no such switch.
const MUTED: Record<string, LaunchOptions> = {
  chromium: { args: ["--mute-audio"] },
  firefox: { firefoxUserPrefs: { "media.volume_scale": "0.0" } },
};
const GAP_MS = 60; // between the two actions of an interrupted run
const INSTANT_MS = 50; // "at once" for Escape
const SETTLE_MS = 1000; // long enough for the entrance, items included
const FRAME_MS = 1000 / 60;

type Frame = {
  t: number;
  present: boolean;
  shown?: boolean;
  o?: number;
  w?: number;
  h?: number;
  look?: string; // transform | translate | scale | filter | clip-path of the popup and each [data-popup-part] in it: everything that must not change under reduced motion
  left?: number; // longest running browser animation left, ms
};
type Sample = { acts: { type: string; t: number }[]; frames: Frame[] };

// In-page sampler: one record per animation frame, and the time of every pointerdown and keydown.
const SAMPLER = `window.__sample = (sel, ms) => new Promise((resolve) => {
  const t0 = performance.now();
  const acts = [];
  const mark = (e) => acts.push({ type: e.type, t: performance.now() - t0 });
  // An act with no press or key of its own, like the pointer coming to rest on a trigger.
  window.__act = (type) => acts.push({ type, t: performance.now() - t0 });
  document.addEventListener("keydown", mark, true);
  document.addEventListener("pointerdown", mark, true);
  const frames = [];
  const tick = () => {
    const t = performance.now() - t0;
    const el = document.querySelector(sel);
    if (!el) frames.push({ t, present: false });
    else {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      let left = 0;
      for (const a of el.getAnimations({ subtree: true })) {
        const ct = a.effect && a.effect.getComputedTiming();
        if (ct && Number.isFinite(ct.endTime) && a.playState === "running")
          left = Math.max(left, ct.endTime - (Number(ct.localTime) || 0));
      }
      frames.push({ t, present: true, shown: el.checkVisibility(), o: +cs.opacity, w: r.width, h: r.height,
        look: [el, ...el.querySelectorAll("[data-popup-part]")].map((part) => {
          const ps = getComputedStyle(part);
          return [ps.transform, ps.translate, ps.scale, ps.filter, ps.clipPath].join("|");
        }).join(" / "), left });
    }
    if (t < ms) requestAnimationFrame(tick);
    else {
      document.removeEventListener("keydown", mark, true);
      document.removeEventListener("pointerdown", mark, true);
      window.__act = undefined;
      resolve({ acts, frames });
    }
  };
  requestAnimationFrame(tick);
});`;

const vis = (f: Frame) => f.present && f.shown === true;
const r1 = (n: number) => Math.round(n);
const fade = cubicBezier(...EASE_OUT);
// Frame samples around t0, printed when a case fails: "ms:opacity/ms of animation left", "h" hidden, "-" absent.
const trace = (fs: Frame[], t0: number) =>
  fs
    .filter((f) => f.t > t0 - 20 && f.t < t0 + 700)
    .map((f) => `${r1(f.t - t0)}:${f.present ? `${f.o?.toFixed(2)}${vis(f) ? "" : "h"}/${r1(f.left ?? 0)}` : "-"}`)
    .join(" ");

// ms from t0 until the popup is gone (null: still there at the end), and whether it was animating after t0.
function leave(frames: Frame[], t0: number) {
  const after = frames.filter((f) => f.t > t0);
  const gone = after.find((f) => !vis(f));
  const until = gone ? after.filter((f) => f.t < gone.t) : after;
  // Frame intervals from the frame before t0 to the one the popup was gone in, longest first.
  const drawn = frames.filter((f) => !gone || f.t <= gone.t);
  const from = Math.max(0, drawn.findLastIndex((f) => f.t <= t0));
  const gaps = drawn.slice(from + 1).map((f, i) => f.t - drawn[from + i].t).sort((x, y) => y - x);
  return {
    gaps,
    goneMs: gone ? r1(gone.t - t0) : null,
    visibleFrames: until.filter(vis).length,
    animating: until.some((f) => vis(f) && ((f.left ?? 0) > 0 || (f.o ?? 1) < 1)),
  };
}

async function sample(page: Page, sel: string, ms: number, act: () => Promise<void>): Promise<Sample> {
  const pending = page.evaluate(([s, m]) => (window as any).__sample(s, m), [sel, ms] as const);
  await page.waitForTimeout(50);
  await act();
  return (await pending) as Sample;
}

type Check = { ok: boolean; line: string };

async function runCase(page: Page, base: string, c: BrowserCase, reduced: boolean): Promise<Record<string, any>> {
  const trigger = page.locator(c.scope ?? "body").locator(c.trigger).first();
  const load = async () => {
    await page.goto(base + c.path, { waitUntil: "domcontentloaded" });
    // Again while the trigger does not outlive the wait. A page whose hydration fails is rendered
    // anew, which replaces the trigger 120 to 160 ms after React first attached to it (measured on
    // /compare/disclosure under reduced motion, every load, three engines). Scrolling to the old
    // element throws, and a press on it is lost.
    for (let tries = 0; tries < 5; tries++) {
      await trigger.waitFor();
      // React has attached to the trigger: a click before this does nothing.
      await page.waitForFunction(
        ([scope, trig]) => {
          const el = document.querySelector(scope)?.querySelector(trig);
          return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps$"));
        },
        [c.scope ?? "body", c.trigger],
      );
      await page.addScriptTag({ content: SAMPLER });
      const el = await trigger.elementHandle();
      await el?.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(300); // hydration
      if (await el?.evaluate((node) => node.isConnected).catch(() => false)) break;
    }
  };
  // Opens the popup the way the case says: a click, a right click, typing " /" at the end of the field,
  // or resting the pointer on the trigger until the popup shows. A hover marks when the pointer arrived
  // ("hover") and when the popup showed ("shown"), so the open delay counts in the open time and not
  // in the gap before a close.
  const clickTrigger = async () => {
    if (c.openWith === "hover") {
      if (c.hoverFrom) {
        const n = (await page.locator(c.scope ?? "body").locator(c.hoverFrom).first().boundingBox())!;
        await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2);
        await page.locator(c.popup).first().waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
      }
      const b = (await trigger.boundingBox())!;
      await page.evaluate(() => (window as any).__act?.("hover"));
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.locator(c.popup).first().waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
      return page.evaluate(() => (window as any).__act?.("shown"));
    }
    if (c.openWith === "type") {
      await trigger.evaluate((el: HTMLTextAreaElement) => {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
      return page.keyboard.type(" /");
    }
    const b = (await trigger.boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, {
      button: c.openWith === "contextmenu" ? "right" : "left",
    });
  };
  // Bottom-right corner of the viewport, or the case's outside element 4 px in from its top-left corner:
  // empty page background, clear of the popup.
  const clickOutside = async () => {
    if (c.outside) {
      const b = (await page.locator(c.outside).first().boundingBox())!;
      return page.mouse.click(b.x + 4, b.y + 4);
    }
    const v = page.viewportSize()!;
    await page.mouse.click(v.width - 4, v.height - 4);
  };
  const popup = c.popup;
  const out: Record<string, any> = {};

  if (reduced) {
    await load();
    const o = await sample(page, popup, 1200, clickTrigger);
    const tO = o.acts[0].t;
    const enter = o.frames.filter((f) => f.t >= tO && vis(f));
    await page.waitForTimeout(SETTLE_MS);
    const x = await sample(page, popup, 1200, clickOutside);
    const tX = x.acts[0].t;
    const exit = x.frames.filter((f) => f.t >= tX && vis(f));
    const looks = (fs: Frame[]) => new Set(fs.map((f) => f.look)).size;
    out.reduced = {
      enterLooks: looks(enter),
      exitLooks: looks(exit),
      exitVisibleFrames: leave(x.frames, tX).visibleFrames,
      enterFrames: enter.length,
    };
    return out;
  }

  // 1 open
  await load();
  const o = await sample(page, popup, 1000, clickTrigger);
  const firstVis = o.frames.find((f) => f.t >= o.acts[0].t && vis(f));
  out.open = { appearMs: firstVis ? r1(firstVis.t - o.acts[0].t) : null, finalOpacity: +(o.frames.at(-1)!.o ?? 0).toFixed(2) };

  // 2 pointer dismissal, settled
  await page.waitForTimeout(100);
  const s = await sample(page, popup, 1000, clickOutside);
  out.outside = leave(s.frames, s.acts[0].t);
  out.trace = { outside: trace(s.frames, s.acts[0].t) };

  // 3 pointer dismissal 60 ms after opening
  await load();
  const m = await sample(page, popup, 1500, async () => {
    await clickTrigger();
    await page.waitForTimeout(GAP_MS);
    await clickOutside();
  });
  // The outside press is the last pointerdown; the open is the last act before it (a press or a key).
  const mX = m.acts.filter((a) => a.type === "pointerdown").at(-1)!;
  const mO = m.acts.filter((a) => a.t < mX.t).at(-1)!;
  out.mid = { gapMs: r1(mX.t - mO.t), ...leave(m.frames, mX.t) };
  out.trace.mid = trace(m.frames, mX.t);

  // 4 Escape, settled
  if (c.escape !== "none") {
    await load();
    await sample(page, popup, 1000, clickTrigger);
    const e = await sample(page, popup, 1000, () => page.keyboard.press("Escape"));
    out.escape = leave(e.frames, e.acts.find((a) => a.type === "keydown")!.t);
  }

  // 4b closed by the app 60 ms after opening, opened by pointer and by key
  if (c.appClose) {
    const auto = page.locator(c.appClose).locator(c.trigger).first();
    for (const how of ["pointer", "key"] as const) {
      await load();
      const a = await sample(page, popup, 1500, async () => {
        if (how === "key") {
          await auto.focus();
          return page.keyboard.press(c.openKey ?? "ArrowDown");
        }
        const b = (await auto.boundingBox())!;
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      });
      const seen = a.frames.find((f) => f.t >= a.acts[0].t && vis(f));
      out[`app_${how}`] = seen ? leave(a.frames, Math.max(seen.t, a.acts[0].t + GAP_MS)) : null;
      out.trace[`app_${how}`] = trace(a.frames, a.acts[0].t + GAP_MS);
    }
  }

  // 5 reopen 60 ms after a pointer dismissal
  await load();
  await sample(page, popup, SETTLE_MS, clickTrigger);
  const r = await sample(page, popup, 1500, async () => {
    await clickOutside();
    await page.waitForTimeout(GAP_MS);
    await clickTrigger();
  });
  // The outside press is the first pointerdown; the reopen is the last act after it (a press, a key or
  // the pointer arriving; not the moment a hover's popup showed).
  const rX = r.acts.find((a) => a.type === "pointerdown")!;
  const rO = r.acts.filter((a) => a.t > rX.t && a.type !== "shown").at(-1)!;
  const fr = r.frames.filter((f) => f.t >= rX.t);
  let dO = 0;
  let tooFast = false;
  let dSize = 0;
  const wMax = Math.max(1, ...fr.filter(vis).map((f) => f.w ?? 0));
  const hMax = Math.max(1, ...fr.filter(vis).map((f) => f.h ?? 0));
  for (let i = 1; i < fr.length; i++) {
    const [a, b] = [fr[i - 1], fr[i]];
    if (!vis(a) || !vis(b)) continue;
    // Only steps that land after the reopen count: the close's own first frame is a large,
    // intended step (a 140 ms ease-out moves 0.46 in one 60 Hz frame).
    dSize = Math.max(dSize, Math.abs(b.w! - a.w!) / wMax, Math.abs(b.h! - a.h!) / hMax);
    if (b.t < rO.t) continue;
    const step = Math.abs(b.o! - a.o!);
    dO = Math.max(dO, step);
    // A slow machine drops frames, so a step is judged against the time it took: no more than
    // the popup fade covers in that time, plus 0.15. One 60 Hz frame allows 0.42. Two samples
    // can land closer than a frame apart, so a frame is the least time counted.
    const dt = Math.max(b.t - a.t, 1000 / 60);
    if (step > fade(Math.min(1, dt / POPUP_FADE_MS)) + 0.15) tooFast = true;
  }
  // A popup still visible when it is reopened must carry on from where it is: it must not fall
  // below that opacity (a drop to 0 or a replay of the entrance) or jump by a large step.
  const last = fr.filter((f) => f.t < rO.t).at(-1);
  const before = last && vis(last) ? last : undefined;
  const afterVis = fr.filter((f) => f.t >= rO.t && vis(f));
  const minAfter = Math.min(1, ...afterVis.map((f) => f.o!));
  out.trace.reopen = trace(r.frames, rO.t);
  out.reopen = {
    gapMs: r1(rO.t - rX.t),
    wasVisibleAtReopen: !!before,
    opacityAtReopen: before ? +before.o!.toFixed(2) : null,
    minOpacityAfter: +minAfter.toFixed(2),
    worstOpacityStep: +dO.toFixed(2),
    worstSizeStepPct: +(dSize * 100).toFixed(1),
    // Under 0.1 at the reopen there is nothing left to drop from.
    drops: !!before && minAfter < before.o! - 0.1,
    jumps: !!before && tooFast,
  };
  return out;
}

function judge(c: BrowserCase, res: Record<string, any>, res2: Record<string, any>): Check[] {
  const max = c.exitMs + c.marginMs;
  const { open, outside, mid, escape: esc, reopen } = res;
  const { reduced } = res2;
  // The margin stands for whole frames: one before the exit starts, the rest between its last
  // transition and the removal. A machine that cannot hold 60 Hz (a CI runner drawing a
  // full-page backdrop in software) spends its own, longer frames there, so the margin grows
  // to that many of the longest frames it drew during the exit. At 60 Hz nothing changes.
  const limit = (l: any) => {
    const frames = (l.gaps as number[]).slice(0, Math.round(c.marginMs / FRAME_MS));
    const slow = frames.reduce((sum, gap) => sum + gap, 0);
    return slow > c.marginMs + FRAME_MS ? r1(c.exitMs + slow) : max;
  };
  const okLeave = (l: any) => l.goneMs != null && l.goneMs <= limit(l);
  const upTo = (l: any) => (limit(l) > max ? `<=${max}, <=${limit(l)} at this frame rate` : `<=${max}`);
  return [
    { ok: open.appearMs != null, line: `open ${open.appearMs ?? "never"}ms` },
    {
      ok: okLeave(outside) && outside.animating && outside.visibleFrames > 0,
      line: `outside ${outside.goneMs ?? "stuck"}ms${outside.animating ? "" : " NOT-ANIMATING"} (${upTo(outside)})`,
    },
    { ok: okLeave(mid), line: `mid@${mid.gapMs} ${mid.goneMs ?? "stuck"}ms (${upTo(mid)})` },
    c.escape === "none"
      ? { ok: true, line: "esc skipped (none)" }
      : {
          ok: esc.goneMs != null && (c.escape === "instant" ? esc.goneMs <= INSTANT_MS : esc.goneMs <= max),
          line: `esc ${esc.goneMs ?? "stuck"}ms (${c.escape})`,
        },
    {
      ok: c.reopen === "report" || (!reopen.drops && !reopen.jumps),
      line: `reopen@${reopen.gapMs} dOpacity=${reopen.worstOpacityStep} dSize=${reopen.worstSizeStepPct}% min=${reopen.minOpacityAfter}${reopen.drops ? " DROPS" : ""}${reopen.jumps ? " JUMPS" : ""}${reopen.wasVisibleAtReopen ? "" : " (gone before reopen)"}${c.reopen === "report" ? " [report only]" : ""}`,
    },
    ...(c.appClose
      ? (["pointer", "key"] as const).map((how) => {
          const l = res[`app_${how}`];
          return {
            // Loose on purpose: without the menu's fixes this is ~540 ms by pointer and 0 frames by key.
            ok: !!l && l.goneMs != null && l.goneMs <= max + 60 && l.animating && l.visibleFrames >= 3,
            line: `app-${how} ${l ? `${l.goneMs ?? "stuck"}ms frames=${l.visibleFrames}` : "never opened"} (<=${max + 60})`,
          };
        })
      : []),
    {
      ok: reduced.enterFrames > 0 && reduced.enterLooks === 1 && reduced.exitLooks <= 1 && reduced.exitVisibleFrames > 0,
      line: `reduced looks enter/exit=${reduced.enterLooks}/${reduced.exitLooks} exitFrames=${reduced.exitVisibleFrames}`,
    },
  ];
}

const freePort = () =>
  new Promise<number>((res) => {
    const s = netServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => res(port));
    });
  });

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
  const engineOnly = args.includes("--engine") ? args[args.indexOf("--engine") + 1] : null;
  const strict = args.includes("--strict");
  const reportOnly = args.includes("--report") && args[args.indexOf("--report") + 1] === engineOnly;
  // One process per engine, each with its own dev server: a single process that drives all three
  // engines one after the other became flaky from the third browser on.
  if (!engineOnly) {
    let code = 0;
    for (const e of Object.keys(ENGINES)) {
      const r = spawnSync(process.execPath, [process.argv[1], ...args, "--engine", e], { stdio: "inherit" });
      code ||= r.status ?? 1;
    }
    process.exit(code);
  }
  const list = cases.filter((c) => !only || c.name === only);
  if (!list.length) throw new Error(`no case named ${only}`);

  const port = await freePort();
  const server = await createServer({
    root: new URL("..", import.meta.url).pathname,
    server: { port, strictPort: true, host: "127.0.0.1", forwardConsole: false }, // the site logs its own dev warnings; keep them out of the results,
    logLevel: "error",
  });
  const stop = () => server.close().finally(() => process.exit(130));
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  const results: any[] = [];
  let failed = false;
  try {
    await server.listen();
    const base = `http://127.0.0.1:${port}`;
    // Ready when a page answers. Dev mode serves source for non-navigations, so say we are one.
    for (let i = 0; ; i++) {
      try {
        if ((await fetch(`${base}/dev/harness`, { headers: { "Sec-Fetch-Dest": "document", Accept: "text/html" } })).ok) break;
      } catch {}
      if (i > 60) throw new Error("dev server did not answer in 60 s");
      await new Promise((r) => setTimeout(r, 1000));
    }

    for (const [engine, type] of Object.entries(ENGINES).filter(([e]) => e === engineOnly)) {
      const browser = await type.launch(MUTED[engine]);
      try {
        for (const c of list) {
          const probe = await (await browser.newContext()).newPage();
          const status = (await probe.goto(base + c.path, { waitUntil: "commit" }))?.status() ?? 0;
          await probe.context().close();
          if (status === 404) {
            console.log(`${engine.padEnd(8)} ${c.name.padEnd(14)} SKIPPED: ${c.path} returns 404, nothing was checked`);
            results.push({ engine, case: c.name, skipped: true });
            if (strict) failed = true;
            continue;
          }
          // A click now and then does not open the menu (seen 1 run in 5, Firefox, docs page).
          // One retry, printed, so a real failure still fails twice in a row.
          for (let attempt = 1, ok = false; attempt <= 2 && !ok; attempt++) {
            const last = attempt === 2;
            const tag = last ? " (retry)" : "";
            const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
            try {
              const res = await runCase(await ctx.newPage(), base, c, false);
              const res2 = await runCase(await rctx.newPage(), base, c, true);
              const checks = judge(c, res, res2);
              ok = checks.every((k) => k.ok);
              const { trace: traces, ...measured } = res;
              console.log(`${engine.padEnd(8)} ${c.name.padEnd(14)} ${ok ? "PASS" : "FAIL"}${tag}  ${checks.map((k) => (k.ok ? "" : "!") + k.line).join(" | ")}`);
              if (!ok) for (const [step, line] of Object.entries(traces)) console.log(`    ${step}: ${line}`);
              if (ok || last) results.push({ engine, case: c.name, ok, attempt, measured: { ...measured, ...res2 }, checks });
            } catch (err) {
              console.log(`${engine.padEnd(8)} ${c.name.padEnd(14)} ERROR${tag} ${(err as Error).message.split("\n")[0]}`);
              if (last) results.push({ engine, case: c.name, ok: false, attempt, error: String(err) });
            } finally {
              await ctx.close();
              await rctx.close();
            }
            if (!ok && last) failed = true;
          }
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server.close();
    mkdirSync(".browser-check", { recursive: true });
    writeFileSync(`.browser-check/${engineOnly}.json`, JSON.stringify(results, null, 2));
  }
  console.log(`${engineOnly}: ${failed ? (reportOnly ? "FAILED (report only, not counted)" : "FAILED") : "passed"}`);
  process.exit(failed && !reportOnly ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
