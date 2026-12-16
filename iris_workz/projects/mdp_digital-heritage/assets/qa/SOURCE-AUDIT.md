# Digital Heritage — source audit, privacy audit, evidence maps

Internal working document. Not linked from any page. Contains no participant names.

## 1. Source

The four supplied portfolio pages exist in two copies outside the repo. Both are read-only and were not copied into the repo:

| Copy | Location | Notes |
|---|---|---|
| A, primary | `~/Desktop/All Things Folder/申请/P/Digital Heritage.pdf` | 4 pages, 1587 × 562 pt, 234 MB. Holds the original embedded images (photos at 4032 × 3024). |
| B, check | 4 PNGs pasted into the task conversation (≈2500 × 877 each) | The same four pages at lower resolution. |

PDF page → pasted image: p1 = paste 4, p2 = paste 3, p3 = paste 2, p4 = paste 1. Every text block was read on a 4× render (6348 × 2248) and checked against the pastes. No other Digital Heritage material exists in the repo or in `~/Desktop`, `~/Downloads` or `~/Pictures`. The `Portfolio PNG pages` folder next to the PDF holds other projects.

There is no `iris_workz/assets/digital-heritage-source/` folder, and none was created. The public page uses derived crops only. The PDF contains unredacted participant portraits, so it must not be added to the repo.

### Page contents

- **p1 — title / background / desk research.** Cover photo (projection + headset on plinth) with the title DIGITAL HERITAGE, tag "VR INTERACTION" and project description. BACKGROUND: statement, a stock-style phone photo, three loss cases, and "Our data storage is not reliable." DESK RESEARCH: a "Definition of digital heritage" Venn diagram and "Market": internet companies' handling of dead users' accounts.
- **p2 — research.** Market panel (57 services, pie chart, bankruptcy chain); PRIMARY RESEARCH (questionnaire with two questions, n = 210; four interviews with portrait, name, age and quotes; persona 1); persona 2; Conclusion; IDEATION (Project purpose, Mind map).
- **p3 — concept / process.** Moodboard (third-party reference images); CONCEPT (real ↔ virtual map); Sketch (installation drawing + three numbered system notes); DESIGN PROCESS / VR Scenes (3 scans → 3 TouchDesigner point clouds → TouchDesigner → Unity, 2 Unity editor screenshots, Unity note).
- **p4 — projection / interaction / final.** Projection Scene (Blender model, TouchDesigner line network, note); Leapmotion interaction (Tap or click, Grip or grasp, Swipe left or right); FINAL: VR Scenes ×3, Projection Scenes ×3, Showcase ×3 photos, plus 5 installation photos.

## 2. Evidence ledger

A = directly documented · B = synthesis supported by the documentation · C = current design interpretation · D = unknown / not supported

### Project

| Claim | Class | Source |
|---|---|---|
| Title "Digital Heritage", tag "VR Interaction" | A | p1 |
| Aim: an activity/event to make people notice they have many digital-heritage issues to deal with, i.e. raise awareness | A | p1 description; p2 Project purpose ("plan an event that causes people to think about how to deal with their digital heritage to raise awareness") |
| "These traces will become our relics after we die, but now people do not realize how to deal with these increasingly virtual information" | A | p1 Background |
| Working question "What happens to our digital lives when we are no longer here to manage them?" | B | A faithful editorial condensation of p1 Background + p2 purpose. Death is explicit in the source ("relics after we die", "dead user accounts"). |
| Project year, course, semester | not published | Rule. The scan-app UI on p3 shows a capture date; it is cropped out of every derivative. |
| Team / collaborators | D | p3 says "we have summarized and categorized three scenarios" and "We utilized 3D scanning software"; elsewhere "I". Credits are not documented, so the page makes no solo or team claim. |
| Exhibition, audience numbers, testing outcomes, visitor feedback | D | Not documented. The Showcase photos show one person using the installation in a room. Nothing more is claimed. |

### Desk research

