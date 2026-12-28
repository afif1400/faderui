import "./landing-home.css";
import { Hero } from "./hero";
import { HomeSections } from "./home-sections";

/** The home page: a first screen that works, then the library in four short sections. */
export function LandingShowcase() {
  return (
    <div className="fader-home relative">
      <Hero />
      <HomeSections />
    </div>
  );
}
