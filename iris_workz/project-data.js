// Shared portfolio project metadata.
//
// This file stores content metadata only — titles, years, descriptions,
// links, and existing preview media. It intentionally contains no canvas
// coordinates, bubble radii, physics values, animation timing, or CSS
// classes. Those belong to whatever rendering layer eventually consumes
// this data (canvas ecosystem, HTML archive, or mobile/reduced-motion
// fallback), not to the data itself.
//
// tier (optional) — curatorial grouping. "selected" and "other" both
//   appear in the one Archive bubble field (selected first, then other,
//   each by order); "hidden" is not shown. Records without a tier are
//   "selected" (or "hidden" when featured is false).
// archiveOrder (optional) — position in the homepage Archive, separate
//   from order (the project's own sequence). Entries without it follow,
//   selected work first, then other work, each by order.
// archiveSize (optional) — "large" | "tall" | "support" | "wide" |
//   "flagship": the project's piece in the Archive mosaic (style.css gives
//   each a fixed number of the 12 columns: 6, 3 and 4; "wide" is one
//   panoramic image across all 12, exported at 3/1, with the usual caption). "flagship" takes a full row:
//   the image across 8 columns and a short text panel across 4, built
//   from category · year, title, description, method and a View project
//   cue. Any record can use it; keep it to one at a time. Defaults to
//   "support".
// method (optional) — a short method line shown in the flagship panel.
// archiveSpan (optional) — the piece's own share of the 12 desktop columns
//   (from 768px up), for a row the fixed sizes cannot make, e.g. 7 + 5.
//   Give the pair archiveRatio values that share one height.
// destination — { href, external }. null (or no href) shows the piece
//   without a link, for work whose page is not available.
// archiveRatio (optional) — the Archive image's aspect ratio as "w/h".
//   The mosaic expects 3/2 for large, 3/4 for tall and 4/3 for support,
//   and homepage images are exported at those ratios. Defaults to "4/3".
// archiveFocus (optional) — "top" | "bottom" | "left" | "right" when a
//   ratio crop should keep that edge rather than the centre.
// thumbnail (optional) — { src, alt }, the Archive image; preview is used
//   when it is absent. The layout itself lives in home.js / style.css, so
//   adding a project needs only a record, a size and an image.
//   thumbnail.mobileSrc / thumbnail.mobileRatio (optional) — a closer
//   composition shown at 900px and below, at its own ratio, not a crop.
// For "other" entries, thumbnail: { src, alt } and category: "…" are
// optional; preview is used when thumbnail is absent.