| Claim | Class | Source |
|---|---|---|
| Definition diagram "We leave a lot of traces in the virtual world": three overlapping fields around "Digital Heritage" | A | p1 |
| Field "Personal Information": Password, Personal file, Browse record, Shopping record, Trip record; "Personal account" sits in its overlap with Virtual Currency | A | p1, positions read at 4× |
| Field "Virtual Currency": Wechat Wallet, Alipay, Paypal; "E-mail" sits in its overlap with Digital Resource Works | A | p1 |
| Field "Digital Resource Works": Chat record, Photo, Writing, Video, Audio (+ E-mail in overlap) | A | p1 |
| Three loss cases: a deceased blogger's account was sold and the new owner deleted her posts, which angered followers, and after it became a public event the posts were restored; chat history of a person who died, deleted without backup, cannot be recovered; a deceased person's damaged device without backup is hard to restore | A | p1. The case text also names the blogger's cause of death; the page leaves it out because it is not needed. |
| "Our data storage is not reliable." | A | p1 |
| Market — Google: "Inactive Account Manager function … will send your photos, videos or emails to your designated contact person" | A | p1 (as documented then; may have changed) |
| Market — Microsoft: "Next of Kin service, if you can provide proof, this service will save all previous mailboxes of the deceased in a DVD and send it to you" | A | p1 (as documented then; may have changed) |
| Market — Facebook entry | D (unresolved) | The bullet beside the Facebook logo repeats the heading ("Internet companies' handling of dead user accounts"). Facebook's policy is not documented, so it is omitted. |
| "57 digital heritage services", pie 54 % planning / 37 % online memorial / 9 % others, "Data comes from Evan Carroll" | A, **omitted** | p2. The count is tied to a dated citation. Publishing the date conflicts with the no-dates rule, and an undated count would be misleading. Use it only if Iris approves the citation date. |
| "These large numbers of companies providing digital heritage services went bankrupt in just a few years"; "entrepreneurs noticed … pain point … people did not realize"; "first thing … raise people's awareness" | A | p2. Used once, paraphrased, attributed to the desk research. |

### Questionnaire (p2) — read at 4×

| Item | Value | Class | Notes |
|---|---|---|---|
| Respondents | 210 | A | Footnote "*Number of respondents: 210", printed bottom-right of the questionnaire block (under Q2). Read as applying to the questionnaire. Its exact scope (Q1, Q2 or both) is not stated. |
| Q1 "Have you heard of the digital heritage" | Never 70 % · A Little 13 % · Grasp 6 % | A | **Sums to 89 %.** The remaining 11 % is unlabelled. Only 70 % is used as a headline. 13 % and 6 % appear with a note that 11 % is unaccounted for, and no chart implies 100 %. |
| Q1 takeaway on board | "Most people have no awareness of dealing with digital heritage." | A | |
| Q2 "Ways to deal with digital heritage" | Delete a part save the rest 74 % · Delete all 21 % · Save all 5 % | A | Sums to 100 %. Safe for a proportional bar. |
| Q2 takeaway on board | "Most people hope that their digital heritage can delete the private part." | A | |
| Conclusion | "Most of the people have not thought about dealing with digital heritage. Those who have thought about this matter find it troublesome to process this information." | A | The board's spelling is corrected for the page ("havenot", "ittroublesometo"). |

### Interviews (p2) — 4 people, each with portrait, full name, exact age

| Public label | Exact quotes on board | Used |
|---|---|---|
| Participant A | "I never thought about dealing with these things." / "I want to delete all." | yes, quotes verbatim |
| Participant B | "I never thought, I don't have a lot of dummy information to process." | yes, verbatim |
| Participant C | "I might not have thought so far." / "I want to delete the part of my privacy." | yes, verbatim |
| Participant D | "I think it's a little troublesome to deal with this." / "I don't know what to use to save these data, maybe print it out." | yes, verbatim |

Order A–D follows board reading order (top-left, top-right, bottom-left, bottom-right). Names, ages and portraits are removed everywhere, including the archive images (see §4). The quotes contain no identifying detail.

### Personas (p2) — two

Both are personas (named, with an age, a hobby and an avatar or photo), not documented participants. Supported traits:

- Persona 1: shares life on social media; four accounts, each updating different content; plays mobile games and spends a lot of money on them; hasn't thought about what to do with posted information; occasionally deletes it, but it's "a bit time-consuming".
- Persona 2: takes many photos with phone and camera, posts few; phone broke with no backup and many precious photos were lost.

Decision: neither persona is reproduced. A **research synthesis profile** without name, age, picture or occupation keeps only the behaviours above (class B). See §5.

### Ideation (p2)

