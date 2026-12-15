# Source reference — research only, never shipped

Nothing in this folder is loaded by the site. It records what each habitat
was reconstructed *from*, so that every procedural or engraved visual can be
traced back to a reference and its licence.

Three kinds of image are kept apart throughout the project:

| Kind | Where | Shipped? |
|---|---|---|
| REFERENCE SOURCE: a photograph or scan used for looking | `source-reference/<species>/` | never |
| DERIVED VISUAL: drawn, engraved or procedurally rebuilt from references | `derived-environment/`, `species/` | yes, once approved |
| PUBLIC PRODUCTION ASSET: Iris's approved note masters and security artwork | `specimen/`, `security/` | yes |

No external image is hotlinked. A reference image only becomes a production
asset after it has been redrawn and the source licence allows it.

## Gecko (built), procedural, no image files used

The Gecko chapter ships **no photographs**. Everything on screen is generated
in `js/habitats.js` (stone terrain, light and foot SDF) and `js/field.js` (the
engraving). No external images were downloaded or used for this sprint.

What the procedural reconstruction is based on (general observation, to be
checked against Iris's own references before final):

- **Habitat**: a dry vertical rock or wall at night; large planar forms, fine grain,
  and two scales of fracture (long cracks and short micro-cracks).
- **Light**: a single localised, directional source (lamp or moonlit edge), with most
  of the surface in darkness.
- **Biological surface**: the underside of a gecko foot, with a palm, five splayed toes and
  expanded toe pads crossed by transverse lamellae (the adhesive ridges). It is not
  a full-body portrait.

| To collect | Purpose | Licence status |
|---|---|---|
| Macro photos of gecko toe pads (lamellae) | check ridge spacing / pad shape | — not yet collected |
| Gecko eye macro (vertical pupil) | possible `species/gecko/eye.jpg` slot | — not yet collected |
| Night wall textures (granite, sandstone, render) | material grain and fracture | — not yet collected |

Record each file as: filename · source URL · author · licence · date · used for.
