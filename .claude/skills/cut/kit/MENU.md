# The Motion Menu and /cut: how they are connected

Amir's **Motion Menu** is an artifact he made for himself: one place for all his motion graphics, to see, to drop, to add and to edit.
`https://claude.ai/artifact/REg9vwGxmf4pddShMtZemA` (private, his). On 2026-10-01 he asked for `/cut` to be **actually connected** to it ("these are all ingredients, the simplest
form to exist, so you understand and find them quickly and use them quickly to edit videos"), and then for a **tidy-up**: same job, same place; remove what will not be used on his
talking videos or for his business; fix duplicates; know when and how to use each one. The menu went from 224 items to **78 cards** (version 7).

**The numbers clash with the showreels** (menu 41 was Spring Lab, showreel 41 is the diagram chain): always say "menu N" or "showreel N". A removed number is never used again;
the next new card takes the ledger's `next` (**245** after the second update of 2026-10-02; the ledger is `kit/menu/numbers.json`, see "One source").

## How it is built
| Where | What |
|---|---|
| `menu/menu.json` (version 2) | **The source of the whole menu.** `groups` (display order), `items` (every card, in display order) and `retired` (everything that left: number, name, and `why` or `into`). Edit this. |
| the page (artifact) | Generated from the manifest by `tools/menu_patch.py`. Never edit its data by hand. |
| the page's database | `marks` (his Keep / Maybe / Drop, his rename and note: one doc per card id) and `adds` (ideas he adds with + Add). Only he writes marks. |
| `kit/sfx/` + `kit.py` | Every sound card is a file here. `kit.py` reads the sound cards of `menu.json` into the `SFX` table, so `sfx=[(E(t), "thump")]` plays the card called Thump. The 11 old names (pop, ding, thock, hit, stamp, step, rise, tick, roll, swipe, whoosh) still work. |
| `kit/menu/numbers.json` | The one ledger of menu numbers. It moved here from `Content/motion/` on 2026-10-13 (the lab folder there was deleted on 2026-10-02). |
| `menu/archive/` | The /cut-only manifest this started from and the page as it was before the tidy (version 6). |
| `menu/tidy_2026-10-01.py` | The record of the tidy: every one of the 224 old items, what was decided and why. Do not run it again. |

**A card** (fields in `menu.json`): `id`, `no`, `group`, `kind` (visual, sound, feel, look, rule), `name`, `label` (what it is, in plain words), **`when`** (when you would use it),
**`how`** (the call to copy, or "Not built."), `takes` (what can change), `farsi` (yes: works as it is, words: whole words only, none), `used`, `pairs` (sounds that go with it),
`like` ("Close to"), `cut` (`K.block`, `plan` for the cut plan, `sfx` for a sound, empty for an idea not built), `aka` ("Also called": the old cards it swallowed, with their numbers),
`alts` (the forms of one card: `[{k: clip key, l: button label}]`, for example On your video | Full card), `said` (his verdict in his words), `mark` (the mark his words implied),
`sample` (`{showreel, t0, t1, poster}`: where its clip comes from). A sound card also has `file`, `dur`, `vol` and `track` (what `kit.py` plays) and `page_audio` when the page
must play a different file from the kit's (the Whoosh). The page shows "Ready in /cut" for every card with a `cut`.

## One source (decided by Amir on 2026-10-01: "one source")
The website repo's `Content/motion/` was the page's FIRST builder (the "lab": `catalog.json` with 183 pieces, canvas pieces in `kit/`, `lab.html`, `tools/clips.js`, `tools/sounds.py`,
`tools/build_menu.py`, the menu samples). It made items 1-183 and their samples on 2026-10-01. It was settled the same night, and on **2026-10-02 Amir had the lab deleted** (the Reels folder's
`menu-samples`, `kit-showreel`..`kit-showreel6`, `hctv3230`, `raw` and `_tests` went too). It is not committed: `git restore Content/motion` in the repo brings the lab back.
- **The live page is built ONLY from `kit/menu/menu.json` by `tools/menu_patch.py`.** Nothing else publishes it.
- **One ledger of numbers: `kit/menu/numbers.json`**, moved here from `Content/motion/` on 2026-10-13 (id to number, never reused; read `next` from the file: it was 245 after 2026-10-02). A card's `no` in `menu.json` must be the ledger's number for its id, and `menu_patch.py`
  stops with a PROBLEM if it is not. A new card: take `next` from the ledger, add the id and number there, use the same number in `menu.json`, raise `next`. `catalog.py`, which used to number lab pieces, is gone: nothing else writes to the ledger.
- **"Not built." on a card means not built as a /cut block** (Hyperframes). Several of those ideas (Range, Stat Chart, Cross Out, Pivot, Heartbeat, Dial) were canvas pieces in the old lab; they are
  gone from disk (they remain in the repo's git history). Port the idea to a /cut block when a reel needs it. A card's sample now comes only from a showreel (`tools\menu_samples.py`, step 3 below).
  The clips already live on the page stay as they are: `menu_patch.py` only needs `--samples` for a card whose clip is new or is being republished.

## 1. Before a reel: read the menu (creative director, step one)
```
Artifact   action:"read"  url:https://claude.ai/artifact/REg9vwGxmf4pddShMtZemA          -> saves the page, prints the path
ArtifactData action:"list" url:<same> collection:"marks" query:{"limit":1000} out_dir:<scratch>\db
ArtifactData action:"list" url:<same> collection:"adds"  query:{"limit":1000} out_dir:<scratch>\db
python C:\Users\Amir\.claude\skills\cut\tools\menu_read.py <saved page> --marks <scratch>\db\marks --adds <scratch>\db\adds
```
The digest prints Keep (use first), Maybe (ask him), Drop (see below), his names and notes, the ideas he added, and what is built in /cut by group.
- **Keep**: use it first. **Maybe**: put it in the plan as a question. **No mark**: fine to use when the cue table says so.
- **Drop**: never use it, and it leaves the menu at the next tidy-up (section 3).
- **His name for it** (`alias`) is what we call it in the plan. **His note** is an instruction. **An idea he added** (`adds`, status `new`) is a request: build it (section 2).
- To look a card up without the network: `python tools\menu_find.py <word>` (name, what it is, When, How, old names, his verdict), `menu_find.py 206` for a number or an
  old number (it says where a removed card went), `--all` for the whole menu by group, `--retired` for what left.

## 2. Something is missing: build it, then add the card
1. **Build the block** in the kit as always (`kit.js` / `kit.css`, a demo in a showreel build script, a `BLOCKS.md` row with "do NOT use it when", the cue table). `USAGE.md` rules stand.
2. **Add a card to `menu.json`**: the group it belongs to (same job, same place: look at the group before you make a new one), the next free `no` from the ledger (`kit/menu/numbers.json`: add the id there too and raise its `next`), `label`, `when`, `how` (a real call),
   `takes`, `farsi`, `pairs` (sound ids that exist), `like`, `cut`. If it is only a new form of an existing card, add an `alts` entry instead of a new card.
   **Then put it under its job(s) in `kit/JOBS.md`** (the shelf by job that the idea pass reads, SKILL.md step 5a), or the quick look before the next plan will miss it.
3. **Make its sample** from the showreel: `python tools\menu_samples.py prepare` (once per showreel), `render <N>`, then `cut <id>` (a form's key works too). 450x800, no sound, no burned-in label.
   `prepare` re-creates `C:\Users\Amir\Videos\Reels\menu-samples\` (deleted on 2026-10-02, about 1.8 GB when full) and needs the showreel folders it copies from, which were deleted too: rebuild the showreel first, and delete `menu-samples` again after publishing.
4. **A new sound**: put the file in `kit/sfx/`, add a sound card with `file`, `dur` (the audible part), `vol` (set against the old sounds: effective peak around -9 for a hit, -14 for a tick, -20 for a bed), `track` (the next free number). The patch tool builds its page audio and waveform.
   **Then measure it: `python tools\sfx_lead.py --write`** (adds the file to `kit/sfx/timing.json`: when it really starts, hits, peaks and ends). A swell, a riser or a build-up needs `"align": "peak"` in that file and the odometer roll `"end"` (the tool's `ALIGN` table has the known ones; everything else is a sharp hit, `"onset"`).
   Without it a new reel (`sfx_align=True`) places the sound on its start, late by the file's own lead (the menu's mp3 files start 0.12 s in). `python tools\sfx_proof.py` renders a test reel and proves every hit lands on its frame.
5. **Build the page**: `python tools\menu_patch.py <saved live page> --out <scratch>\menu\patched.html --stage <scratch>\menu\stage --samples C:\Users\Amir\Videos\Reels\menu-samples\out > patch.log` (leave `--samples` out when no card has a new clip).
   It stops (and writes nothing) when the page has a card the manifest does not know, and prints PROBLEMS for every bad reference. Fix them. It prints FILES TO PUBLISH and FILES TO REMOVE.
6. **Test it locally**: `python tools\menu_test_site.py <patched> <scratch>\menu\site --seed-add`, `python -m http.server 8766 --bind 127.0.0.1` in that folder, look at it in Playwright (a card, a form button, search, + Add, a sound, a reload, the console for a TypeError; the 404s for posters not copied into the test folder are noise). **Stop the server afterwards.**
7. **Publish** with `Artifact` (`url`, `file_path` = the patched page, `root` = the stage folder, `files` = a map: each file to add as `"path": "path"`, each file to remove as `"path": null`). Omit `capabilities`. Never `force`.
   `root` must sit under the working directory or the scratchpad. At most 255 entries per publish. **Read the live page first with `Artifact read` WITHOUT `path`** (a read of `index.html` alone does not count for a republish).
8. **Marks his words imply**: `python tools\menu_patch.py marks --existing <ids that already have a mark>` prints an `ArtifactData` batch. Write only for cards with no mark. Tell him you did it.
9. **Close an add**: `ArtifactData update` on `adds/<id>` with `{status:"built", builtAs:<card number>}` (pin it with the `version` the list showed). The idea leaves "Yours".
10. **Check**: `Artifact read` again, run the digest, and say what changed in plain words.

## 3. A tidy-up (what he asked on 2026-10-01; do it again when the menu fills up)
1. Read the marks (section 1). **Anything he marked Drop leaves. Anything he marked Keep stays**, even if you would have merged it. Look at what nobody has judged.
2. For every card ask three things. Is it the same job as another card? (Merge: the survivor gets an `aka` entry with the old name and number, or an `alts` form.) Will it be used on a talking
   video or for his business? (If not, retire it.) Can you say **when** you would use it and **how**? (If you cannot, it is not an ingredient yet: write it or retire it.)
3. In `menu.json` move each leaver into `retired` (`{id, no, name, why}` or `{id, no, name, into, intoName}`) and delete its card. Regroup what is left: same job, same place.
4. Build, test, publish (section 2, steps 5 to 7). The files of every card that left are in FILES TO REMOVE.
5. **Delete the marks of the cards that left** (`ArtifactData batch`, op `delete`, `if_version` from the list). The page also drops them from a phone, so they do not come back.
6. Tell him in plain words: how many cards, what left (by group, with numbers), what was merged into what, and that any number can be brought back (it is in `retired`).

## Traps (learned 2026-10-01)
- **The page's script is strict mode and the database hands back FROZEN snapshots.** Never write onto a `d.data()` (copy it with `Object.assign({}, v)` first). Version 5 did and an added
  idea would not have shown on his other device. The test copy freezes its snapshots too, so a mistake like that shows up there.
- **Changing the page's code later:** edit `JS*`/`CSS*` in `menu_patch.py` for new pages AND add a pair to `FIXES`, so a page patched by an older version gets the change (the tool does not
  re-patch a page that already has its marker: `cut-menu:1`, `cut-menu:2`).
- **He marks while you work** (he marked three cards Drop between two of my publishes). Read the marks again right before you publish.
- `kit.py` reads `menu.json` for the sounds, so `menu.json` must stay valid JSON, and a sound card needs its file in `kit/sfx/`.
- A `Remove-Item` in the repo's `.playwright-mcp` folder once deleted three tracked August logs: look with `git status` / `git clean -n` first and remove only untracked files.
- The mirror in the website repo (`.claude/skills/cut/`) is updated by `tools\sync_to_repo.py` and committed only when he says "go live".

## Update of 2026-10-02 (SGUW4377): every motion built for that reel is on the menu (his words: "any animation that you added or created for this, needs to be added to our motion menu")
Published as version 8 of the page. **84 cards** (78 before), 44 built in /cut. New cards, numbers from the ledger: **226 Effect** (Curves and force), **227 Phase List** and **228 Climb** (Lists and steps), **229 Big Mark** (Words and stamps),
**230 Karaoke Captions** (a new group, **Captions**), **231 Reframe** (Camera moves). Updated: **145 Range** (now built, forms "Behind you" and "Full card"), **184 Drum** (a form "No numbers"), and the advice on **Studio Swap, Word Behind, Number Behind, Word Stack,
Chapter and Drift** (he vetoed being made small and low; the chapter band introduces a phase, the Phase List takes over). Marks written for him: Keep on 226, 227, 229, 230 (his own words said so). The sample clips are cut from **showreel 7**
(`kit/showreel/build_showreel7.py`, on his SGUW4377 footage; its demos are numbered 53-58, 29b, 29c: those are showreel numbers, the menu numbers are the ones above).
What the run taught (traps):
- A card whose clip key already exists on the live page (Range had a lab placeholder under `span`) keeps the OLD clip unless you pass `--republish-samples` to `menu_patch.py`. With it only clips that also exist in your `--samples` folder are replaced.
- The Artifact tool refuses to replace or remove a published file you have not read: `Artifact read` with `paths` for each one first (here the four old `span` placeholder files), then publish.
- A form of a card is a clip key in `alts` with its own `sample`; `clip.fa` makes the tool look for a Farsi variant (`<id>.fa`): drop it when the card gets a real sample, and the old `.fa` files go in FILES TO REMOVE.
- `menu_samples.py prepare 7` prepares one showreel (add a showreel to its `SRC` table first). The samples are cut from a label-hidden re-render; the labelled showreel itself was not rendered.
- The numbers ledger lives in the website repo (`kit/menu/numbers.json`): the update script edits it in place (indent 1, LF, final newline: the diff is only the new lines). Nothing is committed. The record of this run is `menu/add_2026-10-02_sguw4377.py` (the manifest before it: `menu/archive/menu_before_2026-10-02.json`).
- He marks while you work: between my first read and the publish he set **Iris, Clay Wipe and Flash to Maybe** (Iris was Keep). Run `tools/menu_read.py` at the start of every reel and ask before using a Maybe.

## Update of 2026-10-02, second run: the other caption looks and eight caption fonts
His words: "for the captions, add all of the captions that you created, but we are using karaoke for now, and add other fonts, have a research and give me like 5-10 different fonts to choose. my pick is this one already, but lets look for some trend farsi fonts".
Published as version 9 of the page (page data version 5): **97 cards** (84 before), 13 new, 26 new files (13 clips and 13 posters, no removals). **232-236** are the five other caption looks (Pill, Stamp, Paper Strip, Glass, Editorial) in the group Captions; **237-244** are the eight caption fonts
(Vazirmatn, Estedad, Mikhak, Lalezar, Noto Kufi Arabic, Noto Sans Arabic, Playpen Sans Arabic, Amiri) in a new group, **Caption fonts**. Ledger `next` is **245**. Karaoke Captions (230) keeps its Keep mark and now lists the looks and the font option in How and Close to. No marks were written for the new cards.
Samples come from **showreel 8** (`kit/showreel/build_showreel8.py`): the same four seconds of his footage in every demo (4.8 s per look, 7.2 s per font: the fonts also get a stretch with Persian digits). The paid trendy fonts are named in the group's blurb only (no card: they are not motions, and a card needs a clip).
The record of the run is `menu/add_2026-10-02_captions.py` (the manifest before it: `menu/archive/menu_before_captions_2026-10-02.json`).
What the run taught (traps):
- `Artifact read` saves the live page as `.claude\projects\<project>\<session>\tool-results\artifact-<id>-<version>.html`: that file is what `menu_patch.py` takes. Read his marks (`ArtifactData list`, `out_dir`) first; `cut-iris` was at version 2 (his change), nothing new since the first run.
- A new showreel needs its line in `menu_samples.py` (`SRC`: `8: "kit-showreel8"`), then `prepare 8` (a copy with the label hidden), `render 8` (1 min 43 s for 82 s of video; run it detached), `cut <ids>`. If the kit changes after `prepare`, rebuild the showreel and run `prepare` again before the render (the copy holds its own kit).
- English text with a Farsi word in brackets mixes the reading order on the page ("(و, به, از)" showed as "(و به,از)"): put Farsi letters on their own or write the English word.
- The local test copy (`menu_test_site.py`) only holds the NEW clips: the old cards show black there, which is normal. Stop the test server when done (`Get-NetTCPConnection -LocalPort 8766 | Stop-Process`); `preview_stop` wants a process id from `preview_list`, not the preview id, so just close the browser tab.
- Publish: `files` lists only the 26 new files (key = published path, value = the same path under `root` = the stage folder); `capabilities` omitted, so `{"db":{}}` is carried forward. Check the result with `Artifact list scope:"files"` (188 files after this run; `index.html` is the same size as the patched page).

## Update of 2026-10-02, third run: the ten background plates
His words: "lets start with generating images that you think will be used the most, we can replace those old courts if you have new ideas." Cards **245-254** in a new group, **Backgrounds** (Clay Court Low, Clay Court Corner, Green Court Low, Green Court Corner, Ball on the Line, Net in a Dark Hall, Stadium at Dusk, Gym Dark, Gym Chalk, Paper), one card per plate so he can mark each one. Question Card (203) and Number Slam (204) now say they take `plate`. Samples come from **showreel 9** (`kit/showreel/build_showreel9.py`); `menu_samples.py` knows it (`SRC` 9). The record of the run is `menu/add_2026-10-02_plates.py`. Published as version 10 of the page (page data version 6): **107 cards** (97 before), 20 new files (10 clips, 10 posters), no removals; his 38 marks were re-read right before publishing and were unchanged. No marks were written. Ledger `next` is **255**.

## Update of 2026-10-02, fourth run: the object cut-outs
His words: "i dont always talk about foods, think ahead, dont think back" (he is an S&C coach: gym, strength, acceleration, deceleration, recovery, injury, sport psychology, rest, effort, nutrition, time, force), "generate 20", then "yes go ahead" for the blocks. New group **Objects**, cards **255-276**: 255 Object (`K.object`, forms Pop, Drop, Rise, Slide), 256 Object Row (`K.things`), and 257-276 the twenty objects (stopwatch, barbell, dumbbell, kettlebell, resistance band, cones, tennis shoe, racket, foam roller, ice pack, heart-rate watch, brain, sled, force plate, medicine ball, knee brace, water bottle, pillow, hurdle, massage gun), one card each so he can mark each one. **Effect (226)** has a new form "Any object" (`cookObj`, `drinkObj`). Samples come from **showreel 10** (`kit/showreel/build_showreel10.py`, `menu_samples.py` knows it as 10); the Farsi words under the objects in the samples are my placeholders. The record of the run is `menu/add_2026-10-02_objects.py` (the manifest before it: `menu/archive/menu_before_objects_2026-10-02.json`). Published as version 11 of the page (page data version 7): **129 cards** (107 before), 52 new files (26 clips, 26 posters), no removals; his 38 marks were re-read right before publishing and were unchanged. **Marks written (his words about the plates, "nice, i like them"): Keep on 245-254**; none on the new object cards. Trap: a card's `pairs` must be MENU sound ids (`boop`, `thump`), not the kit's old names (`pop`): `menu_patch.py` stops with a PROBLEM. Ledger `next` is **277**.

## Update of 2026-10-03, fifth run: the evidence page (done, see the end of this section; the paragraph below is what it was before)
`K.source` (BLOCKS row 64, showreel 11) is built but has NO card on the menu yet: I showed him the sample first, because the look may change after his reaction. When he reacts, add the card (group: next to Phase List / Effect; When: he quotes a number or finding from a paper and the claim check passed; How: the call in BLOCKS row 64; Farsi tag "منبع علمی"; sounds `whoosh` and `pop` as MENU ids), samples from showreel 11 (`menu_samples.py` needs a `SRC` entry for 11), patch, test, publish, read his marks first and again right before publishing. Next ledger number: 277.

**Done 2026-10-03.** His words: "add it to the motion menu and then to the rules". Published as version 12 of the page (page data version 8): **130 cards** (129 before), new group **Evidence** with card **277 Evidence Page** (`K.source`), two forms (First time, Next claim), 4 new files (2 clips, 2 posters) cut from **showreel 11**, no removals. His 48 marks were re-read right before publishing and were unchanged; **no mark was written** (he has not judged the look). The record of the run is `menu/add_2026-10-03_source.py` (the manifest before it: `menu/archive/menu_before_source_2026-10-03.json`). Ledger `next` is **278**. `menu_samples.py` knows showreel 11 (`SRC` 11). Traps: the page opens on the first tab (Moves): switch to Reels before looking for a card in the test copy; the old posters 404 in the test copy (noise).
