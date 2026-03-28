# Skyport Salvagers — Vertical Slice

A polished browser vertical slice for **Skyport Salvagers**, an atmospheric idle/incremental game about harvesting storm energy above a drowning world.

This package is meant to feel like a practical handoff artifact, not just a throwaway prototype. It includes:

- a playable single-page browser build
- product framing and player promise
- onboarding beats for first-time users
- progression framing for a 10–15 minute test session
- monetization placeholders that match the tone of the game
- a compact QA checklist for vertical-slice validation

## Product framing

**Fantasy:**
Run a scrappy skyport crew that pulls value out of violent weather. Start by manually salvaging charge from the clouds, then scale into layered automation with kites, drones, barges, and lightning spires.

**Core promise:**
A premium-feeling idle game where the first minutes are active and tactile, weather matters, automation arrives quickly, and prestige feels like a smart strategic reset rather than a punishment.

**Why this slice exists:**
To prove the first-session arc, the atmosphere, and the legibility of the systems before expanding into a larger production roadmap.

## What the slice currently proves

1. **Manual play has texture early** via click combos and weather multipliers.
2. **Automation ramps in layers** across four generator classes.
3. **Weather creates visible pacing swings** instead of being hidden math.
4. **Season Reboot / Guild Influence** introduces a readable prestige loop.
5. **Offline progress + local save** support the idle-game check-in fantasy.

## Included files

- `index.html` — main UI shell and product-facing panels
- `styles.css` — presentation layer for the vertical slice
- `script.js` — game systems, rendering, persistence, progression logic
- `content.js` — lightweight content/config for onboarding, milestones, monetization placeholders, and QA notes

## How to run

Open `index.html` in a modern browser.

If you want a local server:

```bash
cd skyport-salvagers-vertical-slice
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## First-time user onboarding beats

These are represented in the UI and should remain short enough for a mobile FTUE later:

1. **Run Manual Salvage** — teach the tap loop immediately.
2. **Buy the first Charge Kite** — transition from active to passive gain fast.
3. **Notice the weather** — forecast and multiplier systems should become meaningful early.
4. **Reboot the season** — convert a strong run into permanent influence and make the next run feel faster.

## Progression framing for the slice

Target emotional arc for a 10–15 minute test:

- **Minute 0–2:** tap, feel the weather, buy the first generator
- **Minute 2–6:** unlock upgrades, improve manual tempo, start noticing passive growth
- **Minute 6–10:** weather and generator scaling create a sense of build identity
- **Minute 10–15:** progress flattens enough to make the first reboot feel attractive

Recommended proof points:

- first generator purchase in under 2 minutes
- second automation layer reachable within a single guided session
- weather should be visibly valuable before prestige
- first prestige should be reachable in the same session for testing purposes

## Monetization placeholders

These are deliberately placeholders, not aggressive live products.

### Founder’s Cache
Low-friction launch support bundle.

- target feel: friendly first purchase
- likely contents: modest premium currency, cosmetic pennant, small convenience value
- intended price band: around **$3.99**

### Captain’s Charter
Permanent convenience / ad-removal style offer.

- target feel: premium QoL upgrade
- likely contents: instant claim behavior, supporter badge, tiny non-distorting perk
- intended price band: around **$5.99**

### Stormglass Skins
Cosmetic-only set.

- target feel: expression, not power
- likely contents: sky palettes, ship trim, UI treatment
- intended price band: around **$2.99**

**Monetization rule for the product:** no forced ads, no paywall on the core loop, no tone-breaking store clutter.

## QA checklist

Use this for a practical vertical-slice pass:

- [ ] Fresh player understands tapping, buying, weather, and reboot loop without live explanation
- [ ] Save/load works after browser close and reopen
- [ ] Offline gains are granted and feel believable
- [ ] Weather state name and multiplier always match
- [ ] First prestige is reachable in a focused test run
- [ ] No blocker bug appears during a 15-minute session
- [ ] All key UI panels remain readable at laptop and mobile-browser widths
- [ ] Monetization placeholders read as tasteful and optional, not invasive

## Suggested next polish passes

If this slice is taken forward, the highest-value follow-ups are:

1. add lightweight VFX / floating numbers / haptics-equivalent feedback
2. tighten mobile portrait layout for true phone-first play
3. add debug controls for instant economy testing
4. expose balancing values into a more formal data file
5. add screenshot-ready weather transitions and prestige spectacle

## Positioning summary

**Skyport Salvagers** should feel like a clean, stylish, premium-leaning idle game with optional monetization and strong atmosphere — not a noisy clicker with a storm skin.
