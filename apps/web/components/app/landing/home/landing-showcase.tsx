import { SiteFooter } from "@/components/app/chrome/site-footer";
import { AgentsAndTests } from "./agents-and-tests";
import { BuiltToOwn } from "./built-to-own";
import { ClosingBand } from "./closing-band";
import { FaqList } from "./faq-list";
import { Hero } from "./hero";
import { LibraryFamilies } from "./library-families";
import { LiveWall } from "./live-wall";

/**
 * The home page: crisp Geist monochrome hero + live showcase, 97-item library
 * directory, live UI SDK agent operability + spec ledger, copy-paste ownership
 * & restrained motion strip, engineering FAQ, and quiet closing band.
 */
export function LandingShowcase() {
  return (
    <div className="relative">
      <Hero />
      <LiveWall />
      <LibraryFamilies />
      <AgentsAndTests />
      <BuiltToOwn />
      <FaqList />
      <ClosingBand />
      <SiteFooter />
    </div>
  );
}
