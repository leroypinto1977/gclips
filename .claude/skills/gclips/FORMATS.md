# Formats: one clip, many pages

The team posts each clip on many Instagram pages, and every page has its own
format. A format is a fixed, numbered look. The same clip comes out in format 3
on the page that posts format 3, and in format 8 on the page that posts
format 8. The edit, the words and their timing never change. The format sets:

- **Layout:** a 4:5 picture, a rounded card, full-bleed, the whole shot on
  black, or the whole shot over a blurred copy of itself. Formats 31–56 add a
  photo band, a square, a lower 4:5 picture, landscape 16:9, 4:3, and a rounded
  landscape card on a colour.
- **Caption fonts:** formats 1–30 use the eight styles in the bank
  (`remotion/styles.ts`). Formats 31–56 use the styles rebuilt from the
  reference pages, in free Google fonts matched to them.
- **Colour grade:** none, black and white, warm, cool, moody or sepia.
- **Accent colour:** for the motion graphics, the progress bar and title pills.
- **Title:** which hook the page's headline uses (question, claim, number,
  callout, warning, or no title), and how it is drawn (plain, white box, accent pill).
- **Keywords:** in the style's own colour or in the accent.
- **Graphics:** how many of the clip's graphics it keeps (none, the first one,
  or all).
- **Progress bar:** a thin accent line across the top that fills as the reel
  plays.
- **Track:** the clip's own track or one of its two alternatives.

## Why the title and track vary, not only the look

Instagram (2024, extended April 2026), Facebook and YouTube Shorts (October
2026) cut the reach of reposted or near-duplicate videos. All three say that
template or cosmetic changes alone do not make a video original. What counts
is different text, a different angle and something added. So formats differ
in what the title says (a question on one page, a claim on another, a number
on a third) and in the track, as well as in fonts, layout and grade. Space
posts of one clip out across pages, not all in the same hour.

## Asking for formats

- "Take this YouTube video and give me 10 reels in formats 1, 2, 3, 4 and 8."
- `/gclips <link> 10 formats 1,2,3,4,8`
- Ranges work: `formats 1-10`. So does `formats all`.

Run the normal workflow (prep, score, cut, captions). In each clip's
captions.json, also write:

- **`titles`**: the clip's headline in each hook. A headline stops the scroll:
  it opens a gap the clip closes or pokes a nerve the viewer has, and is never
  a line the speaker says. English, six to nine words, true to the clip, no
  numbers or names it does not give, no "comment / tag / share" bait:
  - `question`: a curiosity gap, e.g. "Why rich dads are never home"
  - `claim`: contrarian, arguable, e.g. "Your kids don't need your money"
  - `number`: leads with a number the speaker says, e.g. "His daughter paid
    $20 for one hour". Leave it out if there is none.
  - `callout`: speaks to someone who sees themselves, e.g. "Every busy father
    needs to hear this"
  - `warning`: stakes or loss, e.g. "You're losing the one thing money can't buy"
- **`bgmAlts`**: two more tracks from the BGM bank that fit the clip as well as
  its `bgm` does. Never reuse one clip's main track as another clip's alternative.

Then:

```bash
caffeinate -i npm run autoclip -- render <id> --formats 1,2,3,4,8
```

Every reel goes out in every listed format, into one folder per format,
ready to hand to that page:
`~/gclips/<id>/final/F01-clean/`, `F02-pulse/`, … each holding
`planned-01-….mp4`, `planned-02-….mp4` and so on. `--reels 1,3` limits the run to
some reels. `preview --formats …` builds editable HyperFrames projects instead,
and `export` renders them into the same folders.

Each layout's picture is rendered once per clip and shared by every format
that uses it. After that, a format costs about one HyperFrames pass per reel
(30–60 s).

## The catalogue

[formats.jpg](formats.jpg) shows one frame of every format, numbered, from one
clip. Hand it to the team when they assign pages.

