import "./landing-home.css";
import { SiteFooter } from "@/components/app/chrome/site-footer";
import { AcousticConsole } from "./acoustic-console";
import { AgentsAndTests } from "./agents-and-tests";
import { BuiltToOwn } from "./built-to-own";
import { ClosingBand } from "./closing-band";
import { ComponentAtlas } from "./component-atlas";
import { FaqList } from "./faq-list";
import { Hero } from "./hero";

/**
 * The home page: studio-lit hero and live Fader UI console, synthesized Web
 * Audio and tactile micro-interactions deck, live UI SDK agent bridge and
 * verification ledger, interactive component atlas, source ownership and
 * motion bench, engineering FAQ, and atmospheric closing vessel.
 */
export function LandingShowcase() {
  return (
    <div className="fader-home relative">
      <Hero />
      <AcousticConsole />
      <AgentsAndTests />
      <ComponentAtlas />
      <BuiltToOwn />
      <FaqList />
      <ClosingBand />
      <SiteFooter />
    </div>
  );
}
