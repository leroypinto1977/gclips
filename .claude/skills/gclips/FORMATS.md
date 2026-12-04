# Formats: one clip, many pages

The team posts each clip on many Instagram pages, and every page has its own
format. A format is a fixed, numbered look. The same clip comes out in format 3
on the page that posts format 3, and in format 8 on the page that posts
format 8. The edit, the words and their timing never change. The format sets:

- **Layout:** a 4:5 picture, a rounded card, full-bleed, the whole shot on
  black, or the whole shot over a blurred copy of itself. Formats 31–57 add a
  photo band, a square, a lower 4:5 picture, landscape 16:9, 4:3, and a rounded
  landscape card on a colour.
- **Caption fonts:** formats 1–30 use the eight styles in the bank
  (`remotion/styles.ts`). Formats 31–57 use the styles rebuilt from the
  reference pages, in free Google fonts matched to them.
- **Colour grade:** none, black and white, warm, cool, moody or sepia.
- **Accent colour:** for the motion graphics, the progress bar and title pills.
- **Title:** every format opens on one for its first 2 seconds, then the
  English captions take over: a 5–8 word line that
  sums up the reel. The format picks which of its five wordings (question,
  claim, number, callout, warning) and how it is drawn (plain, white box, accent
  pill, or the page's own fonts).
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

- **`titles`**: the reel's title, a short line of five to eight words that sums
  up the whole reel, the gist of what is being talked about. Never a line the
  speaker says, no teaser the reel does not answer, no numbers or names it does
  not give, no "watch this" or "comment / tag / share" bait. Written five ways
  so pages posting one clip differ; mark the closing run with `*asterisks*`:
  - `question`: the gist as a question, e.g. "Why a kid paid for *his dad's time*"
  - `claim`: the gist as a statement, e.g. "Your kids want *your time, not money*"
  - `number`: the gist led by a number the speaker says, e.g. "A $20 piggy bank
    for *one hour with dad*". Leave it out if there is none.
  - `callout`: the gist through who it is about, e.g. "A busy dad learns what
    his *daughter really wants*"
  - `warning`: the gist as the stakes, e.g. "Busy parents are missing *their
    kids' childhood*"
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
| 1 | clean | 4:5 picture | Montserrat + Playfair italic (`minimal`) | none | lime | claim, plain | style | light | no | bgm |
| 2 | pulse | full-bleed | Montserrat bold bursts (`kinetic`) | moody | amber | warning, pill | accent | full | yes | alt 1 |
| 3 | headline | 4:5 picture | Montserrat bold bursts (`kinetic`) | none | coral | question, box | style | light | no | alt 2 |
| 4 | paper | rounded card | Clausten + Europa Grotesk (`clausten`) | warm | white | warning, plain | style | light | no | bgm |
| 5 | cinema | whole shot on black | Times italic + Krisha (`noteworthy`) | moody | amber | claim, plain | style | none | no | alt 1 |
| 6 | noir | full-bleed | Gunterz (`gunterz`) | mono | amber | number, box | style | light | no | alt 2 |
| 7 | soft | 4:5 picture | Kind Avenue (`kindavenue`) | warm | coral | callout, plain | style | light | no | bgm |
| 8 | fire | 4:5 picture | Bebas Neue + Script MT (`bebas`) | moody | amber | question, plain | style | full | yes | alt 1 |
| 9 | signature | rounded card | Autography + Europa Grotesk (`autography`) | cool | white | claim, pill | style | light | no | alt 2 |
| 10 | spotlight | full-bleed | Montserrat + Playfair italic (`minimal`) | moody | cyan | warning, pill | accent | full | no | bgm |
| 11 | editorial | whole shot on black | Clausten + Europa Grotesk (`clausten`) | cool | cyan | question, plain | style | light | no | alt 1 |
| 12 | bold | full-bleed | Montserrat bold bursts (`kinetic`) | cool | violet | number, pill | accent | light | no | alt 2 |
| 13 | monocard | rounded card | Montserrat + Playfair italic (`minimal`) | mono | white | warning, box | style | none | no | bgm |
| 14 | blurfit | whole shot on blur | Bebas Neue + Script MT (`bebas`) | none | coral | question, plain | style | light | no | alt 1 |
| 15 | teal | 4:5 picture | Times italic + Krisha (`noteworthy`) | cool | cyan | number, box | style | light | yes | alt 2 |
| 16 | gold | 4:5 picture | Gunterz (`gunterz`) | warm | amber | claim, plain | style | full | no | bgm |
| 17 | night | whole shot on blur | Montserrat bold bursts (`kinetic`) | moody | violet | warning, box | accent | light | yes | alt 1 |
| 18 | quiet | whole shot on black | Montserrat + Playfair italic (`minimal`) | none | white | callout, plain | style | none | no | alt 2 |
| 19 | ember | rounded card | Bebas Neue + Script MT (`bebas`) | warm | coral | number, pill | style | light | no | bgm |
| 20 | frost | full-bleed | Clausten + Europa Grotesk (`clausten`) | cool | white | callout, box | style | light | no | alt 1 |
| 21 | ink | 4:5 picture | Autography + Europa Grotesk (`autography`) | mono | white | warning, plain | style | none | no | alt 2 |
| 22 | neon | full-bleed | Gunterz (`gunterz`) | moody | lime | question, plain | accent | full | yes | bgm |
| 23 | velvet | rounded card | Kind Avenue (`kindavenue`) | moody | violet | callout, plain | style | light | no | alt 1 |
| 24 | daylight | whole shot on blur | Times italic + Krisha (`noteworthy`) | warm | amber | claim, box | style | light | no | alt 2 |
| 25 | press | whole shot on black | Montserrat bold bursts (`kinetic`) | mono | white | question, box | style | light | no | bgm |
| 26 | cream | 4:5 picture | Clausten + Europa Grotesk (`clausten`) | none | amber | callout, box | style | light | yes | alt 1 |
| 27 | script | full-bleed | Autography + Europa Grotesk (`autography`) | warm | coral | question, pill | style | light | no | alt 2 |
| 28 | halo | whole shot on blur | Kind Avenue (`kindavenue`) | cool | cyan | warning, plain | style | full | no | bgm |
| 29 | storm | whole shot on black | Gunterz (`gunterz`) | cool | cyan | number, plain | style | full | no | alt 1 |
| 30 | clay | rounded card | Times italic + Krisha (`noteworthy`) | moody | amber | claim, pill | accent | light | yes | alt 2 |

Fonts in brackets are the style names. Clausten, Europa Grotesk, Kind Avenue,
Script MT, Krisha, Gunterz and Autography use free stand-ins until those fonts
are installed on the Mac that renders. The render names any stand-ins it used.

No two formats share fonts, layout and grade (a test checks this). Changing a
format changes that page's look for every future clip, so add new formats at
the end (57, 58, …) rather than editing one a page already uses.

## Formats 31–57: rebuilt from reference pages

Each one rebuilds one reference reel the team picked (November 2026): its
layout, caption type, title treatment and grade, set in `src/pages.ts`. They
keep no motion graphics, progress bar or hook card, because the references
have none. Not copied: the pages' logos, handles and end cards, their B-roll
cut-aways (the edit has none to give), and name tags (a clip names no
speaker). Fonts, sizes, colours and positions were measured from each
reference; where a page's font is not free (Gilroy, Krisha, Berlin Sans,
Autography, the condensed Didones) the closest free font stands in. All export
as 1080×1920 reels: the landscape and 4:3 designs sit whole in the middle on
the page's background. Format 57 is the team's own ad layout (the goat-ad-editor
skill): its title is a title bar held for the whole reel, so its captions start at
once, and no text is ever drawn on the picture. Every one shows a title: where the reference had none,
it is set in the page's own fonts, at the top of a full-frame picture or in
the band above a landscape one. Titles in two tiers show the title's `*marked*` closing words big
under the rest (the last two words when nothing is marked). The title-only
formats (44, 47–50) show no captions, like their references.