| # | Name | Layout | Fonts | Grade | Accent | Title | Keywords | Graphics | Progress | Track |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | clean | 4:5 picture | Montserrat + Playfair italic (`minimal`) | none | lime | none | style | light | no | bgm |
| 2 | pulse | full-bleed | Montserrat bold bursts (`kinetic`) | moody | amber | none | accent | full | yes | alt 1 |
| 3 | headline | 4:5 picture | Montserrat bold bursts (`kinetic`) | none | coral | question, box | style | light | no | alt 2 |
| 4 | paper | rounded card | Clausten + Europa Grotesk (`clausten`) | warm | white | warning, plain | style | light | no | bgm |
| 5 | cinema | whole shot on black | Times italic + Krisha (`noteworthy`) | moody | amber | claim, plain | style | none | no | alt 1 |
| 6 | noir | full-bleed | Gunterz (`gunterz`) | mono | amber | none | style | light | no | alt 2 |
| 7 | soft | 4:5 picture | Kind Avenue (`kindavenue`) | warm | coral | callout, plain | style | light | no | bgm |
| 8 | fire | 4:5 picture | Bebas Neue + Script MT (`bebas`) | moody | amber | none | style | full | yes | alt 1 |
| 9 | signature | rounded card | Autography + Europa Grotesk (`autography`) | cool | white | claim, pill | style | light | no | alt 2 |
| 10 | spotlight | full-bleed | Montserrat + Playfair italic (`minimal`) | moody | cyan | none | accent | full | no | bgm |
| 11 | editorial | whole shot on black | Clausten + Europa Grotesk (`clausten`) | cool | cyan | question, plain | style | light | no | alt 1 |
| 12 | bold | full-bleed | Montserrat bold bursts (`kinetic`) | cool | violet | number, pill | accent | light | no | alt 2 |
| 13 | monocard | rounded card | Montserrat + Playfair italic (`minimal`) | mono | white | warning, box | style | none | no | bgm |
| 14 | blurfit | whole shot on blur | Bebas Neue + Script MT (`bebas`) | none | coral | question, plain | style | light | no | alt 1 |
| 15 | teal | 4:5 picture | Times italic + Krisha (`noteworthy`) | cool | cyan | number, box | style | light | yes | alt 2 |
| 16 | gold | 4:5 picture | Gunterz (`gunterz`) | warm | amber | claim, plain | style | full | no | bgm |
| 17 | night | whole shot on blur | Montserrat bold bursts (`kinetic`) | moody | violet | none | accent | light | yes | alt 1 |
| 18 | quiet | whole shot on black | Montserrat + Playfair italic (`minimal`) | none | white | callout, plain | style | none | no | alt 2 |
| 19 | ember | rounded card | Bebas Neue + Script MT (`bebas`) | warm | coral | number, pill | style | light | no | bgm |
| 20 | frost | full-bleed | Clausten + Europa Grotesk (`clausten`) | cool | white | callout, box | style | light | no | alt 1 |
| 21 | ink | 4:5 picture | Autography + Europa Grotesk (`autography`) | mono | white | warning, plain | style | none | no | alt 2 |
| 22 | neon | full-bleed | Gunterz (`gunterz`) | moody | lime | none | accent | full | yes | bgm |
| 23 | velvet | rounded card | Kind Avenue (`kindavenue`) | moody | violet | callout, plain | style | light | no | alt 1 |
| 24 | daylight | whole shot on blur | Times italic + Krisha (`noteworthy`) | warm | amber | claim, box | style | light | no | alt 2 |
| 25 | press | whole shot on black | Montserrat bold bursts (`kinetic`) | mono | white | question, box | style | light | no | bgm |
| 26 | cream | 4:5 picture | Clausten + Europa Grotesk (`clausten`) | none | amber | none | style | light | yes | alt 1 |
| 27 | script | full-bleed | Autography + Europa Grotesk (`autography`) | warm | coral | question, pill | style | light | no | alt 2 |
| 28 | halo | whole shot on blur | Kind Avenue (`kindavenue`) | cool | cyan | warning, plain | style | full | no | bgm |
| 29 | storm | whole shot on black | Gunterz (`gunterz`) | cool | cyan | number, plain | style | full | no | alt 1 |
| 30 | clay | rounded card | Times italic + Krisha (`noteworthy`) | moody | amber | none | accent | light | yes | alt 2 |

Fonts in brackets are the style names. Clausten, Europa Grotesk, Kind Avenue,
Script MT, Krisha, Gunterz and Autography use free stand-ins until those fonts
are installed on the Mac that renders. The render names any stand-ins it used.

No two formats share fonts, layout and grade (a test checks this). Changing a
format changes that page's look for every future clip, so add new formats at
the end (57, 58, …) rather than editing one a page already uses.

## Formats 31–56: rebuilt from reference pages

