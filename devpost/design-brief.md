---
status: approved
---

# Design brief: SnapFit

<!-- Filled from the plan-lens template. Sara chose the SnapFit idea (hands-busy AR assembly coach for flat-pack furniture) on Dec 24, 2026. Details she did not choose herself are marked (default). -->

## The one spatial moment
I'm standing at a workbench assembling a flat-pack wooden side table with both hands busy. The next part I need glows on the bench, a small step card opens right beside it only when I need it, and a ghost outline on the table shows exactly where that part snaps in.

## Why it belongs on glasses
- Uses: draws in the world (parts, ghosts and step cards sit on the real-size bench, next to the part they're about) + leaves your body free (hands stay on the parts, eyes stay on the work, no phone or paper manual to hold).
- Why it's better than the phone or laptop version: a paper or phone manual has to be picked up, read, and matched to parts by hand, which stops the work. SnapFit puts the instruction on the part itself and shows the destination in place, so the builder never looks away from the bench.

## Product or overlay
- Type: overlay: it guides work on a real piece of furniture on a real bench.
- What the real version would sense: the real bench surface and the real parts laid out on it (surface detection and part recognition).
- Stand-in for the preview: a virtual workbench at real size (120 x 60 cm top, 90 cm high) with the loose parts laid out on it. No recognition is simulated beyond that; the parts are the virtual stand-ins for the real ones. A small "Preview stand-in: virtual bench and parts" label is not shown during the demo; it is stated in the video narration instead.

## Where things live
- Where the user is looking during the main task: down at the bench top, about 0.8 to 1.0 m away, below eye level.
- Workbench: centered about 90 cm in front of the start position, top at 90 cm height (default).
- Side table parts (default sizes): tabletop 45 x 45 x 2 cm; 4 legs 4 x 4 x 40 cm; lower shelf 40 x 40 x 2 cm.
- Loose parts layout at start: tabletop flat on the left of the bench; legs in a row on the right; lower shelf at the back-right of the bench.
- Active part glow: soft warm outline (light color, never black) around the part needed next.
- Ghost destination: a translucent light-blue copy of the part where it belongs on the assembly; it turns solid when the part snaps in.
- Step card: 18 x 10 cm panel (default), floating 12 cm above and slightly behind the active part, facing the user. Shows only the step number and 2 to 3 words (e.g. "2 · Attach legs") plus one big progress row of 4 dots.
- Direction arrow: small arrow at the edge of the view, pointing toward the next part when it is outside the view.
- Built state: "Built!" label (about 20 cm wide) 25 cm above the finished table, with a Reset button beside it.
- Start button: one big button (about 16 x 8 cm) floating just above the middle of the bench before the build starts.

## Hands and input
- Start: pinch the Start button.
- Place a part: grab the glowing part and drag it onto its ghost; it snaps into place when released within 8 cm of the ghost (default). Mouse drag in Interactive Preview drives grab and drag.
- Flip upright (step 4): pinch one big "Flip" button on the step card, which plays the flip animation. (Grabbing and rotating the whole assembly is not used, to keep the demo reliable.)
- Reset: pinch the Reset button in the Built state.
- Targets are big and highlight when aimed at. No small buttons, no menus.
- Voice: none.

## When things show
- Start button: shows at launch, hides after Start is pinched.
- Active part glow and ghost: show when a step begins, hide when the part snaps in.
- Step card: opens beside the active part when a step begins, closes when the step is done. Only one card is visible at a time.
- Direction arrow and chime: play once when the next part is outside the user's view for more than 1.5 s (default), e.g. a part placed behind the user or off to the side; hide as soon as the part comes into view. The spatial chime comes from the direction of the part.
- Built state: shows after the flip in step 4, stays until Reset.

## The 4-step flow
1. **Lay the tabletop.** The tabletop glows on the left of the bench; a ghost shows it upside down in the center. Drag it onto the ghost; it snaps flat, upside down.
2. **Attach the legs.** The legs glow one at a time; a ghost socket appears at the next corner of the upside-down tabletop. Drag each leg into its socket (4 legs). The progress dots fill as legs go in.
3. **Fit the lower shelf.** The lower shelf glows; a ghost shows it between the four legs, halfway up. Drag it onto the ghost; it snaps in.
4. **Stand it up.** The step card beside the table shows "4 · Flip" with the big Flip button. Pinch Flip; the table turns upright onto its legs, a short success sound plays, and the Built! state with Reset appears.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. At launch the bench shows all loose parts and the Start button; pinching Start makes the tabletop glow, shows its ghost in the center, and opens the step card "1 · Tabletop" beside it.
2. Dragging the glowing tabletop onto its ghost snaps it in place and moves to step 2: the first leg glows and the card reads "2 · Attach legs".
3. Dragging all 4 glowing legs into their ghost sockets fills the 4 progress dots and moves to step 3: the lower shelf glows and the card reads "3 · Lower shelf".
4. Dragging the lower shelf onto its ghost snaps it in; the card then shows "4 · Flip" with the Flip button, and pinching Flip turns the table upright and shows "Built!" with the Reset button.
5. If the next part is outside the view, a chime plays and the arrow points toward it; pinching Reset in the Built state returns every part to its start position and shows the Start button again.

## Out of scope
- Recognizing real parts or the real bench (camera vision).
- Screws, tools, two-hand gestures, or rotating parts by hand.
- Voice commands.
- Saving progress between sessions.
- Other furniture models.

## Risks and open questions
- Feel of real hand tracking and comfort over time: feel unproven (no glasses).
- Grab and drag with the mouse in Interactive Preview can be fiddly; if drag proves unreliable, each part also gets a fallback: pinching the glowing part snaps it to its ghost. Snap distance and fallback to be confirmed during the build.
- Placing a part outside the view for the arrow test depends on the preview layout; the build may put one loose part at the back edge or behind the start position so the cue can be demonstrated.
- Most placement values are defaults, not choices Sara made.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.
- Give every tested object a stable name for LEAF, e.g. StartButton, TableTop, Leg1..Leg4, LowerShelf, FlipButton, ResetButton, StepCardText, BuiltLabel, DirectionArrow, Ghost_TableTop, Ghost_Leg1..Ghost_Leg4, Ghost_Shelf.
- Keep text in view minimal: step number plus 2 to 3 words per card, no paragraphs.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
