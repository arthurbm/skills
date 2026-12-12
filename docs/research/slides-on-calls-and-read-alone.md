# Slides on video calls and slides read alone

The question: what changes in a slide deck when it is (case 2) shared on a video call or (case 3) read alone with no presenter, and how strong is the evidence? Sources for case 1 (projected in a room) appear under [Room sources](#room-sources) with their C1 identifiers. All web sources were accessed on **2026-12-02**. Items I could not confirm are marked **(not verified)**. Where a rule goes beyond what a source measured, the text says **inference**.

The evidence codes are **MA** (meta-analysis), **EXP** (experiment or quasi-experiment), **REV** (review or published theoretical argument), **OBS** (observational data), **NORMA** (standard or norm), **ESP** (expert opinion, including books), **BLOG** (blog or company text, weak). One code is added: **DOC** is first-party product documentation. DOC is strong evidence of what a product does and no evidence of what an audience understands.

## 1. Answer in ten lines

1. **No one has measured slide legibility through a real screen share.** I found vendor documentation and practitioner advice, but no experiment and no norm. Every size rule for calls is an inference from vision science plus viewing geometry.
2. **A call is not an easier viewing condition than a room.** A slide in a half-width window on a 14-inch laptop, or on a phone held sideways, subtends about what the back row of a classroom sees (ratio `R` of 5 to 6). The case 1 floor of 24 px for main text on the 980×552 canvas (4.4% of slide height) carries over; code and labels should rise from 18 px to about 20 px (3.6%) (inference).
3. **Screen share trades motion for sharpness, by design.** Teams documents a deliberately low frame rate so that static content stays sharp; Zoom says its video optimisation distorts static text; the W3C content hint for text maps to "keep resolution, drop frames". No vendor publishes a frame-rate number for the default mode.
4. **So: click reveals yes, movement no.** A click that ends in a still frame suits the encoder. Fades, slide transitions and continuous animation are the content the default mode handles worst (inference from DOC).
5. **Light background, on better grounds than in case 1.** The polarity experiments were run on screens, and the advantage of dark text on light grows as characters get smaller (EXP).
6. **On attention, the measured remedy is a question, not a faster slide rate.** Interpolated quizzes improved learning from online lectures in randomised experiments. The "change the slide every N seconds" rules have no measurement behind them, and the "attention drops after 10 minutes" claim is not supported by its own literature (REV).
7. **A talk deck read alone is "too sketchy", and a deck that reads alone has "too much text" for a talk** (Farkas, REV). No experiment I found compares the two. The expert remedies agree: write a separate reading version with full sentences, an assertion headline per page and a summary first.
8. **For self-paced reading, printed text is the right carrier.** The modality effect that favours speech over on-screen text weakens or reverses when the learner sets the pace (EXP, MA via secondary). The "little text" rule of case 1 does not carry over.
9. **Builds do not survive export by default.** Slidev exports one page per slide with click animations disabled unless `--with-clicks` is passed; reveal.js does the opposite by default; Beamer's handout mode flattens overlays (DOC).
10. **Slidev covers all three cases with different commands, not one output**: live server with presenter mode and `--remote` (cases 1, 2), built SPA with `--without-notes` and `download` (case 3), PDF/PNG/PPTX export and `export-notes` (case 3).

## 2. Case 2: shared on a video call

### 2.1 Legibility: what size does text end up at?

**There is no measurement.** A targeted search for experiments on text legibility in compressed screen sharing returned practitioner guides only (BLOG), with advice such as "24 to 30 pt body" and no data behind it. No vendor page I read states a minimum text size for shared slides. What follows is built from sources that measured something else.

| Claim | Source and strength |
|---|---|
| Fluent reading needs an x-height of roughly 0.2° to 2° of visual angle | Legge and Bigelow (2011) [C1-S31, abstract re-read], **REV**. Derived mostly from print |
| Preferred monitor viewing distance is 20 to 40 inches (50 to 100 cm) | OSHA computer workstation eTool [N17], **NORMA**-like guidance |
| Phones are held at a mean of 32.2 cm for web pages and 36.2 cm for text messages (n = 100 and 129) | Bababekova et al. (2011) [N16], **OBS**, abstract |
| The default WebRTC video format, Y'CbCr 4:2:0, "is known to be less than optimal for the representation of screen content" | IETF RFC 7742, section 3.2 [N11], **NORMA**, text read |
| Zoom budgets 50 to 75 kbps for screen sharing alone and 50 to 150 kbps with a video thumbnail, against 1.2 Mbps for one-to-one 720p video | Zoom Library bandwidth page [N5], **DOC** |
| Viewers can enlarge the share: Teams documents zoom buttons and a pop-out window; Zoom viewers have a side-by-side mode with a draggable divider | Teams [N3], **DOC**; Zoom side-by-side from university help pages only **(first-party page not verified)** |

**Effective size (inference).** Case 1 defines `R = viewing distance ÷ image height` and derives `minimum font ≈ 0.70% of slide height × R` from Legge's 0.2° with an assumed x-height of 0.5 em. Applying the same formula to a call:

| Viewing situation (assumed sizes) | Slide height | Distance | `R` | Minimum font, % of slide height | On the 980×552 canvas |
|---|---:|---:|---:|---:|---:|
| 24-inch monitor, share full screen | 29.9 cm | 65 cm | 2.2 | 1.5% | 8 px |
| 14-inch laptop, share full screen | 17.4 cm | 55 cm | 3.2 | 2.2% | 12 px |
| 14-inch laptop, slide in half the screen width (unmaximised window, side-by-side with video) | 8.7 cm | 55 cm | 6.3 | 4.4% | 24 px |
| 6.1-inch phone, landscape | 6.5 cm | 34 cm | 5.2 | 3.7% | 20 px |
| 6.1-inch phone, portrait (slide fits the width) | 3.7 cm | 34 cm | 9.3 | 6.5% | 36 px |

These are thresholds for fluent reading with a perfect image, not comfortable sizes, and they leave out compression. Three things make the real case worse:

- **Chroma subsampling.** With 4:2:0, colour is stored at half resolution in each direction [N11]. Text that differs from its background mainly in hue (red on green, blue on purple) loses its edges; text with high luminance contrast keeps them (inference from the format; which codec and format Zoom, Meet and Teams actually use for content is **not verified**).
- **Bitrate.** A screen-share budget of tens of kbps [N5] works because slides are static. Fine textures, gradients, photographs behind text and thin strokes cost bits; I found no vendor statement on stroke width (inference; **no source**).
- **Pixel sampling.** If the slide is rendered 360 device pixels high at the receiver, a font at 3.3% of slide height has an x-height near 6 px, and one at 2.5% near 4.5 px (arithmetic). A normative minimum pixel count per character exists in ISO 9241-303 **(not verified; standard not read)**.

**Thumbnails over the slide.** Teams documents presenter layouts ("Standout", "Side-by-side", "Reporter") that combine the presenter's video with the shared content; one is described as placing the presenter "in front of the content you're sharing" [N3] (DOC, read as a digest; which layout does what should be checked in the client). I found no first-party description of which region of the slide a viewer's video strip covers in Zoom or Meet. Community posts say Zoom's floating thumbnails cover the *presenter's* own view (anecdotal). The "keep the top-right corner empty" advice is BLOG; the testable version is a rehearsal check from a second device.

**Defensible floor (inference).** Main text at **4.4% of slide height (24 px on the Slidev canvas)** and code, table cells and labels the audience must read at **3.6% (20 px)**. This covers a phone in landscape and almost covers a half-width laptop window. It does not cover a phone in portrait; no slide can, so say "rotate your phone" at the start. Thin font weights should be avoided: Apple's guideline says to avoid Ultralight, Thin and Light "especially when text is small" [N18] (NORMA from a vendor, for interfaces).

### 2.2 Motion: frame rate, compression and animation

| What the first-party source says | Source |
|---|---|
| "By default, the frame rate for screen sharing in Teams is set to a low frame rate." The stated reason is that shared content is usually static and "the low frame rate makes sure that attendees see the highest possible resolution". With high-motion sharing on, "the resolution of the shared content might drop to accommodate the higher frame rate" | Microsoft Learn [N1], **DOC**, full page read. **No fps number is given** |
| The encoder "must make a trade-off between better picture quality versus smoother frame rate". "If we detect static content such as documents or slide decks, we optimize for readability. If motion is detected, then we instead optimize for a smooth playback experience." | Microsoft Teams Blog (Aichner, 2021) [N2], **DOC**/vendor blog. No fps number |
| The sharing toolbar has an "Optimize" control "to prevent choppiness or lag while sharing video content" | Microsoft Support [N3], **DOC** |
| "Optimize for video clip" exists for full-screen video and needs 1.5 Mbps up and down. "Zoom recommends disabling this option when not sharing a video, as this will make static text and images distorted." | Zoom Support KB0068426 [N4], **DOC** |
| The Zoom client has a setting that limits screen share to a chosen number of frames per second (the SDK exposes `setLimitedFPSValue`) | Zoom Meeting SDK reference [N6], **DOC**. The selectable values (1 to 15 fps in a third-party guide) are **not verified** |
| High-quality video and audio playback "only works when you present an individual tab" in Chrome; "it does not work if you're presenting a full window or your whole screen" | Google Workspace Updates, April 2020 [N7], **DOC**. May be outdated |
| Screen sharing became "sharper" with "better handling of dynamic scenes such as scrolling text or video content" | Google Workspace Updates, June 2025 [N8], **DOC**. No fps number |
| Content hint `detail` or `text`: optimise "for detail in the resulting individual frames rather than smooth playback"; default degradation preference `maintain-resolution`. Hint `motion`: `maintain-framerate`; "downscaling" and "quantization artefacts" are acceptable | W3C MediaStreamTrack Content Hints, Working Draft of 19 September 2025 [N10], **NORMA** (draft). Which hint each product sets is **not verified** |

**What this supports.** All three vendors, and the web standard, treat sharpness and smoothness as a trade-off and choose sharpness for slides. None publishes the frame rate that results. Forum reports of 2 to 4 fps in Teams are anecdotal and are not used here.

**What follows for animation (inference).**
- **Click-by-click reveals fit the medium.** A reveal is one scene change followed by a still frame, which is what a detail-first encoder is tuned for. Slidev's default `v-click` is a 100 ms opacity change [C1-S28], so it arrives as an effectively instant change.
- **Movement the audience must follow does not.** Slide transitions, long fades, `v-motion` paths and Magic Move morphs become a few uneven frames or a blurred interval. The 0.8 to 1.25 s tracked-movement rule of case 1 assumes a smooth display and **does not carry over**. Replace a movement with two still states (before, after) and a highlight.
- **If motion is the content** (a video, a live demo), switch mode for that segment: "Optimize" in Teams, "Optimize for video clip" in Zoom, tab sharing in Meet. Then switch back, because Zoom states the video mode distorts static text [N4].
- **Timing.** Case 1's temporal contiguity rule (click together with the sentence) depends on audio and screen arriving together. I found no first-party figure for the offset between them **(no source)**. The cautious practice is to click, wait about a second, then name the detail.

**Supporting evidence that little is lost.** In a randomised study of an asynchronous video lecture (238 assigned, 74 controls), dynamic slides did not improve knowledge acquisition over static slides [N32] (EXP, abstract). The case 1 meta-analysis already put the average benefit of animation at g = 0.226, smaller for abstract diagrams [C1-S15].

### 2.3 Light or dark background, and contrast

- **Dark text on light wins on screens.** Proofreading was consistently better with positive polarity, "independent of ambient lighting (darkness vs. typical office illumination)" [N13] (EXP, abstract). The advantage "linearly increased with decreasing character size" across 8 to 14 pt text (0.22° to 0.34°), and the authors conclude that "especially with small font sizes, negative polarity displays should be avoided" [N12] (EXP, abstract). Case 1 already cites the 2013 study [C1-S33].
- **Transfer to calls (inference).** These studies used the kind of display a call viewer has, so the rule transfers better here than to a projector. Section 2.1 shows that call viewers often see small angular sizes, which is where the effect is largest.
- **Counterpoint.** A glance-reading study found no polarity effect in simulated daylight and a light-mode advantage at night [N14], known to me only through the NN/g review [N15] (ESP review of EXP). Neither result favours dark. NN/g recommends light by default and a user switch.
- **Compression and polarity.** I found no source on whether video encoders degrade light-on-dark text more than dark-on-light **(no source)**.
- **Contrast.** The WCAG ratios of case 1 (4.5:1 for text, 3:1 for needed graphics) [C1-S32] carry over unchanged as a floor. Because chroma is subsampled [N11], contrast should come from luminance, not hue (inference). WCAG contrast is a luminance measure, so a slide that passes it already satisfies this.

### 2.4 Attention and density

| Finding | Source and strength | Limit |
|---|---|---|
| Mind wandering rose and memory fell with time on task in a video-recorded lecture | Risko et al. (2012) [N19], **EXP** ×2, abstract | Recorded lecture, not a live call |
| Interpolated memory tests reduced mind wandering, increased note-taking and improved learning from online lectures | Szpunar, Khan and Schacter (2013) [N20], **EXP** ×2, abstract | Recorded lecture |
| In-lecture quizzes beat review slides: d = 0.23 to 0.24 on the final-segment test and d = 0.32 a day later (703 analysed, randomised, about 20 min of video in four segments) | Chan et al. (2025) [N21], **EXP**, article text | Recorded; the effect vanished when silent TikTok videos played on screen |
| Multitasking in remote meetings correlates with meeting size, length, time of day and type | Cao et al. (2021) [N22], **OBS** (Microsoft telemetry plus a 715-person diary), abstract | One company, early 2020 |
| Median engagement with MOOC videos was at most 6 minutes whatever the length; videos alternating a talking head with slides held viewers longer than slides alone | Guo, Kim and Rubin (2014) [N23], **OBS**, 6.9 million sessions, text read | Retrospective; the authors warn against conclusions about learning |
| A visible instructor gives a small gain in retention, none in transfer, more social presence and motivation, and **less** dwell time on the relevant visual material (35 studies, N = 6,339) | Beege et al. (2023) [N24], **MA**, abstract | Instructional video |
| A second meta-analysis (20 experiments) found no significant effect of instructor presence on learning, and higher cognitive load and motivation | Alemdağ (2022) [N25], **MA**, abstract | The two meta-analyses disagree on retention |
| Mere visibility did not help; drawing live and eye contact did (d = 0.54 each) | Fiorella et al. (2019) [N26], **EXP** ×2, abstract | One lesson, on the kidney |
| The "attention declines after 10 to 15 minutes" claim has little support in the primary studies | Wilson and Korn (2007); Bradbury (2016) [N27], **REV**, abstracts | |
| Self-reported lapses were mostly under a minute and were fewer after clicker questions and demonstrations | Bunce, Flens and Neiles (2010) [N28], **OBS**, abstract | In-person chemistry |
| Videoconference fatigue: a theoretical argument with four mechanisms, which "have yet to be directly tested"; fatigue correlates with meeting frequency and duration; camera-on caused more fatigue in a four-week field experiment (103 employees) | Bailenson (2021) [N29], **REV**; Fauville et al. (2021) [N30], **OBS**; Shockley et al. (2021) [N31], **EXP**; abstracts | About participants' cameras, not about slides |

**Rules these support.**
- **Put a question in, at a planned point.** This is the only attention remedy here with randomised support, and it is the remote form of case 1's predict-then-reveal rule. A poll or a "type your answer in the chat" is a fair substitute for a clicker, but I found **no randomised experiment on polls in a live video call**; the transfer from recorded lectures and classrooms is inference.
- **Speaker video is optional for learning.** Keep the camera on for social presence if you like; do not let the face cover the content, and do not add a face in place of a pointer. What helps is signalling on the slide (inference from [N24, N26]).
- **Pacing has no measured number.** Practitioner texts say one visual change every 20 to 90 seconds (BLOG, values disagree). The defensible form is case 1's segmenting rule: one idea per click, more and lighter slides, not more decoration (inference).
- **Density.** Case 1's "title asserts, body shows, explanation is spoken" carries over. One addition: audio on calls drops out and people join late, so the assertion title matters more as the part that survives a missed sentence (inference; **no source**).

### 2.5 Practicalities

- **What to share.** Share the browser window or tab that shows the slides, not the whole screen. In Meet, tab sharing is the mode with audio and smooth video [N7], and sharing the Meet window itself causes a mirror effect [N9] (DOC). I found no first-party statement that window or tab sharing gives *sharper text* than full-screen sharing **(not verified)**; the documented reasons are privacy and audio.
- **Presenter notes on one monitor.** Vendor pages I read do not address this. With Slidev, open play mode in one window and presenter mode in another and share only the first [D3]; or keep notes on a phone through `--remote` [D5].
- **Video mode off for slides.** Zoom's "Optimize for video clip" should be off [N4]; Teams' "Optimize" likewise [N1, N3].
- **Recording.** A recording of a call is a recording of the compressed stream. Slidev can record the slides locally with an optional camera overlay [D4], which avoids the call's encoder (inference).
- **Rehearse from a second device.** Join the call from a phone and from a laptop with the share in a small window. This checks sections 2.1 and 2.2 directly and is worth more than the computed floors.

## 3. Case 3: read alone, no presenter

### 3.1 The "slides as a document" debate

| Position | Source and strength |
|---|---|
| Decks often get "a second life in standalone mode". "If the slides are optimized for the live audience, they may be too sketchy to fully serve the standalone audience"; if written for the standalone reader, "there may be too much text for the live audience". Decks made only for reading often carry "extensive supplementary text" in the notes pane | Farkas (2006) [C1-S20], **REV**, section read |
| Handouts beat slides for large tables and data-dense visuals; the technical report "is superior" to slides for engineering; material can go "on 4 pages of an 11 by 17 inch piece of paper" | Tufte, via Farkas and via Tufte's own notebook page [C1-S19], **ESP**. *The Cognitive Style of PowerPoint* itself **(not read)** |
| A "slideument" tries to be both and "usually fail[s] at both"; the handout "should be a different document, one that's designed for reading and not speaking" | Fowler (2011) [N37], **ESP/BLOG**, crediting Reynolds [C1-S25] |
| A "slidedoc" is a document built in presentation software, "meant to be printed or distributed and read on screen without the accompaniment of a presenter". It needs "full sentences, because they don't have a presenter to fill in the gaps", one idea per page, a headline of 6 to 10 words that states a point, about 100 words on a concise page and up to 250 on a dense one, a table of contents, page numbers and distinct section pages | Duarte, *Slidedocs* (2014) [N35], **ESP** from a vendor. The numbers are Duarte's practice, not measurements |
| "We don't do PowerPoint (or any other slide-oriented) presentations at Amazon." Six-page narrative memos are read silently at the start of the meeting; a great memo "probably should take a week or more" | Bezos, 2017 letter to shareholders [N36], **ESP** (a company's practice) |
| Slides should stand on their own for the message, but not carry every detail | Doumont (2005) [N46], **ESP**, known only from a search snippet and from Farkas **(not verified)** |
| Give handouts "as early as possible"; an article version "is better suited as a handout" than flattened slides because it "can include more in-depth information" | Beamer User Guide [N38], **ESP** inside product documentation, source text read |

**Disagreement worth keeping.** Farkas reports an experiment (Blokzijl and Andeweg, 2005) in which students in a lecture learned more "when extensive, rather than minimal, slide text is used" (via Farkas; original **not read**). This cuts against case 1's sparse-text evidence [C1-S4] and suggests the penalty for text-heavy slides in a talk is not uniform.

### 3.2 What the learning evidence adds

- **Text, not narration, for self-paced reading.** In a learner-paced web lesson of about an hour (111 students), replacing visual text with spoken text gave **lower** retention and transfer, a reverse modality effect [N39] (EXP, abstract). A meta-analysis found the modality effect stronger with system pacing than with learner pacing [N40] (MA; abstract unavailable, result from secondary citations). Case 1's own table records this limit for Mayer's modality principle [C1-S5].
- **Signalling and spatial contiguity still apply.** They do not depend on speech [C1-S5, C1-S8]. For a reader this means labels on the figure, not in a legend, and one visible focus per page (inference).
- **Segmenting was tested with learner control** [C1-S5]. One step per page, turned by the reader, matches the tested condition better than a presenter's click does (inference).
- **Assertion headlines.** The assertion-evidence experiment used narrated slides [C1-S3]. I found **no test of assertion-evidence slides read without narration**. The sentence headline is still the piece of that design that carries the message when the voice is gone, and Duarte's headline rule agrees (ESP).
- **Summary first.** "Bottom line up front" is the U.S. Army writing rule (AR 25-50), known to me from secondary quotations only [N47] **(not verified)**; Minto's pyramid principle makes the same demand **(book not read)**. Duarte puts a table of contents first [N35]. All ESP or NORMA of an organisation; none measured on decks.
- **Slides handed out with a talk.** Students who had slide handouts during a lecture took fewer notes and did as well or better on the test [N41] (EXP ×2, abstract). This is about handouts alongside a talk, not about reading alone.

### 3.3 Does a talk deck fail when read alone, and what are the remedies?

**The claim is expert consensus, not a measured effect.** Farkas, Reynolds, Fowler, Duarte and Tufte agree that it fails; I found no experiment comparing comprehension of a sparse talk deck with a reading version of the same content.

| Remedy | Support | Note |
|---|---|---|
| Separate reading version (slidedoc, handout, article) | **ESP**, unanimous [C1-S20, N35, N37, N38] | Costs a second artefact |
| Speaker notes exported alongside the slides | **REV** as observed practice [C1-S20]; **DOC** for tooling (section 4) | Notes written as cues for the speaker are not prose for a reader (inference) |
| Recorded narration | The modality principle supports narration with graphics under system pacing [C1-S5]; MOOC data favour segments under 6 minutes [N23] (**OBS**) | A recording is system-paced, cannot be skimmed and gives up the advantage of 3.2 (inference) |
| Send nothing but a written summary with key figures | **ESP** [N37, C1-S25] | |

### 3.4 Reading medium and what happens to builds

- **Screen against paper.** Reading from screens gave slightly lower comprehension than paper: g = −0.21 across 54 studies, larger under time pressure and for informational text [N42]; g = −0.25 across 33 studies, −0.32 for expository text [N43] (MA, abstracts). A dense reading deck is expository text, so offer a printable PDF (inference).
- **Laptop.** A reader at 50 to 60 cm with the page filling the window has `R` near 2 to 3, so reading sizes can be far smaller than in cases 1 and 2 (inference from 2.1).
- **Phone.** Apple's guideline sets 17 pt as default and 11 pt as minimum text size on iOS [N18] (vendor NORMA). A 16:9 page fitted to the width of a phone about 390 pt wide (assumption) is scaled to 0.40, so 24 px canvas text renders near 9.6 pt, under the minimum; reaching 11 pt needs 28 px. In landscape the scale is 0.71 and 16 px reaches 11 pt (inference). A slide PDF does not reflow, so a phone reader zooms and pans.
- **Print.** A page printed full-width on A4 landscape maps one canvas pixel to about 1.08 pt, so 14 px prints near 15 pt. Two pages per sheet halve that (inference). Legge and Bigelow place the lower limit of fluent print at an x-height of 1.4 mm at 40 cm [C1-S31]. Dark backgrounds cost ink; I have no source beyond practice.
- **Builds on export differ by tool** (DOC): Slidev exports "one page per slide with clicks animations disabled" unless `--with-clicks` is set [D1]; reveal.js prints fragments "on separate slides by default" [N44]; Keynote has a "Print each stage of builds" option [N45]; Beamer's `handout` option flattens overlays [N38]. That PowerPoint's PDF export drops animations is reported only by third parties **(first-party page not verified)**.
- **Consequence (inference).** A page per click helps when the steps are the content (an algorithm trace) and matches the segmenting evidence. For ordinary bullet reveals it multiplies near-identical pages. A slide whose clicks *replace* content (`v-switch`, ranged `v-click`, Magic Move) cannot be represented by one flattened page; check the exported page, or redraw the steps side by side, which case 1 already prefers for structure [C1-S16].

## 4. What Slidev offers

Facts are stated as the documentation states them. [D1] to [D8] are sli.dev pages; [D9] is the copy bundled with `@slidev/cli` 53.2.0; [D10] is the option text in the installed CLI.

| Feature | What the docs say | Serves |
|---|---|---|
| Presenter mode | Entered from the navigation bar or at `/presenter`. Shows the current slide, notes and next slide. The docs describe two windows, play mode for the audience and presenter mode for the speaker, and "all other opened pages will automatically follow this navigation" [D3]. Headmatter `presenter` defaults to `true` and accepts `'dev'` or `'build'` [D7] | 1, 2 |
| Screen Mirror | Since v0.50.0, the presenter view can display a chosen screen or window, to see what the audience sees [D3] | 1, 2 |
| Click markers in notes | `[click]` at the start of a note line; presenter notes highlight and auto-scroll with the clicks [D8] | 1, 2 |
| Timer | `duration` (default `30min`) and `timer: stopwatch \| countdown`, visible only in presenter mode [D9] | 1, 2 |
| Remote access | `--remote` listens on the public host and enables remote control; with a password, "the presenter mode is private and only accessible by passing the given password" [D6]. `--tunnel` (requires `--remote`) exposes the server through a Cloudflare Quick Tunnel [D5, D10] | 1, 2 |
| Recording | Camera view overlay (draggable, resizable, position persists). Recording dialog offers camera embedded in the slides or separate files. "Powered by RecordRTC and uses the WebRTC API" [D4]. Headmatter `record` defaults to `dev` [D7]. The bundled copy says it saves WebM [D9]; sli.dev does not state the format | 2, 3 |
| Build | `slidev build` produces a static single-page application in `dist`; `--base` for a sub-path; `--out` [D2]. `routerMode: hash` for servers without rewrites [D9] | 3 |
| `--without-notes` | "Exclude speaker notes from the SPA" [D6]; for "sharing the built slides publicly" when you "don't want to include your speaker notes" [D2] | 3 |
| PDF with the build | `download: true` or `--download` adds a PDF download button to the built slides; `download` may also be a URL [D7, D9] | 3 |
| Hosting recipes | GitHub Pages, Netlify, Vercel, Docker [D2, D9]; sli.dev also lists Cloudflare Workers and others [D2] | 3 |
| PDF export | `slidev export`, needs `playwright-chromium`. `--range`, `--dark`, `--with-toc` (PDF outline), `--wait`, `--timeout` [D1, D9] | 3 |
| `--with-clicks` | "By default, Slidev exports one page per slide with clicks animations disabled (except for PPTX formats, which export one slide per click step)." `--with-clicks` exports "pages for every click animation" [D1, D6] | 3 |
| PNG, Markdown | `--format png` gives one image per slide; `--format md` a Markdown file composed of the PNGs [D1] | 3 |
| PPTX | `--format pptx` exports each slide as an image, text not selectable, with presenter notes carried per slide. `--format pptx-editable` rebuilds native shapes; SVG, canvas, iframes, KaTeX, gradients and filters stay pictures; fonts are named, not embedded [D1, D9] | 3 |
| Notes export | `slidev export-notes` creates a PDF with notes, slide titles and slide numbers for slides that have notes; slide previews are not included [D1] | 3 |
| Browser exporter | At `/export` in the dev server: PDF, or images for PPTX or zip. Editable PPTX is CLI only. `browserExporter` defaults to `dev` [D1, D7] | 3 |
| Other export options | `--per-slide` ("works better with global components, but will break cross slide links and TOC in PDF") and `--scale` for image export appear in the CLI help [D10], not on the pages I read | 3 |
| Colour scheme | `colorSchema: auto \| light \| dark`; key `d` toggles dark mode in the viewer [D3, D9] | all |
| Limits stated | Interactive features "may not be available in exported files"; hosting is suggested for interactivity. Animations may be unfinished in a PDF; use `--wait` [D1] | 3 |

**Not found in the docs I read:** a PDF layout with slide and notes on the same page; whether presenter mode or notes are reachable in a hosted build (implied by the `presenter: true` default and by the existence of `--without-notes`, but not stated; inference); whether the recorder captures microphone audio; what a one-page export shows for a slide whose clicks hide or replace elements.

## 5. Recommended defaults by case

Case 1 is taken from the existing research. Sizes are on Slidev's 980×552 canvas, with the fraction of slide height in parentheses.

| Decision | 1. Projected in a room | 2. Shared on a call | 3. Read alone |
|---|---|---|---|
| **Text floor** | Main 24 px (4.4%), code and labels 18 px (3.3%), non-essential 14 px (2.5%); decide with `R` and a back-row test. **Inference** on NORMA/REV | Main 24 px (4.4%), code and labels 20 px (3.6%), nothing essential smaller; regular weight or heavier. **Inference** on REV + OBS; no measurement exists | Body 16 to 18 px (2.9 to 3.3%), fine print 14 px (2.5%) for laptop and print; 24 px or more if phones are a stated medium. **Inference** on REV + vendor NORMA |
| **Background** | Light as initial default. EXP on screens, **inference** for projectors | Light. **EXP** on screens, stronger at small sizes | Light, printable; a dark toggle in the hosted version is harmless. **EXP** + ESP |
| **Text density** | Assertion title, visual body, explanation spoken. **EXP** (package) | Same as case 1; lean on the title to survive lost audio. **EXP** indirect + inference | Full sentences; one idea and one assertion headline per page; roughly 100 words, 250 at most; summary and contents first. **ESP**, with EXP/MA support for text under learner pacing |
| **Animation** | Animate state change only; tracked movement 0.8 to 1.25 s; presenter-paced. **MA** small + EXP indirect | Instant click reveals only; no transitions, no tracked movement; switch share mode for video. **DOC** + inference | None. One page per step where steps are the content; otherwise final state or side-by-side panels. **DOC** + inference |
| **Notes** | Private, in presenter mode | Private, in a second window that is not shared or on a phone via `--remote`; click markers. **DOC** | Readers do not see notes: move the narrative into the page, or ship `export-notes` / PPTX; `--without-notes` if notes are private. **ESP** + DOC |
| **Delivery** | Live from the laptop, full screen; backup PDF | Share the play-mode window or tab; video optimisation off; link or PDF afterwards; optional local recording. **DOC** | Hosted build with `download: true`, or PDF with `--with-toc`; test on a phone. **DOC** + inference |

**Where case 1 rules carry over:** assertion titles, one focus per click, signalling, spatial contiguity, contrast ratios, colour never alone, predict-then-reveal. **Where they do not:** the room-based `R` (replace with window and device geometry), tracked animation (drop on calls), "explanation is spoken" and the sparse-text rule (reverse for case 3), the modality principle (reverses for case 3), and the back-row test (replace with a second-device test or a cold-reader test).

## 6. Checklists an agent can test

### Case 2: video call

| # | Rule | Check on | Strength |
|---:|---|---|---|
| 1 | Main text ≥ 24 px; any code, table cell or label that must be read ≥ 20 px, measured after `zoom`, `Transform` and SVG scaling | slide | inference on REV/OBS |
| 2 | No Thin or Light font weight below 24 px | slide | vendor NORMA [N18], indirect |
| 3 | Text contrast ≥ 4.5:1 by luminance; no meaning carried by hue alone | slide | NORMA [C1-S32]; chroma point is inference from [N11] |
| 4 | Light background by default; a dark deck needs a stated reason | deck | EXP [N12, N13] |
| 5 | No slide `transition`, no `v-motion` path or Magic Move that the argument depends on; reveals use the default instant `v-click` | deck | DOC [N1, N4, N10] + inference |
| 6 | Every animated step also makes sense as two still frames | slide | inference |
| 7 | No text over photographs or gradients | slide | inference, no source |
| 8 | A question for the audience (poll, chat, spoken) is planned at least once per major block | outline | EXP on recorded lectures [N20, N21]; transfer is inference |
| 9 | Slide content keeps clear of where the presenter's video sits if a Teams overlay layout is used | rehearsal | DOC [N3] |
| 10 | Rehearsal on a real call: read the smallest needed text from a phone in landscape and from a laptop with the share at half width | rehearsal | inference; replaces case 1's back-row test |
| 11 | Shared surface is the play-mode window or tab; presenter mode is in an unshared window or on another device | rehearsal | DOC [D3, D5] |
| 12 | Video optimisation is off while slides are shown, and turned on only for a video or demo segment | rehearsal | DOC [N1, N4] |

### Case 3: read alone

| # | Rule | Check on | Strength |
|---:|---|---|---|
| 1 | Every content page has a sentence headline that states its point | slide | ESP [N35]; EXP for narrated slides [C1-S3] |
| 2 | Body text is in full sentences; no bullet depends on words that exist only in the speaker notes | slide + notes | ESP [N35, C1-S20] |
| 3 | The first content page states the conclusion; a contents page and page numbers exist | deck | ESP [N35]; [N47] not verified |
| 4 | Each figure is labelled on the figure and can be understood without the neighbouring page | slide | MA indirect [C1-S5] |
| 5 | Page text is roughly 100 words and at most 250 | slide | ESP [N35], not measured |
| 6 | A cold reader who was not briefed can state each page's point; ask one | test | inference; no source measured this |
| 7 | The export was opened and every page checked: no half-revealed slide, no slide whose final state hides earlier content | exported file | DOC [D1] + inference |
| 8 | `--with-clicks` is used only for slides whose steps are the content | export command | inference from [C1-S5] |
| 9 | Speaker notes are either rewritten into the pages, shipped (`export-notes`, PPTX), or stripped (`--without-notes`); the choice is explicit | build command | DOC [D1, D2] |
| 10 | The PDF has an outline (`--with-toc`) and the hosted build offers the PDF (`download: true`) | build command | DOC [D1, D7] |
| 11 | The file was opened on a phone; if text falls under about 11 pt in landscape, sizes go up or the cover says "best read on a laptop" | device test | vendor NORMA [N18] + inference |
| 12 | Background is light and the pages are legible when printed two to a sheet | print preview | inference |

## 7. Sources

How each was read: **raw** means I read the page or extracted text directly; **summary** means I read it through a fetch tool that returns a model-written digest with quotations, so quoted words were not re-checked against the page; **abstract** means the abstract only, from OpenAlex or Semantic Scholar; **snippet** means a search-result excerpt.

| ID | Source | Read |
|---|---|---|
| N1 | Microsoft Learn, "Fix screen sharing video display lag issue in Teams" (dated 2024-07-08, updated 2026-11-09). [Page](https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/meetings/fix-choppy-video) | Raw, whole page |
| N2 | Aichner, "AI-based video and screen sharing quality optimization in Microsoft Teams meetings", Microsoft Teams Blog, 2021-11-09. [Page](https://techcommunity.microsoft.com/t5/microsoft-teams-blog/ai-based-video-and-screen-sharing-quality-optimization-in/ba-p/2943935) | Summary |
| N3 | Microsoft Support, "Share content in Microsoft Teams meetings". [Page](https://support.microsoft.com/office/share-content-in-microsoft-teams-meetings-fcc2bf59-aecd-4481-8f99-ce55dd836ce8) | Summary |
| N4 | Zoom Support, "Optimizing a shared video in full screen" (KB0068426). [Page](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0068426) | Summary |
| N5 | Zoom Library, "Calculating Bandwidth Usage for Zoom Meetings and Phone" (undated). [Page](https://library.zoom.com/admin-corner/network-management/quality-of-service-and-network-best-practices-explainer/calculating-bandwidth-usage-for-zoom-meetings-and-phone) | Summary |
| N6 | Zoom Meeting SDK for macOS, `ZoomSDKShareScreenSetting` reference. [Page](https://marketplacefront.zoom.us/sdk/custom/macos/interface_zoom_s_d_k_share_screen_setting.html) | Summary; fps values not on the page |
| N7 | Google Workspace Updates, high-quality video and audio in Meet, 2020-04-22. [Post](https://workspaceupdates.googleblog.com/2020/04/high-quality-video-audio-meet.html) | Summary |
| N8 | Google Workspace Updates, 2025-06-04. [Post](https://workspaceupdates.googleblog.com/2025/06/present-content-from-camera-in-google-meet.html) | Summary |
| N9 | Google Meet Help, presenting during a meeting (answer 9308856). [Page](https://support.google.com/meet/answer/9308856?hl=en) | Summary |
| N10 | W3C, *MediaStreamTrack Content Hints*, Working Draft 2025-09-19. [Spec](https://www.w3.org/TR/mst-content-hint/) | Summary of sections 3.2 and 4.3 |
| N11 | IETF RFC 7742, *WebRTC Video Processing and Codec Requirements* (2016). [Text](https://www.rfc-editor.org/rfc/rfc7742.txt) | Raw, sections 3 and 3.2 |
| N12 | Piepenbrock, Mayr and Buchner (2014), *Human Factors* 56(5), 942–951. [DOI](https://doi.org/10.1177/0018720813515509) | Abstract |
| N13 | Buchner and Baumgartner (2007), *Ergonomics*. [DOI](https://doi.org/10.1080/00140130701306413) | Abstract |
| N14 | Dobres, Chahine and Reimer (2017), *Applied Ergonomics*. [DOI](https://doi.org/10.1016/j.apergo.2016.11.001) | Not read; known through N15 |
| N15 | Budiu, "Dark Mode vs. Light Mode: Which Is Better?", Nielsen Norman Group, 2020-02-02. [Article](https://www.nngroup.com/articles/dark-mode/) | Summary |
| N16 | Bababekova, Rosenfield, Hue and Huang (2011), *Optometry and Vision Science*. [DOI](https://doi.org/10.1097/OPX.0b013e3182198792) | Abstract |
| N17 | OSHA, Computer Workstations eTool, Monitors. [Page](https://www.osha.gov/etools/computer-workstations/components/monitors) | Summary |
| N18 | Apple, Human Interface Guidelines, Typography. [Page](https://developer.apple.com/design/human-interface-guidelines/typography) | Raw, size table and legibility text from the page's data file |
| N19 | Risko, Anderson, Sarwal, Engelhardt and Kingstone (2012), *Applied Cognitive Psychology*. [DOI](https://doi.org/10.1002/acp.1814) | Abstract |
| N20 | Szpunar, Khan and Schacter (2013), *PNAS*. [DOI](https://doi.org/10.1073/pnas.1221764110) | Abstract |
| N21 | Chan, Ahn, Szpunar, Assadipour and Gill (2025), *Communications Psychology* 3:54. [DOI](https://doi.org/10.1038/s44271-025-00234-5); [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11965562) | Summary of about 80% of the article |
| N22 | Cao et al. (2021), CHI. [DOI](https://doi.org/10.1145/3411764.3445243) | Abstract |
| N23 | Guo, Kim and Rubin (2014), Learning @ Scale. [DOI](https://doi.org/10.1145/2556325.2566239); [PDF](http://up.csail.mit.edu/other-pubs/las2014-pguo-engagement.pdf) | Raw: findings table, video-length section, limitations |
| N24 | Beege, Schroeder, Heidig, Rey and Schneider (2023), *Educational Research Review*. [DOI](https://doi.org/10.1016/j.edurev.2023.100564) | Abstract |
| N25 | Alemdağ (2022), *Education and Information Technologies*. [DOI](https://doi.org/10.1007/s10639-022-11154-w) | Abstract |
| N26 | Fiorella, Stull, Kuhlmann and Mayer (2019), *Journal of Educational Psychology*. [DOI](https://doi.org/10.1037/edu0000325) | Abstract |
| N27 | Wilson and Korn (2007), *Teaching of Psychology*, [DOI](https://doi.org/10.1080/00986280701291291); Bradbury (2016), *Advances in Physiology Education*, [DOI](https://doi.org/10.1152/advan.00109.2016) | Abstracts |
| N28 | Bunce, Flens and Neiles (2010), *Journal of Chemical Education*. [DOI](https://doi.org/10.1021/ed100409p) | Abstract |
| N29 | Bailenson (2021), *Technology, Mind, and Behavior*. [DOI](https://doi.org/10.1037/tmb0000030) | Abstract |
| N30 | Fauville, Luo, Queiroz, Bailenson and Hancock (2021), *Computers in Human Behavior Reports*. [DOI](https://doi.org/10.1016/j.chbr.2021.100119) | Abstract |
| N31 | Shockley et al. (2021), *Journal of Applied Psychology*. [DOI](https://doi.org/10.1037/apl0000948) | Abstract |
| N32 | Reuter, Lazzara and Leuchter (2025), *Educational Technology Research and Development*. [DOI](https://doi.org/10.1007/s11423-025-10572-0) | Abstract |
| N33, N34 | Not used (Farkas and Tufte are cited as C1-S20 and C1-S19) | |
| N35 | Duarte, *Slidedocs* (free e-book; year 2014 taken from secondary sources). [Publisher page](https://www.duarte.com/resources/books/slidedocs/); [transcript](https://www.slideshare.net/duarte/duarte-slidedocs-15mcafslideshare) | Summary of the first half of the transcript; type-size section not reached |
| N36 | Bezos, 2017 Letter to Shareholders, Amazon. [Page](https://www.aboutamazon.com/news/company-news/2017-letter-to-shareholders) | Summary |
| N37 | Fowler, "Slideument", 2011-12-19. [Page](https://martinfowler.com/bliki/Slideument.html) | Summary |
| N38 | Tantau, Wright and Miletić, *Beamer User Guide*, "Creating Handouts and Lecture Notes". [Source](https://ctan.math.washington.edu/tex-archive/macros/latex/contrib/beamer/doc/beamerug-nonpresentation.tex) | Raw, sections on handout and article modes |
| N39 | Tabbers, Martens and van Merriënboer (2004), *British Journal of Educational Psychology*. [DOI](https://doi.org/10.1348/000709904322848824) | Abstract |
| N40 | Ginns (2005), "Meta-analysis of the modality effect", *Learning and Instruction* 15(4), 313–331. [DOI](https://doi.org/10.1016/j.learninstruc.2005.07.001) | Metadata; pacing result from snippets of citing reviews |
| N41 | Marsh and Sink (2010), *Applied Cognitive Psychology*. [DOI](https://doi.org/10.1002/acp.1579) | Abstract |
| N42 | Delgado, Vargas, Ackerman and Salmerón (2018), *Educational Research Review*. [DOI](https://doi.org/10.1016/j.edurev.2018.09.003) | Abstract |
| N43 | Clinton (2019), *Journal of Research in Reading*. [DOI](https://doi.org/10.1111/1467-9817.12269) | Abstract |
| N44 | reveal.js, PDF Export. [Docs](https://revealjs.com/pdf-export/) | Summary |
| N45 | Apple, Keynote User Guide for Mac, export to other formats. [Page](https://support.apple.com/guide/keynote/export-to-powerpoint-or-another-file-format-tana0d19882a/mac) | Summary |
| N46 | Doumont (2005), "The Cognitive Style of PowerPoint: Slides Are Not All Evil", *Technical Communication* 52(1), 64–70 | Not read; snippet and Farkas |
| N47 | U.S. Army Regulation 25-50, "bottom line up front" | Not read; snippets of secondary quotations |
| D1–D8 | Slidev docs: [exporting](https://sli.dev/guide/exporting) (D1), [hosting](https://sli.dev/guide/hosting) (D2), [user interface](https://sli.dev/guide/ui) (D3), [recording](https://sli.dev/features/recording) (D4), [remote access](https://sli.dev/features/remote-access) (D5), [CLI](https://sli.dev/builtin/cli) (D6), [configuration](https://sli.dev/custom/) (D7), [click markers](https://sli.dev/features/click-marker) (D8) | Summary |
| D9 | Bundled Slidev skill references, `@slidev/cli` 53.2.0: `core-exporting`, `core-cli`, `core-hosting`, `core-headmatter`, `core-animations`, `build-pdf`, `presenter-recording`, `presenter-remote`, `presenter-timer` under `node_modules/@slidev/cli/skills/slidev/references/` of a Slidev project | Raw, whole files |
| D10 | Installed CLI option definitions, `node_modules/@slidev/cli/dist/cli.mjs` in the same project | Raw, option descriptions only |

### Room sources

These identifiers retain the numbering of the room research. For this comparison I revisited the abstract of C1-S31, the standalone-use section of C1-S20 and a summary of C1-S19.

| ID | Source |
|---|---|
| C1-S3 | Garner and Alley (2013), [How the Design of Presentation Slides Affects Audience Comprehension: A Case for the Assertion–Evidence Approach](https://writing.engr.psu.edu/ae_comprehension.pdf), *International Journal of Engineering Education* 29(6), 1564–1579. |
| C1-S4 | Wecker (2012), [Slide presentations as speech suppressors: When and why learners miss oral information](https://doi.org/10.1016/j.compedu.2012.01.013), *Computers & Education* 59(2), 260–273. |
| C1-S5 | Mayer (2023), [Research-Based Principles for Designing Multimedia Instruction](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf), *In Their Own Words*, APA Division 2. |
| C1-S8 | Alpizar, Adesope and Wong (2020), [A Meta-Analysis of Signaling Principle in Multimedia Learning Environments](https://eric.ed.gov/?id=EJ1269127), *Educational Technology Research and Development*. |
| C1-S15 | Berney and Bétrancourt (2016), [Does animation enhance learning? A meta-analysis](https://doi.org/10.1016/j.compedu.2016.06.005), *Computers & Education* 101, 150–167. |
| C1-S16 | Ploetzner, Berney and Bétrancourt (2021), [When learning from animations is more successful than learning from static pictures: learning the specifics of change](https://doi.org/10.1007/s11251-021-09541-w), *Instructional Science* 49, 497–514. |
| C1-S19 | Tufte (2005), [PowerPoint Does Rocket Science–and Better Techniques for Technical Reports](https://www.edwardtufte.com/notebook/powerpoint-does-rocket-science-and-better-techniques-for-technical-reports/), Edward Tufte’s notebook. |
| C1-S20 | Farkas (2006), [Toward a better understanding of PowerPoint deck design](https://www.benjamins.com/catalog/idj.14.2.08far), *Information Design Journal* 14(2), 162–171. |
| C1-S25 | Reynolds, [Design Tips](https://www.garrreynolds.com/design-tips) (undated), and *Presentation Zen* (2007), New Riders. |
| C1-S28 | Slidev contributors, [Animations](https://sli.dev/guide/animations), [Line Highlighting](https://sli.dev/features/line-highlighting), [Shiki Magic Move](https://sli.dev/features/shiki-magic-move) and [Canvas Size](https://sli.dev/features/canvas-size), Slidev documentation (accessed 2026). |
| C1-S31 | Legge and Bigelow (2011), [Does print size matter for reading? A review of findings from vision science and typography](https://doi.org/10.1167/11.5.8), *Journal of Vision* 11(5), article 8. |
| C1-S32 | W3C (2023), [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), criteria 1.4.1, 1.4.3, 1.4.6 and 1.4.11. |
| C1-S33 | Piepenbrock et al. (2013), [Positive display polarity is advantageous for both younger and older adults](https://doi.org/10.1080/00140139.2013.790485), *Ergonomics* 56(7), 1116–1124. |

Weak sources consulted and not relied on: practitioner posts on webinar font sizes and slide pacing, university help-desk pages on Zoom's side-by-side mode, Zoom and Microsoft community forum threads.

## 8. Gaps and unverified items

- **No legibility measurement for screen sharing.** The floors in 2.1 and in the table are computed from print-reading thresholds, assumed screen sizes, assumed distances and an assumed x-height of 0.5 em. A direct test (share a size ladder on each platform, read it on a phone and a small window, under a throttled connection) would replace all of it.
- **No frame-rate or bitrate numbers from vendors** for default screen sharing, and no first-party figure for audio-to-screen delay. Zoom's selectable fps values and its official settings page were not found. Which codec, chroma format and content hint Zoom, Meet and Teams use is not verified; RFC 7742 describes the WebRTC baseline, not these products.
- **Overlays.** No first-party description of where viewer-side thumbnails sit over shared content in Zoom or Meet. The Teams page contains the sentence "Linux isn't currently supported" in its sharing section; I did not verify which client or feature it scopes, which matters if the presenter shares from Linux.
- **Dark backgrounds under compression, thin strokes under compression, text over images:** no source either way.
- **Live calls.** Every attention experiment cited used recorded lectures or classrooms. No randomised study of polls or chat prompts in a live video call was found. One live-against-video comparison (Varao-Sousa and Kingstone, 2015) and one on mind wandering by lecture format (Wammes and Smilek, 2017) are known from snippets only and are not used.
- **Read-alone decks.** No experiment compares a talk deck with a reading version, or tests assertion-evidence slides without narration. Duarte's word counts and page counts are house practice. Blokzijl and Andeweg (2005), Doumont (2005), Ginns (2005) beyond metadata, Dobres et al. (2017), Tufte's essay, Minto's book, AR 25-50 and ISO 9241-303 were **not read**.
- **Slidev.** Statements come from model-written digests of sli.dev plus the bundled copy read directly. The two disagree on the default `exportFilename` (`slidev-exported` on sli.dev's configuration page, `slides` in the bundled example), so check before relying on output names. Whether a hosted build exposes notes through presenter mode, what the single-page export shows for ranged or switched clicks, and whether recording captures audio need a test on a real deck.
- **PowerPoint and Google Slides export behaviour** for animations was not confirmed from first-party pages.
- **Scope.** Searches were targeted, not systematic. Accessibility for screen-reader users, captions and non-native listeners was not researched and affects cases 2 and 3.
