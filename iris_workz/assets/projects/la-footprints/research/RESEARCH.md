# LA Footprints — Research, Directions and Design System

> Souvenirs of the ordinary. What would you miss if you left Los Angeles?

## 1. Question

**Positioning (December 2026).** LA Footprints is not a check-in or a badge generator. It proposes *souvenirs of everyday belonging* instead of souvenirs of tourism: keepsakes for the ordinary places that slowly become part of who we are. It rests on three ideas:

- **Souvenirs of the ordinary.**
- **The places we return to.** Memories accumulate only when written on purpose; there are no visit counts, rewards or rankings.
- **Personal geographies of belonging.** A shared, exact map; a reason that belongs to each person.

The designer's own atlas, *My LA*, comes first. Visitors then make their own, in *Your LA*.

The original framing follows.


How can a person's tie to a place in Los Angeles County be given a form that is **true to the place** and also **theirs**? The form has to be something you could collect, compare, wear or give away.

The project splits the answer into two layers:

- **The place layer is shared and factual.** It is the same for everyone, drawn from public street and water data, and identical every time.
- **The personal layer is chosen.** It records what the place means (answering one of six questions), an optional second meaning, a focus, when, a line on the front and, privately, memories in the person's own words on the back of a memory token.

Keeping the two layers apart means the system never invents facts about a place, and never pretends to know what a place means to someone.

## 2. Reference points

These are well-known precedents that shaped the thinking. None of their visual language is reproduced.

- **Figure–ground city maps** (in the tradition of Giambattista Nolli's 1748 plan of Rome): a city can be recognised from its pattern of open and built space alone.
- **Street-orientation analysis** (e.g. Geoff Boeing, "Urban spatial order: street network orientation, configuration, and entropy", *Applied Network Science*, 2019): the share of streets running in each compass direction is a compact signature of a place. The tick ring around each badge is a graphic version of this idea, computed from TIGER data.
- **Collectible place marks**: park passport stamps, enamel pins, embroidered travel patches. People already collect proof of places. Here the proof is the place's own geometry.

## 3. Directions explored (Phase 2)

Studies are saved in `qa/studies/` (`studies.png`, `family.png`).

| Direction | Idea | Kept / dropped |
|---|---|---|
| **A — Archival stamp** | Monochrome rust ink on cream, perforated outer ring, place name set around the rim | Dropped. It looks like an official seal or postmark, which risks implying authority. A single ink also leaves no room for the personal layer. |
| **B — Modular tile** | Square figure–ground crop filled with the meaning colour, heavy grid typography below | Dropped. A square crop breaks the "equal distance in every direction" idea, and the heavy type competed with the streets. |
| **C — Compass mark** | Streets in a clean one-mile circle with a 36-tick orientation ring; colour carries the meaning | **Chosen.** Each place stays recognisable at sticker size, the ring adds a second true reading of the place, and nothing about it looks like an official seal. |

First-pass refinements of C: street weights were increased and the "beyond reach" tint was raised to 42 %, because faded streets disappeared in print. Ticks were thickened so the ring would not read as a clock face.

## 4. Design system

**Geometry**
- Badge 1000 × 1400: mark circle radius 352, centred at (500, 520). The compass ring starts 18 units outside the circle; ticks are up to 62 long.
- Mark and token front 1000 × 1000: circle radius 380, centred. Ring 16 units outside; ticks up to 70.
- Second meaning: a ring 12 units outside the circle, in that meaning's colour.
- Token back: meaning band(s) inside the rim, then one hairline ring per written memory (up to 12).
- The scale is one mile across on every badge.

**Personal layer — meanings**

| Meaning | Ground | Note |
|---|---|---|
| Belonging | #D9472B vermilion | |
| Routine | #232321 near-black | |
| Connection | #2446C7 blue | |
| Rest | #5E7F55 green | |
| Discovery | #EDB21C yellow | Uses dark ink for contrast |
| Memory | #7E5BAE violet | |

- Paper is #F3EEE4; ink is #1E1C18.

**Reach:** around the corner (250 m), a short walk (500 m), the whole mile (the full window).

**Type**
- Instrument Serif for the place name.
- IBM Plex Mono for data such as address, coordinates, jurisdiction and the scale note.
- All type is outlined in exports.

**Formats**

| Format | Size |
|---|---|
| Badge card | 1000 × 1400 (exported 2000 × 2800 PNG) |
| Mark only | 1000 × 1000 |
| Collection sheet | 2100 × 2970 (A-series ratio), up to 12 badges |

**Rules**
- Never rotate a mark: north is always up.
- Never rescale one mark relative to another.
- Never add streets or symbols that are not in the data.

## 5. Applications (concepts)

All are flat renders from the engine, not photographs. Nothing has been manufactured, priced, sold or installed.

- Memory tokens (`11-app-memory-tokens.jpg`).
- My LA stickers (`06`).
- A personal city passport (`07`).
- Objects anyone could personalise, with meaning cards that carry the six questions (`08`).
- A proposed paper-only wall where tokens are pinned words-side to the wall (`09`).

Any production should keep the data attribution (TIGER/Line, LA County LMS) on packaging or a tag.

## 6. Pilot plan (not yet run)

No participant research has been conducted. If the project is tested, a small pilot could:

1. Invite 6–10 people who live, work or study in different parts of LA County to make footprints of places they choose. This would need a version that accepts any address; the current version offers samples only.
2. Ask the in-page question "Does this badge feel like your place?" (Yes / Somewhat / Not really), plus one open question: what is missing?
3. Compare answers across street patterns. For example, do grid places feel less personal than irregular ones?
4. Record consent, keep responses anonymous, and do not collect precise home locations. Offer the "a corner" reach and the place's public anchor point instead.

The current interactive stores the self-evaluation answer **only in the visitor's own browser**. It is a prompt for reflection, not a data collection tool.

## 7. Open decisions for the designer

- Whether to allow free address entry. That would need a geocoder and a privacy review.
- Done: the personal places are now a separate collection, My LA, clearly labelled, with public reference points. The twelve starting places remain as samples.
- Whether the LMS terms permit publication (unconfirmed).
- Final wording of the role and authorship credits.