Each one rebuilds one reference reel the team picked (November 2026): its
layout, caption type, title treatment and grade, set in `src/pages.ts`. They
keep no motion graphics, progress bar or hook card, because the references
have none. Not copied: the pages' logos, handles and end cards, their B-roll
cut-aways (the edit has none to give), and name tags (a clip names no
speaker). Titles in two tiers show the title's `*marked*` closing words big
under the rest (the last two words when nothing is marked). The title-only
formats (44, 47–50) show no captions, like their references.

[formats-pages.jpg](formats-pages.jpg) shows one frame of each, numbered.

| # | Name | Reference | Layout | Captions | Title | Grade |
|---|---|---|---|---|---|---|
| 31 | prediction | figuringout.co Df2Svx1sqMa | photo band | small yellow Montserrat caps on the picture | claim, white condensed caps above | none |
| 32 | townhall | figuringout.co Df2SM70MQwd | landscape | white Montserrat caps, keywords spaced yellow serif | callout, white lower-third bar for 6 s | none |
| 33 | glow | figuringout.co Df2RoSsseWP | full-bleed | Title Case, keywords big neon yellow, lights up word by word | none | none |
| 34 | coach | figuringout.co Df1heposkRb | landscape | white condensed caps | none | none |
| 35 | verdict | figuringout.co DfzvDyfMi7A | whole shot on black | yellow condensed serif caps | warning, red condensed caps above | none |
| 36 | golden | figuringout.co DfzoDLCxDw4 | photo band | white Montserrat caps, keywords serif caps | question, yellow-green condensed caps above | none |
| 37 | needs | figuringout.co DfrzlsdsMqN | photo band | small gold Montserrat caps | number, heavy white caps above | none |
| 38 | duo | figuringout.co Dfrw1RZR8Ix | landscape | yellow condensed serif caps, keywords big white condensed | none | none |
| 39 | fomo | figuringout.co DfriZsgR3HJ | full-bleed | gold condensed serif caps | claim, white bar, keywords red | none |
| 40 | studio | figuringout.co DfpdAJ8MxjR | landscape | small outlined yellow condensed serif caps | none | none |
| 41 | film | kennet_alphy DfZ58ozBmyW | 4:3 | italic serif, keywords big red condensed caps | none | warm |
| 42 | whisper | thegoatmedia.co Dd86sBRJxQf | full-bleed | small bold white, keywords in script | none | none |
| 43 | letters | kennet_alphy DQ_70EBgaKR | full-bleed | serif subtitles, keywords in script | none | none |
| 44 | reflect | kennet.reflects Df1Zgu6ObRz | landscape | none | question, script over orange condensed caps, bottom right | sepia |
| 45 | books | beingscenius Cq2xNQwJ42E | full-bleed | outlined Montserrat caps, keywords in rotating colours | none | none |
| 46 | revenge | gokul_srinivasan DOqgYHVkj_- | full-bleed | rounded heavy sans, orange over cream | none | none |
| 47 | verse | kennetverse Df1Zf5QSxAJ | lower 4:5 picture | none | claim, white caps with italic serif keywords, above | none |
| 48 | signs | kennet.decodes De_M7wNCQL- | square | none | number, small sans over big red serif caps | mono |
| 49 | evolve | kennet_evolve Df1ZjGGSDkq | lower 4:5 picture | none | question, white caps over yellow script, on the picture | moody |
| 50 | grow | kennet.vlogs DddaVa4SN9C | full-bleed | none | warning, yellow script over yellow heavy caps | mono |
| 51 | screen | kennet_clips DbAP8DTJazW | full-bleed | bold white, keywords italic serif | none | none |
| 52 | values | alfredjoshua_official DfuNYXgz6QI | 4:3 | small yellow caps, keywords huge yellow condensed | none | none |
| 53 | notes | alfredjoshua_official DeCAAbIzRT- | full-bleed | yellow handwriting subtitles, keywords bold italic | none | none |
| 54 | diary | alfredjoshua_official DdoZQznpV8o | full-bleed | lighter yellow handwriting subtitles, lower | none | none |
| 55 | drive | alfredjoshua_official Ddq9wlhzJog | rounded landscape card on dark green | subtitles in black boxes | callout, serif caps, keywords red | none |
| 56 | mastermind | alfredjoshua_official DbvSpjDJNW6 | full-bleed | small bold white, keywords caps on a red box | none | none |
