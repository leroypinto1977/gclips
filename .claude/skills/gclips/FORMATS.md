# Formats: one clip, many pages

The team posts each clip on many Instagram pages, and every page has its own
format. A format is a fixed, numbered look. The same clip comes out in format 3
on the page that posts format 3, and in format 8 on the page that posts
format 8. The edit, the words and their timing never change. The format sets:

- **Layout:** a 4:5 picture, a rounded card, full-bleed, the whole shot on
  black, or the whole shot over a blurred copy of itself.
- **Caption fonts:** always one of the eight styles in the bank
  (`remotion/styles.ts`). No other fonts.
- **Colour grade:** none, black and white, warm, cool or moody.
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
the end (31, 32, …) rather than editing one a page already uses.
