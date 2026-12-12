import { SiteFooter } from "@/components/app/chrome/site-footer";
import { AgentsAndTests } from "./agents-and-tests";
import { FaqList } from "./faq-list";
import { Hero } from "./hero";
import { LiveWall } from "./live-wall";
import { MotionCurves } from "./motion-curves";
import { TakeHome } from "./take-home";

/**
 * The home page: monumental typography, the tactile Speed fader + flush live
 * component exhibition, live UI SDK agent operability + spec ledger, the
 * motion language oscilloscope, copy-paste ownership steps, and flush FAQ.
 */
export function LandingShowcase() {
  return (
    <div className="relative">
      <Hero />
      <LiveWall />
      <AgentsAndTests />
      <MotionCurves />
      <TakeHome />
      <FaqList />
      <div className="mt-20 sm:mt-28">
        <SiteFooter />
      </div>
    </div>
  );
}
