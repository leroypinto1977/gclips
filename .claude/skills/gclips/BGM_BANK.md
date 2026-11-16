# BGM bank

Music comes **only** from the team's bank, a Google Sheet:
https://docs.google.com/spreadsheets/d/13c1EZmrzuWXTGa8_yGb_K1BHWB0Co6Bgv_B0VESPR5s

The sheet is the source of truth and `captions` reads it live every run, so a
row added there is usable at once. The table at the end of this file is a
snapshot (taken 2026-11-16, 545 rows with a YouTube link) so you
can reason about the bank before a run; when they differ, the sheet wins.
Columns: row number (what `bgm` refers to), name, emotions, character, film.

## How to choose

1. **Feel the clip first, then search the bank.** What should the viewer feel
   at the payoff? Name it in one word before looking at tracks.
2. **Map that feeling to the sheet's emotions:**

   | The clip is… | Sheet emotion | Character | `energy` |
   |---|---|---|---|
   | an emotional story: loss, parents, regret, sacrifice | sad, loss | general, family, pain | low |
   | about love, relationships, care, giving | love, refreshness, feel good | love, general | low or mid |
   | a hard truth, a hot take, a warning | thiller | storytelling, villain, general | mid |
   | motivation, discipline, growth, comeback | motivation, victory | hero, storytelling | mid or high |
   | money, success, power, a big number | mass, victory | hero, general | high |
   | calm practical advice, a life lesson | refreshness, feel good, happy | general | low or mid |
   | funny | comedy | comedian | mid |

3. **Instrumental only.** Prefer names that say BGM, theme, instrumental, cues
   or ost. A track with singing fights the speaker; `render` checks the chosen
   stretch for vocals and refuses a track that sings throughout.
4. **Energy picks the stretch, not the track.** `energy` in captions.json
   tells `render` which part of the track to use: low takes a quiet passage,
   high takes the drop. A mass track at low energy can sit under calm advice;
   a calm track will never become hype.
5. **One track per clip in a video.** Never reuse a track within one video,
   and vary across videos from the same podcast.
6. **When in doubt, quieter.** Music that is too big for the words is worse
   than music that is slightly too small.

## Known problems in the sheet

- Rows 182 and 379 ("Insecurities") both link to the same YouTube video,
  which is no longer available. Do not pick them until the link is replaced.
- A few rows have no YouTube link (a file name or a bare title); they are not
  in the table and cannot be used.
- Film BGMs can draw Instagram copyright claims; that risk sits with the bank.

## Snapshot

