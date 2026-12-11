import { SiteFooter } from "@/components/app/chrome/site-footer";
import { AgentsAndTests } from "./agents-and-tests";
import { FaqList } from "./faq-list";
import { Hero } from "./hero";
import { LiveWall } from "./live-wall";
import { MotionCurves } from "./motion-curves";
import { TakeHome } from "./take-home";

/**
 * The home page, top to bottom: the hero, the wall of live components with
 * its fader, agents and tests, the motion language, taking one home, and the
 * FAQ. The wall's tiles mount as they come near the screen.
 */
export function LandingShowcase() {
  return (
    <div className="relative">
      <Hero />
      <LiveWall className="mt-12 sm:mt-14" />
      <AgentsAndTests />
      <MotionCurves />
      <TakeHome />
      <FaqList />
      <div className="mt-24 sm:mt-32">
        <SiteFooter />
      </div>
    </div>
  );
}