window.PORTFOLIO_PROJECTS = Object.freeze([
  {
    order: 1,
    id: "coffee-cup",
    archiveOrder: 4,
    archiveSize: "large",
    archiveSpan: 7,
    archiveRatio: "3/2",
    title: "What’s in Your Coffee Cup?",
    shortTitle: "Coffee Cup",
    year: "2025",
    section: "mdp",
    lenses: ["systems", "interfaces", "materials"],
    keywords: ["data visualization", "memory", "emotion", "habit", "coffee rituals"],
    tools: ["p5.js", "HTML"],
    description: "Coffee moments—volume, flavor, time, and mood—translated into generative visual patterns and printed onto acrylic and coffee-stained canvas.",
    preview: {
      type: "image",
      src: "projects/mdp_coffee/assets/thumb.jpg",
      alt: "Acrylic pieces on wooden bases, each holding a printed coffee visualization over a real coffee splatter"
    },
    thumbnail: {
      src: "projects/mdp_coffee/assets/archive/homepage-hero.jpg",
      alt: "The finished series installed on a corrugated exhibition wall: sixteen acrylic coffee records on wooden ledges beside the project title card"
    },
    destination: {
      href: "projects/mdp_coffee/",
      external: false
    },
    secondaryLinks: [
      {
        label: "Live Demo",
        href: "https://irisxu10.github.io/XXU_Artcenter/Dev4_Coffee/index.html",
        external: true
      }
    ],
    accent: "coffee",
    status: "complete",
    featured: true
  },
  {
    order: 2,
    id: "cono",
    archiveOrder: 8,
    archiveSize: "support",
    archiveRatio: "4/3",
    title: "CONO",
    shortTitle: "CONO",
    year: "2025",
    section: "mdp",
    lenses: ["systems", "interfaces"],
    keywords: ["UI/UX", "coffee community", "journaling", "reflection"],
    tools: [],
    description: "A journaling app that gives coffee lovers and professionals a quiet space to log brews, reflect, and connect with a like-minded community.",
    preview: {
      type: "image",
      src: "projects/mdp_cono/assets/legacy/CONO.png",
      alt: "CONO coffee journaling app case study poster with phone mockup screens"
    },
    thumbnail: {
      src: "projects/mdp_cono/assets/archive/homepage-hero-support.jpg",
      alt: "Two CONO app screens on plum: the home dashboard with its Log Your Brew button, and a saved record whose brew has become a field of soft pink marks"
    },
    destination: {
      href: "projects/mdp_cono/",
      external: false
    },
    secondaryLinks: [],
    accent: "cono",
    status: "complete",
    featured: true
  },
  {
    order: 3,
    id: "artquest-getty",
    archiveOrder: 2,
    archiveSize: "large",
    archiveRatio: "3/2",
    title: "ArtQuest at Getty",
    shortTitle: "ArtQuest",
    year: "2024",
    section: "mdp",
    lenses: ["systems", "interfaces", "materials", "playful-tools"],
    keywords: ["museum wayfinding", "game design", "exploration", "tangible design"],
    tools: [],
    description: "A playful, card-based wayfinding system that turns a Getty Museum visit into spontaneous exploration and discovery.",
    preview: {
      type: "image",
      src: "projects/mdp_artquest/assets/legacy/G1.jpg",
      alt: "ArtQuest at Getty task and artwork cards arranged for gameplay on a table"
    },
    thumbnail: {
      src: "projects/mdp_artquest/assets/archive/homepage-hero.jpg",
      alt: "The redesigned ArtQuest deck laid out: card box, card backs, artwork cards and colour-coded task cards"
    },
    destination: {
      href: "projects/mdp_artquest/",
      external: false
    },
    secondaryLinks: [],
    accent: "getty",
    status: "complete",
    featured: true
  },
  {
    order: 4,
    id: "afterimage",
    // One project: The Sofa and I (2025 long-exposure self-portraits) is the
    // origin chapter of Afterimage, inside projects/mdp_afterimage/#origin. Sofa is
    // not a separate public project; don't give it a record of its own.
    archiveOrder: 5,
    archiveSize: "support",
    archiveSpan: 5,
    // the height of Coffee's 3/2 image across 7 columns, at 5 columns
    archiveRatio: "1.052/1",
    title: "Afterimage",
    shortTitle: "Afterimage",
    year: "2025–2026",
    category: "Long Exposure / Interactive Media",
    section: "mdp",
    lenses: ["materials", "playful-tools"],
    keywords: ["time", "long exposure", "interaction", "exposure", "self-portraiture"],
    tools: ["Fujifilm X-S10", "WebGL2", "JavaScript"],
    description: "A long-exposure self-portrait study that became an interactive field: movement, stillness and repetition accumulate as exposure, and fade into an afterimage.",
    preview: {
      type: "image",
      src: "projects/mdp_afterimage/assets/archive/homepage-hero.jpg",
      alt: "Long-exposure photograph from The Sofa and I: two translucent overlapping figures against a wall, bright light trails looping across the sofa"
    },
    thumbnail: {
      src: "projects/mdp_afterimage/assets/archive/homepage-hero.jpg",
      alt: "Long-exposure photograph from The Sofa and I: two translucent overlapping figures against a wall, bright light trails looping across the sofa"
    },
    destination: {
      href: "projects/mdp_afterimage/",
      external: false
    },
    secondaryLinks: [],
    accent: "exposure",
    status: "complete",
    featured: true
  },
  {
    order: 5,
    id: "letter-from-your-cat",
    archiveOrder: 7,
    archiveSize: "support",
    archiveRatio: "4/3",
    title: "A Letter from Your Cat",
    shortTitle: "Letter from Your Cat",
    year: "2024",
    section: "mdp",
    lenses: ["speculative-worlds", "playful-tools", "nonhuman-perspectives"],
    keywords: ["fictional language", "typography", "cats", "worldbuilding"],
    tools: [],
    description: "A fictional writing system based on cat claw marks, imagined as a language feline elders created to reconnect with humans.",
    preview: {
      type: "image",
      src: "projects/mdp_letter-from-your-cat/assets/legacy/Cat.png",
      alt: "A Letter from Your Cat"
    },
    thumbnail: {
      src: "projects/mdp_letter-from-your-cat/assets/archive/homepage-hero.jpg",
      alt: "“A letter from your cat” written in the cat-claw script, five blue vertical columns of glyphs, beside a traced claw scratch"
    },
    destination: {
      href: "projects/mdp_letter-from-your-cat/",
      external: false
    },
    secondaryLinks: [],
    accent: "catstar",
    status: "summary-only",
    featured: true
  },
  {
    order: 6,
    id: "creative-tech-playground",
    archiveOrder: 10,
    archiveSize: "support",
    archiveSpan: 6,
    // 3/2 here (the 4/3 image, centre-cropped) so the closing pair matches
    // the height of the LA Footprints / ArtQuest pair
    archiveRatio: "3/2",
    title: "Creative Technology Playground",
    shortTitle: "Tech Playground",
    year: "2024–2025",
    section: "mdp",
    lenses: ["systems", "interfaces", "materials", "playful-tools"],
    keywords: ["creative technology", "experimentation", "multi-tool practice"],
    tools: ["HTML/CSS", "p5.js", "Arduino", "Blender", "Unity", "TouchDesigner"],
    description: "A growing archive of creative-technology experiments spanning HTML/CSS, p5.js, Arduino, Blender, Unity, and TouchDesigner.",
    preview: {
      type: "video",
      src: "projects/mdp_creative-tech-playground/assets/legacy/handpose.mp4",
      alt: "Video demo of a hand-pose creative-technology experiment from the playground archive"
    },
    thumbnail: {
      src: "projects/mdp_creative-tech-playground/assets/archive/homepage-hero.jpg",
      alt: "TouchDesigner particle mandala beside purple ring studies and the retro grid of a hand-controlled browser game"
    },
    destination: {
      href: "https://irisxu10.github.io/XXU_Artcenter/CT2/index.html",
      external: true
    },
    secondaryLinks: [],
    accent: "tech",
    status: "external-only",
    featured: true
  },
  {
    order: 7,
    id: "la-footprints",
    archiveOrder: 1,
    archiveSize: "large",
    archiveRatio: "3/2",
    title: "LA Footprints",
    shortTitle: "LA Footprints",
    year: "2026",
    category: "Participatory Design / Creative Coding",
    section: "other-work",
    lenses: ["systems", "interfaces", "playful-tools"],
    keywords: ["participatory design", "generative identity", "Los Angeles", "civic merchandise"],
    tools: ["HTML/CSS", "JavaScript", "SVG", "Python"],
    description: "A participatory badge system that turns meaningful places in Los Angeles County into collectible marks drawn from their real streets.",
    preview: {
      type: "image",
      src: "projects/la-footprints/assets/thumb.jpg",
      alt: "Four circular badges drawn from the real streets around places in Los Angeles County"
    },
    thumbnail: {
      src: "projects/la-footprints/assets/archive/homepage-hero.jpg",
      alt: "LA Footprints title above four circular badges drawn from the real streets around places in Los Angeles County"
    },
    destination: {
      href: "projects/la-footprints/",
      external: false
    },
    secondaryLinks: [],
    tier: "other",
    status: "complete",
    featured: false
  },
  {
    order: 8,
    id: "freeway-frequencies",
    archiveOrder: 9,
    archiveSize: "support",
    archiveRatio: "4/3",
    title: "Freeway Frequencies",
    shortTitle: "Freeway Frequencies",
    year: "2026",
    category: "Data Visualization / Creative Coding",
    section: "other-work",
    lenses: ["systems", "interfaces"],
    keywords: ["data visualization", "infrastructure", "Los Angeles", "motion identity"],
    tools: ["HTML/CSS", "JavaScript", "SVG", "Python"],
    description: "Six Los Angeles County freeway segments drawn from Caltrans geometry and 2024 traffic counts, unrolled into graphic scores.",
    preview: {
      type: "image",
      src: "projects/freeway-frequencies/assets/thumb.jpg",
      alt: "Six freeway routes drawn as bundles of colored strands across Los Angeles County"
    },
    thumbnail: {
      src: "projects/freeway-frequencies/assets/archive/homepage-hero-support.jpg",
      alt: "Six freeway routes drawn as bundles of colored strands across Los Angeles County"
    },
    destination: {
      href: "projects/freeway-frequencies/",
      external: false
    },
    secondaryLinks: [],
    tier: "other",
    status: "complete",
    featured: false
  },
  {
    order: 9,
    id: "unknown-materials",
    archiveOrder: 0,
    archiveSize: "flagship",
    archiveRatio: "16/9",
    title: "Unknown Materials",
    shortTitle: "Unknown Materials",
    year: "2026–2027",
    category: "Ongoing thesis",
    method: "Research through making",
    section: "mdp",
    lenses: ["materials", "systems", "interfaces"],
    keywords: ["research through making", "material behaviour", "interpretation", "expectation", "TouchDesigner"],
    tools: ["TouchDesigner", "Arduino", "NFC", "JavaScript"],
    description: "Five physical specimens, each linked to a computational material: an ongoing study of how people form interpretations and expectations of materials they cannot yet name.",
    preview: {
      type: "image",
      src: "projects/mdp_unknown-materials/assets/archive/homepage-hero-flagship.jpg",
      alt: "Five numbered digital materials, each inside a clear sphere on the installation's black screen, above the five clear glass specimen vessels resting on silver mesh beside the laptop and reader"
    },
    thumbnail: {
      src: "projects/mdp_unknown-materials/assets/archive/homepage-hero-flagship.jpg",
      alt: "Five numbered digital materials, each inside a clear sphere on the installation's black screen, above the five clear glass specimen vessels resting on silver mesh beside the laptop and reader"
    },
    destination: {
      href: "projects/mdp_unknown-materials/",
      external: false
    },
    secondaryLinks: [],
    accent: "thesis",
    status: "ongoing",
    featured: true
  },
  {
    order: 10,
    id: "night-campsite",
    archiveOrder: 6,
    archiveSize: "wide",
    archiveRatio: "3/1",
    title: "Night Campsite",
    shortTitle: "Night Campsite",
    year: "2026",
    category: "Interactive Environment / Creative Coding",
    section: "mdp",
    lenses: ["interfaces", "systems"],
    keywords: ["creative coding", "generative fire", "interactive environment", "memory", "reimagined"],
    tools: ["Canvas 2D", "Web Audio", "JavaScript"],
    description: "A 2026 reimagining of a December 2025 ArtCenter campsite: the fire is a field of light, and seventeen keepsakes show only as much of themselves as the firelight reaches.",
    preview: {
      type: "image",
      src: "projects/mdp_campsite/assets/archive/homepage-hero-2026.jpg",
      alt: "A campfire burning in a dark clearing at night, its light fading across the grass to a teddy bear, a camera, a folded map and a book; keepsakes further out sit in moonlight"
    },
    thumbnail: {
      src: "projects/mdp_campsite/assets/archive/homepage-hero-2026.jpg",
      alt: "A campfire burning in a dark clearing at night, its light fading across the grass to a teddy bear, a camera, a folded map and a book; keepsakes further out sit in moonlight"
    },
    destination: {
      href: "projects/mdp_campsite/",
      external: false
    },
    secondaryLinks: [],
    tier: "other",
    status: "complete",
    featured: false
  },
  {
    order: 11,
    id: "the-mountain-is-you",
    archiveOrder: 3,
    archiveSize: "wide",
    archiveRatio: "3/1",
    title: "The Mountain Is You",
    shortTitle: "The Mountain Is You",
    year: "2024 / 2026",
    category: "Painting / Interactive Media",
    section: "other-work",
    lenses: ["materials", "interfaces"],
    keywords: ["painting series", "interactive translation", "image-derived surface", "WebGL"],
    tools: ["WebGL2", "JavaScript", "Python"],
    description: "Eight paintings of the same subject, installed together in April 2024, and The Mountain Field, a 2026 interactive surface built from their photographs: approach the paint, move the light, press into it, and watch it recover.",
    preview: {
      type: "image",
      src: "projects/the-mountain-is-you/assets/archive/homepage-hero.jpg",
      alt: "Eight mountain paintings hung in a row on a warm wall, at their own sizes: a blue and ochre portrait, a three-panel triptych, a large landscape, a white and gold relief above a black night painting, river rocks, a scraped navy work and a red form"
    },
    thumbnail: {
      src: "projects/the-mountain-is-you/assets/archive/homepage-hero.jpg",
      mobileSrc: "projects/the-mountain-is-you/assets/archive/homepage-hero-mobile.jpg",
      mobileRatio: "2/1",
      alt: "Eight mountain paintings hung in a row on a warm wall, at their own sizes: a blue and ochre portrait, a three-panel triptych, a large landscape, a white and gold relief above a black night painting, river rocks, a scraped navy work and a red form"
    },
    destination: {
      href: "projects/the-mountain-is-you/",
      external: false
    },
    secondaryLinks: [],
    tier: "other",
    status: "complete",
    featured: false
  },
  {
    order: 12,
    id: "digital-heritage",
    archiveOrder: 11,
    archiveSize: "support",
    archiveSpan: 6,
    archiveRatio: "3/2",
    title: "Digital Heritage",
    shortTitle: "Digital Heritage",
    // No year, by Iris's decision: this project is not presented by date.
    category: "VR Interaction / Spatial Systems",
    section: "mdp",
    lenses: ["systems", "interfaces"],
    keywords: ["digital heritage", "VR installation", "point clouds", "gesture interaction"],
    tools: ["Leap Motion", "TouchDesigner", "Blender", "3D scanning"],
    description: "A VR installation about what happens to our digital lives: one hand gesture changes two views at once, scanned life scenes inside the headset and real-world architecture drawn as lines on the wall.",
    preview: {
      type: "image",
      src: "projects/mdp_digital-heritage/assets/archive/homepage-hero.jpg",
      alt: "The installation room: a large projection of red line architecture on the wall, and beside it a VR headset and a hand sensor on a white plinth"
    },
    thumbnail: {
      src: "projects/mdp_digital-heritage/assets/archive/homepage-hero.jpg",
      alt: "The installation room: a large projection of red line architecture on the wall, and beside it a VR headset and a hand sensor on a white plinth"
    },
    destination: {
      href: "projects/mdp_digital-heritage/",
      external: false
    },
    secondaryLinks: [],
    tier: "other",
    status: "complete",
    featured: false
  }
]);