| Row | Name | Emotions | Character | Film |
|---|---|---|---|---|
| 4 | Petta Church Fight | mass, victory | hero | Petta |
| 5 | Petta- Theme | mass, victory | hero | Petta |
| 6 | Petta- Kaali Theme | mass, victory | hero | Petta |
| 7 | Petta- villan | mass, victory | villain | Petta |
| 8 | 3 Fight Scene | mass, victory | hero | 3 |
| 9 | Vikram- Sandhanam | mass, victory | general | Vikram |
| 10 | Vikram- Squad | mass, victory | hero | Vikram |
| 11 | Kaththi- Villain Theme | mass, victory | villain | Kaththi |
| 12 | Kaththi Theme | mass, victory | hero | Kaththi |
| 13 | Kaththi- coin fight | mass, victory | general | Kaththi |
| 14 | Kaththi Selfie Pulla | happy | heroine | Kaththi |
| 15 | Leo Ratata | mass |  | Leo |
| 16 | Mahaan naan naan | mass, victory | hero | Mahaan |
| 17 | Jailer- Muthuvel Pandian | mass, victory | general | Jailer |
| 18 | peter first  punch | mass, victory | hero | Maan Karate |
| 19 | Jailer Announcement | mass, victory | general | Jailer |
| 20 | Mayakkam Enna | happy, victory | general | Mayakkam Enna |
| 21 | Mayakkam Enna | sad, loss | general | Mayakkam Enna |
| 22 | Thuppaki Bgm | mass | hero | Thuppaki |
| 23 | Kaaki Sattai mission | mass | hero | Kakki Sattai |
| 24 | Jailer- Drill Theme | mass, victory | hero | Jailer |
| 25 | JAILER - Mathew | mass, victory | general | Jailer |
| 26 | Bigil rayapan | mass | hero | Bigil |
| 27 | Doctor theme | mass | hero | Doctor |
| 28 | pilot officer | mass, victory | general | Soorai pottru |
| 29 | Kotha theme | mass | hero | KIng of Kotha |
| 30 | Thani oruvan | mass | villain | Thani Oruvan |
| 31 | Devara | mass, victory | hero | Devara |
| 32 | VIda muyarchi | mass, victory | hero | Vidaamuyarchi |
| 33 | Soulmates Unite | sad, happy | general | Thiruchitrambalam |
| 34 | NGK | mass | hero | NGK |
| 35 | Jersey | victory, happy | hero | Jersey |
| 36 | Mankatha | victory, mass | hero | Mankatha |
| 37 | Beast Emotional | sad, loss | general | Beast |
| 38 | Uttama Villain | happy, sad | general | Uttama Villain |
| 39 | Gilli love bgm | loss, sad | general | Ghilli |
| 40 | Nerkonda paaravai | sad | general | Nerkonda paaravai |
| 41 | VIP sad bgm | sad, loss | general | VIP |
| 42 | Irava Pagala Veila ennai ondrum seiyathadi | sad | general | Irava Pagala Veila ennai ondrum seiyathadi |
| 43 | VIP- Shalini's Phone Call | happy | general | VIP |
| 44 | Psycho | sad | general | Psycho |
| 45 | VIP- Sunrise Theme | happy | general | VIP |
| 46 | VIP- Climax | mass, victory | hero | VIP |
| 47 | Dad's Limitless love for Bhavani (instrumental) | sad | general | Pisasu |
| 48 | VIP- Succeeds | mass, victory | hero | VIP |
| 49 | Thuparivalan love BGM | sad | general | Thuparivalan |
| 50 | VIP- Birthday Gift | happy | general | VIP |
| 51 | VIP- Smiling with the pain | sad, loss | general | VIP |
| 52 | Rayan sad bgm | sad | general | Rayan |
| 53 | VIP- Amma Amma | sad, loss | general | VIP |
| 54 | sillunu oru kaadhal sad | sad | general | sillunu oru kaadhal |
| 55 | VIP- I am Always Free | happy | general | VIP |
| 56 | SitaRamam sad bgm | sad | general | SitaRamam |
| 57 | VIP- Bike Turns Villain | happy | comedian | VIP |
| 58 | Vaaranam Aayiram Sad Bgm | sad | general | Vaaranam Aayiram Sad Bgm |
| 59 | Sketch Sad Bgm | sad | general | Sketch |
| 60 | VIP- Call center | happy | comedian | VIP |
| 61 | don - Sad BGM Ringtone | sad | general | Don |
| 62 | Bigil- Sad Bgm | sad | general | Bigil |
| 63 | Darbar Valli Theme Bgm | sad | general | Darbar |
| 64 | vijay thinking about emotional | sad | general | Thuppaki |
| 65 | Remo- Love Bug | happy, sad | general | Remo |
| 66 | Ayan Friendship | sad | general | Ayan |
| 67 | Remo- engagement ring | sad, loss | general | Remo |
| 68 | Salaar Sad (Emotional) BGM | sad | general | Salaar |
| 69 | Remo- Following Her | happy | general | Remo |
| 70 | Remo- Broken Heart | sad, loss | general | Remo |
| 71 | Remo- Feeling of Love | sad, happy | general | Remo |
| 72 | Remo- Happy Birthday | happy | general | Remo |
| 73 | Master- Transformation | mass, victory | general | Master |
| 74 | Master- JD Intro | mass | general | Master |
| 75 | Master- Pona Pogattum | sad, loss | general | Master |
| 76 | Master- Interval Fight | mass | general | Master |
| 77 | Master- Bhavani | mass, victory | general | Master |
| 78 | Turbo | thiller, mass | general | turbo |
| 79 | billa theme | mass, victory | general | billa |
| 80 | billa 2 theme | mass, victory | general | billa 2 |
| 81 | saaho Interval BGM) | mass, victory | general | saaho |
| 82 | chandramukhi | victory | hero | chandramukhi |
| 83 | Saripodhaa Sanivaaram theme | thiller, mass | villain | Saripodhaa Sanivaaram |
| 84 | suthukavum sudden light | mass | hero | suthukavum |
| 85 | cornfield chase | victory, happy | family | interstellar |
| 86 | snowfall | victory, happy | general | snowfall |
| 87 | Shook Ones | victory, mass | hero | Shook Ones |
| 88 | 9 to 6 | happy | general | 96 |
| 89 | thanjavur | happy | general | 96 |
| 90 | thanjavur | happy, victory | family | meiyazhagan |
| 91 | omk ost-29 bgm | victory, sad | family | oh my kadavule |
| 92 | rise of veera | victory, mass | hero | beast |
| 93 | mellinamea | happy, mass | hero | shajahan |
| 94 | vettaiyan theme | mass | hero | vettaiyan |
| 95 | climax | sad, loss | family | 96 |
| 96 | aditya take charge | mass, victory | hero | darbar |
| 97 | Star | victory, loss | general | Star |
| 98 | flight | mass, victory | hero | man of steel |
| 99 | time | thiller, mass | general | inception |
| 100 | beloved | sad, loss | family | the goat life |
| 101 | Goat | mass, victory | hero | Goat |
| 102 | Goat | victory, mass | hero | Goat |
| 103 | Me and the devil | sad, victory | family |  |
| 105 | Ennena Seidhom Ingu | sad, happy | hero |  |
| 106 | marco | thiller, mass | hero |  |
| 107 | kingdom | mass | hero |  |
| 108 | stop procrastinating | sad, happy | general |  |
| 109 | Jack Sparrow | victory | hero |  |
| 110 | cute background music | happy | family |  |
| 111 | animal | happy | friend |  |
| 112 | 2 Sweet cute background music | sad, victory | family |  |
| 113 | Og Sambavam | mass | hero |  |
| 114 | child | happy | family |  |
| 115 | Kalki | victory | general | Kalki |
| 116 | Hungry Cheetah | thiller | villain |  |
| 117 | Coolie Disco | mass | hero |  |
| 118 | Lokiverse 2.0 | mass, victory | hero |  |
| 119 | Veera dheera sooran | mass, victory | general | Veera dheera sooran |
| 120 | Kalki malayalam | mass, victory | hero | Kalki malayalam |
| 121 | THEME SONG / | mass, victory | villain |  |
| 122 | Good Bad Ugly Teaser Theme | mass, victory | hero | Jack Sparrow |
| 123 | Chhaava Prithvi Theme | victory, mass | hero |  |
| 124 | Ghilli Love BGM | sad, loss | general |  |
| 125 | Sandhanam Theme Video | mass, thiller | villain |  |
| 126 | Madurai Micheal Theme | mass, victory | hero |  |
| 127 | The Revelation | mass, victory | hero |  |
| 128 | Jawan Prevue Theme | mass | hero |  |
| 129 | Dhol Theme | mass | hero |  |
| 130 | Bujji Theme | mass, victory | hero |  |
| 131 | PUSHPA 2 ost | mass | general |  |
| 132 | Dear Comrade | happy | general |  |
| 133 | JAAT BGM | mass | hero |  |
| 134 | AMARAN - Intermission BGM | victory | hero |  |
| 135 | Vidaamuyarchi - Perseverance | mass, thiller | hero |  |
| 136 | classic | victory | hero |  |
| 137 | massobeats | happy | general |  |
| 138 | FreshmanSound | thiller | villain |  |
| 139 | leo | mass, thiller | villain |  |
| 140 | suspense | thiller | villain |  |
| 141 | dark suspense | thiller | villain |  |
| 142 | Money Heist | victory, happy | villain | Money heist |
| 143 | power suspense | thiller | villain |  |
| 144 | Lucky Bhaskar | mass, victory | hero | Lucky Bhaskar |
| 145 | most power | thiller | villain |  |
| 146 | zombie | thiller | villain |  |
| 147 | sad suspense | sad, thiller | hero |  |
| 148 | Game changer | sad, happy | family | Game Changer |
| 149 | mystery | sad, thiller | villain |  |
| 150 | sad suspense | sad, thiller | villain |  |
| 151 | Aayan | mass, victory | hero | Ayan |
| 152 | Interstellar | happy, victory | general |  |
| 153 | Oppenheimer | victory, happy | general |  |
| 154 | Retro | mass, thiller | villain |  |
| 155 | Anbe Sivam | happy, victory | general |  |
| 156 | Master Vaathi Swag | mass, happy | hero |  |
| 157 | White Town Bgm | mass, victory | hero |  |
| 158 | 3 | happy | comedian |  |
| 159 | Annaatthe | mass, victory | hero |  |
| 160 | Kannum Kannum Kollaiyadithaal | victory, mass | heroine |  |
| 161 | Trance | mass, thiller | general |  |
| 162 | Premam Looper | happy | comedian |  |
| 163 | Ala Vaikuntapuram lo full emotional & Heartouching | sad, happy | family | Ala Vaikuntapuram lo full emotional & Heartouching |
| 164 | Marco | mass | hero | Marco |
| 165 | Daaku Maharaaj | mass | hero | Daaku Maharaaj |
| 166 | varuthapadatha valibar sangam | love, happy | love | varuthapadatha valibar sangam |
| 167 | varuthapadatha valibar sangam | comedy | comedian | varuthapadatha valibar sangam |
| 168 | Sandakozhi | mass, victory | hero | Sandakozhi |
| 169 | GEETHA GOVINDAM BGM | love | hero | GEETHA GOVINDAM BGM |
| 170 | Charlie BGM | happy | hero | Charlie BGM |
| 171 | 96 BGM | love, happy | hero | 96 BGM |
| 172 | Poovellam kettuppar Bgm | love | hero | Poovellam kettuppar Bgm |
| 173 | Thriller | thiller |  |  |
| 174 | Chennai 600028 | victory, comedy | general | Chennai 600028 |
| 175 | Chennai 600028 | comedy | general | Chennai 600028 |
| 176 | AAA | mass, victory | hero | AAA |
| 177 | vaaram | happy | general | vaaram |
| 178 | Vikram Vedha | mass | villain | Vikram Vedha |
| 179 | 24 | love | love | 24 |
| 180 | Minnal Murali | victory | general | Minnal Murali |
| 181 | Wrong Wrong Person | thiller, mass | villain | MARCO |
| 182 | Insecurities | happy, love | general |  |
| 183 | Peter - U (Instrumental) | comedy | comedian |  |
| 184 | Toxic: Birthday Peek | thiller, mass | hero |  |
| 185 | VADACHENNAI - King Of The Sea | mass, thiller | hero |  |
| 186 | Ratsasan Theme | thiller | villain |  |
| 187 | Church Fight PETTA. | mass, victory | hero |  |
| 188 | Fidget Spinner | thiller | villain |  |
| 189 | The Evil Within | thiller, victory | heroine |  |
| 190 | Vedalam - The Theri Theme | mass | hero |  |
| 191 | Doctor Theme | mass | general |  |
| 192 | Rise Of Dragon Bgm | mass | general |  |
| 193 | The Real Og | mass | hero |  |
| 194 | Anbe Sivam | sad | general |  |
| 195 | Kannum Kannum Kollaiyadithaa | love | love | Kannum Kannum Kollaiyadithaal |
| 196 | Madras love bgm | love | love | Madras |
| 197 | Minnal Veeran | victory, mass | general | Minnal Veeran |
| 198 | Naane Varuvean | thiller | villain | Naane Varuvean |
| 199 | Lover - Theansudarae | sad | general | Lover |
| 200 | Prince | love | general |  |
| 201 | Spider | thiller, mass | hero | Spider |
| 202 | karnan | sad, loss | general | Karnan |
| 203 | Ponniyin Selvan | victory, mass | general | Ponniyin Selvan |
| 204 | Pudhupettai | mass, victory | hero | Pudhupettai |
| 205 | Theri emotional | sad | heroine | Theri |
| 206 | Theri mass | mass, victory | general | Theri |
| 207 | veera thiran suran | mass | villain |  |
| 208 | Senior Pazham (Instrumental) | comedy |  | Senior Pazham (Instrumenta |
| 209 | "Selfie Pulla | love, happy | general | "Selfie Pulla |
| 210 | Theme of 3 | victory | general |  |
| 211 | A Life Full of Love Theme (Instrumental) | loss, sad | general |  |
| 212 | Arjun Wins Anu in the Court (Background Score) | happy, victory | love |  |
| 213 | Following Her (Background Score) | happy | love |  |
| 214 | Ghilli Love BGM | loss, love | love |  |
| 215 | Alappara Theme (Instrumental) | mass | general |  |
| 216 | Doctor Theme (Background Score) | mass | general |  |
| 217 | Soul of Doctor (Theme) (From "Doctor") | victory, thiller | general |  |
| 219 | Jersey bgm | victory, mass | hero | Jersey |
| 220 | Vaaranam aayiram train bgm | love, happy | general | Vaaranam Aayiram |
| 221 | Nenjikul peidhidum (Instrumental) | love, refreshness | general | Vaaranam Aayiram |
| 222 | Kadhalaada | love | general | Vivegam |
| 223 | Neeyum Naanum | love, refreshness | general | Naanum Rowdi Thaan |
| 224 | Nisarisa | love, sad | general | Jeans |
| 225 | Vazhithunaye | love, refreshness | general | Dragon |
| 226 | Jack sparrow bgm | mass, victory | hero | Pirates of the Carribean |
| 227 | RRR-Identity Reveal BGM | mass, victory | hero | RRR |
| 228 | Vanthaai Ayya | sad, loss | hero | Bahubali |
| 229 | Rise from within yourself | sad, loss | general | Maan Karate |
| 230 | jilla title card | mass | hero | jilla |
| 231 | sura | happy, refreshness | general | sura |
| 232 | goat ost | mass, thiller | general | goat ost |
| 233 | goat | victory | hero | the goat |
| 234 | spider man | sad, loss | hero | spider man no way home |
| 235 | spider man | happy, victory | hero | spider man no way home |
| 236 | iron man | victory, thiller | hero | iron man |
| 237 | waiting for answe | love, happy | love | kumki |
| 238 | this is what 8 call love | love, happy | love | kumki |
| 239 | oru nall koothu | love, happy | love | oru nall koothu |
| 240 | azhagu | loss, refreshness | general | azhagu |
| 241 | Vaaranam Aayiram | love | love | Vaaranam Aayiram |
| 243 | imaika nodikal | mass, thiller | villain | imaika nodikal |
| 244 | Spyder | thiller | villain | spyder movie |
| 245 | dora | mass, thiller | villain | dora |
| 246 | asuran (sward of asuran) | thiller, mass | hero | asuran |
| 247 | asuran (  a way back ) | sad, loss | love | asuran |
| 248 | asuran (Pain Of A Generation) | sad, loss | family | asuran |
| 249 | maanadu (Dhanush Kodi's Theme ) | mass, victory | hero | maanadu |
| 250 | asuran (Rise Of Asuran) | victory, thiller | hero | asuran |
| 251 | Jigarthanda (Assault Sethu (Background Score) | mass | villain | Jigarthanda |
| 252 | Vedalam (aluma doluma ) | mass, victory | hero | vedalam |
| 253 | asuran ( a cry ) | sad, loss | hero | asuran |
| 254 | aavesam (Ranga Entry ) | mass, victory | hero | aavesam |
| 255 | Coolie (Amir khan entry) | mass | villain | Coolie |
| 256 | Coolie (Deva entry) | mass, victory | hero | Coolie |
| 257 | Coolie (upendraentry) | mass | hero | Coolie |
| 258 | Coolie (Danger bgm) | mass, victory | villain | Coolie |
| 259 | Drishyam 2 | thiller, victory | hero | Drishyam 2 |
| 260 | Paradise | victory, mass | hero | Paradise |
| 261 | War 2 Kabir entry | mass, victory | hero | War 2 |
| 262 | Kingdom | loss, victory | general | Kingdom |
| 263 | Retro Villan entry | victory | villain | Retro |
| 264 | Retro love bgm | sad, love | love | Retro |
| 265 | navarasa | thiller | villain |  |
| 266 | romancham | sad, thiller | villain |  |
| 267 | jeans | happy, love | heroine |  |
| 268 | kadavukennal | mass | villain |  |
| 269 | pani | thiller, mass | villain |  |
| 270 | home | sad, happy | general |  |
| 271 | return of the squads | mass, happy | general |  |
| 272 | jagame thanthiram | mass | villain |  |
| 273 | aadujeevitham | sad, loss | general |  |
| 274 | pani 2 | mass, thiller | villain |  |
| 275 | Coolie (Mobsta) | mass, victory | general | Coolie |
| 276 | JAILER - Tiger Transformation | mass, victory | hero | Jailer |
| 277 | Agent Vikram Theme | mass, victory | general | Vikram |
| 278 | Wedding Party | thiller, mass | storytelling | Vikram |
| 279 | Vikram Marriage At 2AM | love, happy | general | Vikram |
| 280 | Lokiverse Theme | mass, victory | hero | Vikram |
| 281 | Amar Theme | thiller, mass | storytelling | Vikram |
| 282 | Balle lakka | happy, comedy | general | Mankatha |
| 283 | Dilli s Swag | thiller, victory | villain | Kaithi |
| 284 | Night Is Dark | thiller, mass | villain | Kaithi |
| 286 | violin BGM | love, happy | love | Hello |
| 287 | Kannan and Team | thiller, mass | villain | king of kotha |
| 288 | Eye for an Eye | thiller, mass | villain | king of kotha |
| 289 | Dev Gujjar | thiller, mass | hero | king of kotha |
| 290 | Kurian Korithu | thiller, mass | hero | kaduva |
| 291 | Title | thiller, mass | hero | garudan |
| 292 | DEMISE OF MANSOOR | sad | hero | sulthan |
| 293 | Suriya 44 Birthday Promo | mass | hero | suriya 44 |
| 294 | assault sethu | mass | villain | Jigarthanda |
| 295 | A Day To Remember | happy | hero | Pyaar Prema Kaadhal |
| 297 | Siddharth Abimanu | mass, thiller | villain | Thani Oruvan |
| 298 | Tony's Mayhem | mass, thiller | villain | Marco |
| 299 | Scam 1992 Theme | mass | hero | Scam 1992 |
| 300 | Sandhanam | mass | villain | Vikram |
| 301 | The Revelation | mass | hero | saaho |
| 302 | Sketch Sad Bgm | sad | hero | sketch |
| 303 | Revisited Ft Jos Jossey | mass | hero | kalki |
| 304 | Idhazhin Oram Flute | sad, love | hero | 3 movie |
| 305 | Mother emotional Sad | sad | hero | 24 movie |
| 306 | Emotional BGMs | sad | hero | don |
| 308 | Pilot Officer Nedumaran | victory, mass | hero | Soorarai Pottru |
| 309 | A Sparrow Becomes an Eagle | victory, mass | storytelling | Soorarai Pottru |
| 310 | Fathers Death | sad, loss | storytelling | Soorarai Pottru |
| 311 | Break the Cost and Cast Barrier | victory, mass | general | Soorarai Pottru |
| 312 | We're Here for a Reason | victory, happy | hero | Soorarai Pottru |
| 313 | Revelation of Rudra | thiller, mass | villain | Imaikkaa Nodigal |
| 314 | Keerthana Vasudevan's Attitude | thiller, mass | villain | Mr. Local |
| 315 | For Aranganathan Ayya | mass, victory | hero | Natpe Thunai |
| 316 | Game Over | thiller, mass | villain | Imaikkaa Nodigal |
| 317 | Smiling-in-pain | sad, loss | pain | naan sirithal |
| 318 | time to meet | thiller, mass | villain | Imaikkaa Nodigal |
| 319 | Chaos at the Wedding | comedy, mass | comedian | naan sirithal |
| 320 | Aga Naga | love, refreshness | heroine | PS2 |
| 321 | F1 | thiller, mass | hero | F1 |
| 322 | Con Man Theme | mass, happy | hero | Masss |
| 323 | Masss Theme | thiller, mass | villain | Masss |
| 324 | Mothers Love | sad, loss | pain | Pattas |
| 325 | Young Nandini & Karikalan | love, happy | love | ps |
| 326 | TOXIC | thiller, mass | villain | TOXIC |
| 327 | Vedha's Swag | mass, thiller | villain | vikrem vetha |
| 328 | Naan Un Azhaginile BGM | love, happy | love | 24 MOVIE |
| 329 | iliyaraja bgm | love, happy | hero | Neethane |
| 330 | Daaha Entry BGM | mass | villain | coolie |
| 331 | Darbar Title Music | thiller, mass | hero | darbar |
| 332 | Thalaivar Intro | mass | hero | darbar |
| 333 | Investigates darbar | thiller | general | darbar |
| 334 | pain darbar | sad | general | darbar |
| 335 | thiller | thiller, mass | general | darbar |
| 336 | Benz In The Universe | thiller, mass | hero | Benz |
| 337 | Blud Is On His Way | happy, mass | hero | dube |
| 338 | Hero Intro Theme Song | mass | hero | Thaarai Thappattai / |
| 339 | Kalki Theme Revisited Ft Jos Jossey | mass | hero | Kalki Theme Revisited Ft Jos Jossey |
| 340 | Sikandar BGM | mass | hero | Sikandar |
| 341 | Sandakozhi | mass | hero | Sandakozhi |
| 342 | Sandakozhi villan | thiller | heroine | Sandakozhi |
| 343 | Sandakozhi | love | heroine | Sandakozhi |
| 344 | mass | mass | hero | billa |
| 345 | Mube Vaa BGM | love, loss | love | sillunu oru kadhal |
| 346 | Mube Vaa BGM | sad, love | pain | sillunu oru kadhal |
| 347 | all emotion |  | alll in one | Gemini Ganeshanum Suruli Raajanum |
| 348 | vinnaithandi varuvaya |  |  | vinnaithandi varuvaya |
| 349 | vinnaithandi varuvaya | happy | family | vinnaithandi varuvaya |
| 350 | all in one |  | alll in one | vinnaithandi varuvaya |
| 351 | all in one |  | alll in one | Anegan |
| 352 | long distance relationship | happy, sad | family | Premalu |
| 353 | missing | sad | pain | Premalu |
| 354 | Rejection | sad, love | pain | Premalu |
| 355 | kaala | mass | villain | kaala |
| 356 | sketch | mass | hero | sketch |
| 357 | nayagan | happy, sad | alll in one | nayagan |
| 358 | jana nayagan | mass | hero | jana nayagan |
| 359 | god of war | thiller, mass | storytelling | god of war |
| 360 | ghost of tsushima | victory, loss | storytelling | ghost of tsushima |
| 361 | ghost of tsushima ost | refreshness | alll in one | ghost of tsushima |
| 362 | kai theam | victory, mass | villain | kungfu panda 3 |
| 363 | dragon warior | victory | hero | kungfu panda 4 |
| 364 | How To Train Your Dragon Theme | happy, victory | friend | How To Train Your Dragon Theme |
| 365 | aiyayo aiyao bgm | love | heroine | Samy |
| 366 | Kanthasamy love bgm | love, happy | love | Kanthasamy |
| 367 | Kanthasamy | thiller, victory | hero | Kanthasamy |
| 368 | Samy bgm | mass, victory | hero | Samy |
| 369 | pemari-theshowdown | thiller | hero | thudarum |
| 370 | Baasha | mass | hero | Baasha |
| 371 | Enthiran end credit | mass, victory | hero | Enthiran |
| 372 | Enthiran Redchip chitti | victory, happy | villain | Enthiran |
| 373 | Enthiran I am yours | love | villain | Enthiran |
| 374 | Tourister Family | happy, victory | family | Tourister Family |
| 377 | The Heart Break | happy | love | Premalu |
| 378 | The Destiny | refreshness | love | Premalu |
| 379 | Insecurities | happy, refreshness | love | Premalu |
| 380 | Sad Theme | sad | love | Chennai Express |
| 381 | sad classical | happy, sad | love | Chennai Express |
| 382 | Arjun and Sarah Theme | sad | pain | Jersey |
| 383 | Enai Noki Paayum Thota | happy | love | Visiri |
| 384 | Mothers Love | sad | pain | Pattas |
| 385 | pattas mass | mass | hero | Pattas |
| 386 | Adiye Theme | love | love | Bachelor |
| 387 | all in one trake |  | alll in one | Bachelor |
| 388 | Waiting for an Answer |  |  | Kumki |
| 389 | I Am A Hero | mass | villain | Petta Rap |
| 395 | Ninaithen Vandha | love | love |  |
| 396 | Daaku Maharaaj | mass | hero |  |
| 397 | IN HARIHAR NAGAR | comedy | friend |  |
| 398 | Alaipayuthey | love, sad | general |  |
| 399 | Taramani | comedy | love |  |
| 400 | Idhu Kathirvelan Kadhal | happy | hero |  |
| 401 | Taramani BGM | mass | hero |  |
| 402 | Maharaja | mass | hero |  |
| 403 | Maharaja Main Theme | sad, mass | hero |  |
| 404 | Sundari Bgm[Thalapathy Movie] | sad, love | love |  |
| 405 | Race gurram | mass | hero |  |
| 406 | Game Change | mass | villain |  |
| 407 | Darling | sad | love |  |
| 408 | John Wick | mass | hero |  |
| 409 | danger | mass | hero |  |
| 410 | JOKER | mass | villain |  |
| 411 | COWBOY | mass, victory | hero |  |
| 412 | Attitude | mass | hero |  |
| 413 | Narnia | victory | hero |  |
| 414 | Adventure | mass, thiller | hero |  |
| 415 | Godfather | happy, mass | hero |  |
| 416 | Eleven | mass, thiller | villain |  |
| 417 | Salaar | sad | family |  |
| 418 | Kong vs Godzilla/ | mass, victory | hero |  |
| 419 | Ghost Rider | mass, victory | villain |  |
| 420 | Love In Heaven | mass, love | hero |  |
| 421 | Epic Of Tears | comedy | general |  |
| 422 | petta rap flok | happy | hero |  |
| 423 | The Devil is Waiting | thiller | storytelling |  |
| 424 | Whatcha Think | thiller | villain |  |
| 425 | manjummel (Opening Scene ) | thiller | villain |  |
| 426 | manjummel ( Trip Planning ) | happy, love | hero |  |
| 427 | manjummel (
Enroute To Kodai) | thiller, mass | hero |  |
| 428 | manjummel (Princess Of Hills ) | happy, victory | hero |  |
| 429 | manjummel (guna ) | happy, love | hero |  |
| 430 | manjummel (the gulp ) | thiller | hero |  |
| 431 | manjummel (Astound) | thiller | villain |  |
| 432 | manjummel (Into The Vortex ) | thiller, sad | hero |  |
| 433 | manjummel (
Devils Kitchen ) | thiller | hero |  |
| 434 | manjummel (Slyther ) | thiller | villain |  |
| 435 | manjummel (hide & seek) | sad, thiller | hero |  |
| 436 | manjummel (
Will Stop At Nothing ) | sad, thiller | hero |  |
| 437 | manjummel (Subash's Fears ) | sad | hero |  |
| 438 | manjummel (Senses ) | sad, thiller | hero |  |
| 439 | manjummel (ray of hope) | sad, happy | hero |  |
| 440 | manjummel (Kuttan's Conscience ) | happy, sad | hero |  |
| 441 | manjummel (Kuttan's Fear ) | sad | hero |  |
| 442 | manjummel (Anticipation ) | thiller, sad | hero |  |
| 443 | manjummel (Light from Above ) | happy, sad | hero |  |
| 444 | manjummel (Kuttan Forgets The Knot ) | sad, thiller | hero |  |
| 445 | manjummel ( The Struggle ) | thiller | hero |  |
| 446 | Mass movie dad surya's BGM | sad, victory | general | Mass |
| 447 | Mahaan Title Poster Theme | mass, victory | storytelling | Mahaan |
| 448 | Re-Intro of Maari | mass, thiller | villain | Maari 2 |
| 449 | Kaala | mass, victory | hero | Kaala |
| 450 | Rain Fight | mass, victory | storytelling | Kaala |
| 451 | 3 bike ride bgm | happy, love | general | 3 |
| 452 | Most Eligible Bachelor - Climax BGM | happy, love | general | Most Eligible Bachelor |
| 453 | Sai Pallavi's Intro | happy, love | family | Amaran |
| 454 | Mukund Surprise Visit BGM | happy, love | family | Amaran |
| 455 | Court Love BGM | happy, love | general | Court |
| 456 | Vinnaithaandi Varuvaayaa | love, happy | general | Vinnaithaandi Varuvaayaa |
| 457 | Radhe Shyam Train Scene BGM | happy, love | general | Radhe Shyam |
| 458 | Mahendra Baahubali Must Live | mass, victory | storytelling | Baahubali |
| 459 | Undying Glory | victory, thiller | storytelling | Baahubali |
| 460 | The King And His Sword | victory, sad | pain | Baahubali |
| 461 | End Titles BGM | mass, victory | hero | Baahubali |
| 462 | Stoned Heart | loss, sad | pain | Baahubali |
| 463 | Can You Ever Forgive Me | loss, sad | pain | Baahubali |
| 464 | Yellae Lama Bgm | love, happy | love | 7 aum Arivu |
| 465 | Darbar Villain Theme | thiller, mass | storytelling | Darbar |
| 466 | KING AETHUR | mass, victory | villain |  |
| 467 | HULK | mass, thiller | villain |  |
| 468 | MARVEL | mass, victory | hero |  |
| 469 | SHERLOCK | thiller, victory | general |  |
| 470 | AM I DREAMING | happy, love | love |  |
| 471 | DUST INTERSTELLAR | refreshness, loss | storytelling |  |
| 472 | STAY INTERSTELLAR | refreshness, victory | general |  |
| 473 | MOUNTAINS INTERSTELLAR | happy, refreshness | general |  |
| 474 | FUNK HAPPY | happy | general |  |
| 475 | SPARK | victory, happy | general |  |
| 476 | ROMAN CHAM HOSPITAL | loss, sad | general |  |
| 477 | PANIJIKIDAL | mass, happy | hero |  |
| 478 | FIRST TRY OUIJA | thiller | general |  |
| 479 | JOBLESS BOYS | happy, comedy | family |  |
| 480 | JIBI CONVINCING | happy, comedy | comedian |  |
| 481 | CONVINCING FRIENDS | happy, comedy | family |  |
| 482 | GLASS MOVES | happy, comedy | comedian |  |
| 483 | GOOSEBUMBS | thiller | villain |  |
| 484 | DARK ENERGY | thiller | villain |  |
| 485 | SCARE | thiller, sad | pain |  |
| 486 | meesaiya murukku (ost) | mass, sad | alll in one |  |
| 487 | anbarivu (movie ) | mass, victory | hero |  |
| 488 | laththi (tittle score ) | victory, mass | hero |  |
| 489 | laththi ( father and son ) | sad, happy | hero |  |
| 490 | laththi (Run for the Life) | sad, mass | hero |  |
| 491 | laththi (sons suffering ) | sad | family |  |
| 492 | laththi (the climax ) | mass | hero |  |
| 493 | laththi (The Vengeance ) | mass, thiller | villain |  |
| 494 | laththi (The Conclusion ) | sad | family |  |
| 495 | jaibheem (Chandru The Lawyer ) | mass | hero |  |
| 496 | jaibheem (dignity ) | mass, sad | hero |  |
| 497 | jaibheem (death of rajakannu ) | sad | hero |  |
| 498 | jaibheem (the protest ) | sad | hero |  |
| 499 | kanguva (flash back ) | mass, thiller | hero |  |
| 500 | kanguva (tittle theme ) | mass, sad | hero |  |
| 501 | Thani vazhi | mass, victory | hero | Darbar |
| 502 | Uthungada sangu | mass, sad | hero | Velai Illa Pattathari |
| 503 | Munbe vaa | love, sad | general | Chillunu oru kadhal |
| 504 | Adiye kolluthey | love, happy | hero | Vaaranam aayiram |
| 505 | Mundhinam | love, happy | hero | Vaaranam aayiram |
| 506 | Muzhumathi | love, refreshness | general | Jodha akbar |
| 507 | Annum mele | mass, sad | hero | Vaaranam aayiram |
| 508 | Oh Shanthi Shanthi | mass, sad | hero | Vaaranam aayiram |
| 509 | Kaiyile aagasam | sad, refreshness | hero | Soorarai Pottru |
| 510 | Yaar azhaipathu | refreshness, happy | general | Maara |
| 511 | The life of Ram | refreshness, feel good | general | 96 |
| 512 | Vennilave vennilave | love, sad | hero | Minsaara kanavu |
| 513 | Inkem inkem inkem | refreshness, love | general | Inkem inkem inkem |
| 514 | Malargale malargale | mass, sad | general | Love birds |
| 515 | Kanave kanave | mass, sad | general | David |
| 516 | Kadhalenum thervezhuthi | love, sad | general | Kadhalar dhinam |
| 517 | Kadhal rojave | love, sad | general | Roja |
| 518 | Manamaganim sathiyam | love, refreshness | hero | Kotchadayaan |
| 519 | Maya nadhi | mass, sad | hero | Kabali |
| 520 | Naan un | refreshness, feel good | hero | 24 |
| 521 | Engagement ring | refreshness, love | hero | Remo |
| 522 | The love bug has bitten | refreshness, love | hero | Remo |
| 523 | First sight | refreshness, love | hero | Remo |
| 524 | Chennai express theme | refreshness, feel good | general | Chennai express |
| 525 | MS Dhoni emotional BGM | refreshness, feel good | general | MS Dhoni |
| 526 | Raja rani climax | sad | general | Raja rani |
| 527 | Bus love | refreshness, feel good | general | Theri |
| 528 | Chella kutty | refreshness, love | general | Theri |
| 529 | A life full of love | sad | general | 3 |
| 530 | Theme of 3 | motivation, thiller | hero | 3 |
| 531 | Thaangaadha Baaram | sad, loss | general | Thiruchitrambalam |
| 532 | Senior Pazham | comedy, happy | general | Thiruchitrambalam |
| 533 | Thiruchitrambalam Title Theme | sad, loss | hero | Thiruchitrambalam |
| 534 | ANIMAL KILLING JEEJA | mass, loss | alll in one | Animal |
| 535 | ANIMAL NUDE WALK | thiller, mass | storytelling | Animal |
| 536 | ANIMAL HEADING TO SCOTLAND | thiller, mass | storytelling | Animal |
| 537 | A Love Life | sad, love | pain | Raja Rani |
| 538 | Keerthana Accident | sad, loss | pain | Raja Rani |
| 539 | Arrival at the Airport | sad, love | pain | Raja Rani |
| 540 | Never Give Up | victory, mass | storytelling | Maan karate |
| 541 | I Am Not a Boxer | sad, loss | pain | Maan karate |
| 542 | Holy Sage Theme | motivation, thiller | god | Maan karate |
| 544 | not a teaser | mass, victory | hero | saripodhaa sanivaaram |
| 545 | shiva thandavame | mass, victory | villain | saripodhaa sanivaaram |
| 546 | poratamee | thiller, victory | hero | hit 3 |
| 547 | arjun sarkar | thiller | hero | hit 2 |
| 548 | arwal operation | thiller | hero | hit3 |
| 549 | hit 3 teaser | mass, thiller | hero | hit 3 |
| 550 | veerappan theme | mass, thiller | hero | hit4 |
| 551 | the beginning | refreshness, happy | love | kumki |
| 552 | act of devastation | thiller | hero | kumki |
| 553 | aathikaadu's decision | sad | love | kumki |
| 554 | emotional bonding | thiller, sad | hero | kumki |
| 555 | adorable manikkam | love, happy | friend | kumki |
| 556 | fear of temple | motivation, thiller | god | kumki |
| 557 | lost myself in alli | love, happy | love | kumki |
| 558 | stranger on a mission | thiller, mass | villain | kumki |
| 561 | affectionate manickam | feel good, refreshness | friend | kumki |
| 562 | armor of belief | thiller | villain | kumki |
| 563 | unconditional love | happy, sad | love | kumki |
| 564 | history | victory, sad | friend | kumki |