Formats 37, 39, 40, 42, 44–50, 52–54 and 56 were restyled (November 20, 2026)
with the team's font pairings (a primary font for lead words and titles, a
secondary script for keywords; see `PAIR` in `remotion/styles.ts`) in the
team's palette (#9B2D28, #FFFDF8, #C69F64, #FFFF00, #FFA500, #D97724). Their
real font files load from `~/gclips/fonts` (Europa Grotesk SH, Clausten,
Autography, Palisade, Priestacy, Roundhand) and the Mac's font folders (SF Pro).

[formats-pages.jpg](formats-pages.jpg) shows one frame of each, numbered (before that restyle).

| # | Name | Reference | Layout | Captions | Title | Grade |
|---|---|---|---|---|---|---|
| 31 | prediction | figuringout.co Df2Svx1sqMa | rounded photo band | Montserrat 800 caps, lime, cut in | claim, Anton, two balanced lines above | none |
| 32 | townhall | figuringout.co Df2SM70MQwd | landscape | Outfit 500 caps (for Gilroy); emphasis phrases in Times Bold (Tinos) yellow, letters closing up | callout, Montserrat 800 caps on a white box, in the band above | none |
| 33 | glow | figuringout.co Df2RoSsseWP | 4:5 picture | Bricolage Grotesque Title Case, words fade in from grey; keywords huge neon yellow, brightening | question, Bricolage white over neon yellow, above the picture | none |
| 34 | coach | figuringout.co Df1heposkRb | landscape | Bebas Neue caps with a hard drop shadow, cut in | claim, Bebas Neue caps in the band above | none |
| 35 | verdict | figuringout.co DfzvDyfMi7A | whole shot, low on black | condensed Didone caps (Playfair squeezed) yellow; keywords white on a red box that wipes in | warning, Anton red above | none |
| 36 | golden | figuringout.co DfzoDLCxDw4 | rounded photo band | Montserrat 800 caps; keyword lines typed in Times Bold (Tinos) beside the speaker | question, Bebas Neue lime above | none |
| 37 | needs | figuringout.co DfrzlsdsMqN | taller photo band | Poppins 700 caps orange (team pairing), keywords Roundhand yellow, cut in | number, Roboto Condensed 900, two tight lines above | none |
| 38 | duo | figuringout.co Dfrw1RZR8Ix | landscape | Bebas Neue big white caps, keywords lowercase Playfair yellow with an orange glow | warning, Bebas Neue caps over Playfair yellow, in the band above | none |
| 39 | fomo | figuringout.co DfriZsgR3HJ | full-bleed | Europa Grotesk SH caps orange, keywords Autography yellow, cut in | claim, Europa caps on a cream bar, keywords Autography in palette red | none |
| 40 | studio | figuringout.co DfpdAJ8MxjR | landscape | SF Pro caps cream in the band below the picture, keywords Palisade orange, 1–3 words cut in | callout, SF Pro caps over Palisade yellow, in the band above | none |
| 41 | film | kennet_alphy DfZ58ozBmyW | 4:3 | Times Italic lead over Krisha caps (Anton stand-in) yellow; lines with no keyword in Noteworthy; typed on, left of the speaker | question, Times Italic over Krisha (Anton) caps yellow, in the band above | warm |
| 42 | whisper | thegoatmedia.co Dd86sBRJxQf | full-bleed | Inter 800 cream, keywords Priestacy tan, word by word | claim, Inter 800 over Priestacy tan, top | none |
| 43 | letters | kennet_alphy DQ_70EBgaKR | full-bleed | Times (Tinos) subtitles, keywords in Pinyon Script, line fades in | warning, Times (Tinos) over Pinyon Script, top | none |
| 44 | reflect | kennet.reflects Df1Zgu6ObRz | landscape | none | question, Clausten cream over Autography yellow, bottom right | sepia |
| 45 | books | beingscenius Cq2xNQwJ42E | full-bleed | Europa Grotesk SH caps outlined, two rows; keywords Roundhand; two colours only, the phrase being said turns yellow and grows | number, Europa caps over Roundhand yellow, top | none |
| 46 | revenge | gokul_srinivasan DOqgYHVkj_- | full-bleed | Poppins, smaller, row 1 orange, row 2 cream, keywords Palisade yellow | callout, Poppins cream over Palisade orange, top | none |
| 47 | verse | kennetverse Df1Zf5QSxAJ | lower 4:5 picture | none | claim, Poppins caps cream with Autography tan keywords, above | none |
| 48 | signs | kennet.decodes De_M7wNCQL- | square | none | number, Inter over big Palisade orange, fitted to one line | mono |
| 49 | evolve | kennet_evolve Df1ZjGGSDkq | lower 4:5 picture | none | question, Inter 900 caps over Roundhand yellow, on the picture | moody |
| 50 | grow | kennet.vlogs DddaVa4SN9C | full-bleed | none | warning, Priestacy cream over Europa Grotesk SH caps orange | mono |
| 51 | screen | kennet_clips DbAP8DTJazW | full-bleed | Inter 800 cream, keywords Playfair Italic on their own row, cut in | question, Inter 800 over Playfair Italic, top | none |
| 52 | values | alfredjoshua_official DfuNYXgz6QI | 4:3 | SF Pro cream typed on, centred in the band below the picture; keywords Autography yellow | warning, SF Pro over Autography orange, in the band above | none |
| 53 | notes | alfredjoshua_official DeCAAbIzRT- | full-bleed | Clausten yellow subtitles, keywords Priestacy cream | claim, Clausten cream over Priestacy yellow, top | none |
| 54 | diary | alfredjoshua_official DdoZQznpV8o | full-bleed | Clausten cream subtitles, keywords Roundhand burnt orange | question, Clausten over Roundhand burnt orange, top | none |
| 55 | drive | alfredjoshua_official Ddq9wlhzJog | rounded landscape card on near-black green | Plus Jakarta Sans sage in a background-coloured notch; keyword lines in caps | callout, Times (Tinos) caps, keywords red, in the band above the card | none |
| 56 | mastermind | alfredjoshua_official DbvSpjDJNW6 | full-bleed | SF Pro word by word; keywords Priestacy on a fixed palette-red box that wipes in | number, SF Pro over Priestacy tan, top | none |
| 57 | goatad | the team's own ad B3846 (goat-ad-editor skill) | 1080×832 window from y 547 on black | SF Pro Light 55 white, centred in the black under the window, cut in; keywords SF Pro Bold 118 white, hidden until said, then blur in from grey (0.2 s) | question, SF Pro Bold 51 left-aligned at x 67 above the window, closing words red #C30102, held the whole reel | none |
