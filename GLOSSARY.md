# Fader UI

Animated, agent-operable components for React and Next.js, plus micro-interactions and tactile UI sounds. This glossary fixes the words used when designing and building them.

## Language

**Motion language**:
The shared visual and motion grammar of Fader UI components: consistent tokens, timings, springs, and enter and exit moves across the library.
_Avoid_: Animation style, motion system, redesign

**Inner detail**:
A small move inside a component that is not its arrival or departure, such as a highlight gliding between menu items or a tick drawing itself. Inner details belong to the component and follow the motion language's timing.
_Avoid_: Micro-animation, polish

**Signature move**:
The one distinctive way a particular component arrives, leaves, or changes, such as a dialog unfolding or a popover growing out of its trigger.
_Avoid_: Special effect, custom animation

**Speed fader**:
The playback multiplier available in preview toolbars and Playground that slows down or speeds up live component motion on the page.
_Avoid_: Time scale, playback slider, slow-mo toggle

**Reference kit**:
The approved small set of flagship components, micro-interactions, and sounds that establishes Fader UI's visual, motion, and audio conventions before the full catalog is built.
_Avoid_: Sample kit, starter pack, prototype kit

**Micro-interaction**:
A small, self-contained interactive moment (such as a copy button, bookmark toggle, or mute switch) that pairs motion and optional sound around a single user action.
_Avoid_: Widget, mini component, gadget

**Sound preset**:
A synthesized tactile audio cue produced by Fader UI's Web Audio engine and optionally paired with a component or micro-interaction.
_Avoid_: Audio clip, sound effect, SFX file

**Agent entry**:
What one item gives `createAgent().snapshot()`: its component name, the state an agent can read, and the actions an agent can run. A read-only item has an entry with no actions.
_Avoid_: Agent support, AI-ready, agent hook

**Agent-side piece**:
A component that shows a person what an agent is doing in the live page, or lets the person steer it: where it is acting, what it changed, what it is waiting for, what it may touch.
_Avoid_: Agent widget, copilot UI, AI chat component