| Claim | Class |
|---|---|
| Project purpose paragraph (more virtual information spread across the Internet, "complex and unsafe for the average person"; people not aware; plan an event to raise awareness) | A |
| Mind-map vocabulary: Digital Heritage, Real Assets, Property, Physical Object, Point Clouds, Platform Life, Entity, Virtual, VR, Assets, Architecture, Engineering Drawing, Cloud Disk, Backup, Safe, Save, Select, Easy To Forget, Equipment Damage, Sort Out, Complex, Linked, Random, Mystery Boxes, Virtual Interaction, Ubiquitous | A (words only; links between nodes are not drawn) |
| "The map's vocabulary (point clouds, architecture, engineering drawing, real assets) reappears in the installation's two visual languages" | B (an observation, worded as such) |

### Concept (p3)

| Claim | Class |
|---|---|
| Left column: Real World, Assets, Real Estate, Life Scenes. Centre: VR · Linkage · Interaction. Right column: Virtual Reality, Virtual Assets, Virtual Currency, Digital Life | A |
| Row pairs: Real World ↔ Virtual Reality, Assets ↔ Virtual Assets, Real Estate ↔ Virtual Currency, Life Scenes ↔ Digital Life | B. Each left item and right item meet the centre column at the same height. The board draws no direct line across the centre. |

### System (p3 sketch notes, p4)

| Claim | Class | Source |
|---|---|---|
| ① "Using VR glasses, participants immerse themselves in a virtual world and witness the changes in virtual assets." | A | p3 |
| ② "External projection will project real-world scenes processed through TouchDesigner onto the wall, allowing the real-time visualization of the asset status of people in the physical space." | A | p3 |
| ③ "Leap Motion can simultaneously control changes in the VR environment and alterations in the projected images. Participants, while wearing VR, can directly influence the transformation of digital assets, impacting the real-world scene." | A | p3 |
| Sketch: a person wearing a headset; a table with a headset and a small device; a wall projection | A | p3 sketch |
| VR side = scanned life scenes as point clouds; projection side = real-world architecture as lines | B, strongly supported | p3 VR Scenes text + p4 Projection Scene text ("line-based representation to depict the composition of real-world assets") + p4 Final |
| Installation photos: a projected image on a wall; a white plinth with a VR headset and a small sensor connected by cable; a person wearing the headset, gesturing towards the wall | A (photographed) | p1 cover, p4 |
| Headset make/model, projector model, computer | D | not documented; not named |
| How gesture data was routed (to TouchDesigner, Unity or both) | D | not documented; diagrams say so |
| Wireless/tethered, frame rate, latency, sound | D | not documented |

### Technology

| Tool | Class | Evidence |
|---|---|---|
| 3D scanning software | A | p3 text ("We utilized 3D scanning software to extract three-dimensional models and textures"); scan screenshots. The app is unnamed and the UI is cropped out. |
| TouchDesigner | A | p3 text, logo, point-cloud screenshots; p4 projection note; network screenshot |
| Blender | A | p4 text + screenshot |
| Unity | A, but tentative | p3: "I found a plugin that enables communication between TouchDesigner and Unity for image transfer. I am considering using Unity to create a VR scene…". Two Unity editor screenshots show the outdoor point cloud in a Unity scene. The page says Unity "was planned / shown in editor screenshots". The final build route is not documented. |
| TouchDesigner–Unity plugin | A (exists), name D | name not documented |
| Leap Motion | A | p3, p4 ("Leapmotion interaction") |
| VR headset ("VR glasses") | A | p3, photos |
| Projector / external projection | A | p3, photos |

### Scenes

| Claim | Class |
|---|---|
| "Based on preliminary research, we have summarized and categorized Three scenarios": Working Scene, Home Scene, Outdoor Scene | A |
| Each: scan → "TD Point Cloud" | A |
| Final VR Scenes ×3 (p4) correspond to home, working, outdoor | B. Matched visually to the TD point clouds (red bedding = home; dark interior with green lights = working; hedge + plaza = outdoor). |
| Projection: Blender model (buildings, street, utility pole) → TouchDesigner line network → 3 projection scenes | A (images); the 3 projection scenes are not named and are not mapped one-to-one to the VR scenes (D) |
| Why these three scenes (relation to research) | D beyond "based on preliminary research" |

### Gestures (p4, "Leapmotion interaction") — exact text

| Gesture | In VR | On the projection | Class |
|---|---|---|---|
| Tap or click | "switching between VR scenes, enabling users to freely choose and observe among three different scenarios" | "control over the perspective shift in the projected images" | A |
| Grip or grasp | "control the dispersion of particle effects in the VR scene" | "influences the discrete movement of images in the external projection screen" | A |
| Swipe left or right | "controlling the perspective changes in the VR scene" | "regulating the movement speed of content in the external projection screen" | A |
| Which installation photo shows which gesture | D | Photos show pointing, a closed fist, an open hand and a flat hand over the sensor. Captions describe the pose only. |

