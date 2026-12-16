/* The Mountain Field — terrain data.
   Works are numbered as installed (left to right). Numbers are used instead of titles
   until Iris provides titles. Behaviour families are 2026 digital-system parameters
   derived from formal properties visible in each painting; they are not titles and not
   claims about the original intent of the paintings.

   Units
   - radius:    contact radius as a fraction of the current view width (finger-sized at any distance)
   - depth/rim: how far contact presses paint in, and how much is pushed up around it
   - drag:      how much colour is shifted along the gesture (a few texture pixels at most)
   - hold:      seconds a trace holds before it starts to relax
   - recovery:  relaxation rate after the hold (per second)
   - diffuse:   how much a disturbance spreads into its neighbours (stiff paint = low)
   - relief:    strength of the image-derived relief under the moving light
   - field:     strength of the visitor's own relief under the moving light
   - reveal:    how much contact lifts the light in dark paintings
   - trace:     opacity of the thin topographic line around displaced paint
   - speed:     how much a fast gesture widens and deepens the stroke */
window.MOUNTAIN_FIELD = {
  families: {
    relief:   { radius: 0.040, depth: 0.85, rim: 0.55, drag: 0.10, hold: 3.0, recovery: 0.20, diffuse: 0.05, relief: 0.60, field: 2.2, reveal: 0.0, trace: 0.55, speed: 0.5, direction: 0, density: 0.6 },
    drift:    { radius: 0.050, depth: 0.60, rim: 0.30, drag: 1.00, hold: 3.5, recovery: 0.16, diffuse: 0.16, relief: 0.50, field: 2.0, reveal: 0.0, trace: 0.40, speed: 1.2, direction: 0, density: 0.6 },
    fragment: { radius: 0.045, depth: 0.55, rim: 0.30, drag: 0.60, hold: 3.0, recovery: 0.18, diffuse: 0.10, relief: 0.50, field: 1.8, reveal: 0.0, trace: 0.45, speed: 0.9, direction: 0, density: 0.6 },
    reveal:   { radius: 0.055, depth: 0.60, rim: 0.30, drag: 0.20, hold: 4.5, recovery: 0.13, diffuse: 0.10, relief: 0.85, field: 2.0, reveal: 1.1, trace: 0.38, speed: 0.6, direction: 0, density: 0.6 }
  },
  works: [
    { n: 1, key: "blue-ochre", family: "relief", tune: { rim: 0.7 }, ridge: "blueOchre",
      colour: "maps/blue-ochre-colour", normal: "maps/blue-ochre-normal", aspect: 2138 / 2847,
      fallback: "../../paintings/blue-ochre-1200.jpg",
      alt: "Vertical painting: a saturated blue field between two ochre bands, white foam in the blue, a tall drawn mountain on the right." },
    { n: 2, key: "triptych", family: "fragment", tune: { direction: 0.8 }, size: "8 × 24 in, three panels",
      colour: "maps/triptych-colour", normal: "maps/triptych-normal", aspect: 2677 / 2424,
      gaps: [[0.3022, 0.3541], [0.6560, 0.7008]],
      fallback: "../../paintings/triptych-1200.jpg",
      alt: "Three narrow vertical panels hung side by side, each covered in fast grey, white, ochre and violet strokes." },
    { n: 3, key: "large-landscape", family: "drift", tune: { direction: 0.9 },
      colour: "../landscape-whole", normal: "../landscape-whole-normal",
      macro: { colour: "../landscape-macro", normal: "../landscape-macro-normal", rect: { x: 410 / 2316, y: 1420 / 3092, w: 1816 / 2316, h: 1196 / 3092 } },
      aspect: 1800 / 2403, start: { x: 0.43, y: 0.74 },
      fallback: "../../paintings/large-landscape-1200.jpg",
      alt: "Large vertical painting of layered mountains above a blue lake, with dark trees at the right and a red arc in the sky." },
    { n: 4, key: "white-gold", family: "relief", tune: { density: 0.8 }, size: "18 × 48 in", ridge: "whiteGold",
      colour: "../white-gold-colour", normal: "../white-gold-normal", metal: "../white-gold-metal", aspect: 3600 / 1340,
      start: { x: 0.34, y: 0.17 },
      fallback: "../../paintings/white-gold-1200.jpg",
      alt: "Wide painting: white relief mountains over crumpled gold-coloured metallic material." },
    { n: 5, key: "night", family: "reveal", tune: { density: 0.4 }, size: "18 × 48 in", ridge: "night",
      colour: "maps/night-colour", normal: "maps/night-normal", aspect: 3857 / 1432,
      start: { x: 0.42, y: 0.12 },
      fallback: "../../paintings/night-1200.jpg",
      alt: "Wide dark painting: a black and grey mountain at night above a dark forest and pale water." },
    { n: 6, key: "river-rocks", family: "relief", tune: { depth: 0.7, recovery: 0.2, diffuse: 0.07 }, size: "18 × 24 in",
      colour: "maps/river-rocks-colour", normal: "maps/river-rocks-normal", aspect: 2051 / 2734,
      fallback: "../../paintings/river-rocks-1200.jpg",
      alt: "Vertical painting: rounded blue-grey river stones in the foreground, a snow peak with a thin band of orange light behind." },
    { n: 7, key: "navy-scraped", family: "reveal", tune: { reveal: 0.8, drag: 0.35 },
      colour: "maps/navy-scraped-colour", normal: "maps/navy-scraped-normal", aspect: 2553 / 3398,
      fallback: "../../paintings/navy-scraped-1200.jpg",
      alt: "Vertical painting: deep navy with pale linear figures on the left, a scraped beige band in the centre, a narrow striped band on the right." },
    { n: 8, key: "red-form", family: "drift", tune: { speed: 1.8, drag: 2.2, radius: 0.05, direction: 0.9, field: 2.6, relief: 0.6 },
      colour: "maps/red-form-colour", normal: "maps/red-form-normal", aspect: 2445 / 3254,
      fallback: "../../paintings/red-form-1200.jpg",
      alt: "Vertical painting: a large red, white and black form running diagonally through a blue ground." }
  ]
};