## 3. Interaction logic map

- **One input, two outputs.** One hand gesture, read by one sensor, changes the headset view and the wall at the same time (③ + each gesture's "Simultaneously…").
- **The two outputs answer differently.** Tap switches the VR scene but shifts the wall's perspective. Grasp disperses VR particles but moves wall images in discrete steps. Swipe turns the VR view but changes the speed of the wall content. The wall is a second, different representation, not a mirror of the VR view.
- **Two audiences.** The wearer sees VR. Everyone in the room sees the wall: "real-time visualization of the asset status of people in the physical space".
- **User flow (documented steps only).** Approach the plinth → put on the headset → see one of three scenes → tap / grasp / swipe → VR view changes and, at the same time, the wall changes.

## 4. Privacy audit

| Item | Where | Decision |
|---|---|---|
| 4 interviewee portraits, full names, exact ages | p2 | Removed from the narrative. On the archive copy of p2 they are covered with solid blocks before downscaling (not blurred). |
| Persona 1 name, age, hobby line, avatar photo; persona 2 name, age, hobby, avatar | p2 | Not reproduced. Covered on the archive copy. |
| Interview quotes | p2 | Kept verbatim under Participant A–D. No identifying content. |
| Blogger case: cause of death | p1 | Not repeated on the page. The archive copy keeps the original board text, which names no one. |
| Person in installation photos (headset, pink hoodie; identity not documented) | p4 | Narrative uses crops that end before the face (hand + sensor + projection), the shadow-on-projection crop, and the hands-only headset photo. On the archive copy of p4, faces in the Showcase and installation photos are covered. **Ask Iris**: if the person is Iris, or has agreed, the full photos can be used. |
| 3D scan of a home interior (bedroom) | p3 | It is project evidence and shows no person, so the point-cloud and scan views are used. Scan-app UI (status bar, scan date) is cropped out. |
| Outdoor scan includes a scanned figure | p3 | Low-res, not identifiable at web size. |
| Stock-style photos (phone in hand, crowd with phones), moodboard references (third-party works) | p1–p3 | Not used in the narrative; visible only inside the archive page images. |
| Projection overlay strings such as "29/30/817K/…" | photos | Look like a TouchDesigner performance readout. Not a date, not personal. Left as photographed. |

## 5. Research synthesis profile — decision

The profile is kept as a small block that sits beside the findings, not as a hero persona. Every line traces to the documentation:

- Has several accounts, each with different content (persona 1)
- Keeps many photos on a phone, posts few (persona 2)
- Spends real money inside mobile games, a form of virtual currency (persona 1 + Venn "Virtual Currency")
- Sometimes deletes old posts, but finds it time-consuming (persona 1; "troublesome": Participant D, Conclusion)
- Has no backup until something breaks (persona 2; loss cases)
- Has not decided what should happen to any of it (persona 1; Q1; Conclusion)
- Wants to keep some and remove the private part (Q2 74 %; Participant C)

It has no name, age, picture or occupation, and is labelled as a composite built from the two original personas and the research.

## 6. Current web interpretation — what is new (class C)

- Rebuilt HTML/SVG versions of the Venn field, the concept map, the system diagram, the user flow, the technical flow and the gesture drawings.
- Interactive highlight on the Venn field and the concept map.
- "One input, two views" browser piece. The left view is a point cloud sampled from the three surviving final VR stills. The right view is a line architecture drawn procedurally in the colours of the surviving projection scenes. Tap, hold and swipe follow the documented gesture table. It is labelled as a current interpretation of the interaction logic, not the original VR implementation.

## 7. Open items for Iris

1. Is the person in the installation photos Iris? May faces be shown?
2. Q1 percentages total 89 %. What was the missing 11 % (e.g. no answer)?
3. Can the market count be published with its citation date ("as of June 2018 … Evan Carroll")?
4. Facebook's policy is missing in the Market panel. Leave it out?
5. Was the final VR build made in Unity via the TouchDesigner plugin? How was the Leap Motion data routed?
6. Was this solo work? p3 uses "we" twice.
7. Reflection: the page leaves space for Iris's current voice (HTML comment `REFLECTION` in the page).
