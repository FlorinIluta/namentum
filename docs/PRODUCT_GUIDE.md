# Namentum product guide

**Status:** the free local product (`5.6.4-c6`; Studio engine C8), under AGPL-3.0-only. Namentum's names have **no
independent human quality evaluation** yet.

Install, start, update, reset and uninstall: `INSTALL.md`. Privacy and network use: `PRIVACY.md`.

## 1. One page

The first page and a project page have the same form:

1. **Keywords.** One to five; two short words work best, and the first two count most. Commas separate keywords; without a comma, spaces do. So `bread dawn`
   is two keywords, and `ice cream, summer` is also two.
2. **What is it?** (optional) One line, for example "an app for freelancers". It helps Namentum pick the right meaning of your keywords. A
   description without keywords also works.
3. **Generate names.** Enter in either box does the same.
4. **Check domains:** the endings to check (below).
5. **More options:** words to avoid; direction (Balanced; Close to the description, which keeps names built from your
   words; Evocative / wild, which uses sound, imagery and dictionary associations); maximum length (any, 6, 8 or 12 letters). Narrow choices
   can give fewer names. A dictionary association can use a different sense of a word.

A new list goes on top. When you change the form after a list was made, the page says so next to the button. Changes are saved, but names are
made only when you ask. Every list records the keywords, text and options it was made from. A project
without a description is called by its keywords, for example "project + continuity".

**More names**, at the end of the newest list, makes another list from the same form. **More like this** makes up to ten names
from the keyword behind one name, those made in the same way first; when there are too few, other names from your form fill the list. **New project**
starts a separate one.

**Check domains** has nine endings: `.com`, `.ai`, `.app`, `.dev`, `.net`, `.org`, `.tech`, `.xyz` and `.store`. Nothing is ticked at first.
A filled button is on, an empty one is off; **All** turns all nine on or off. While nothing is ticked, naming makes no registry request and names say
"Not checked".

- **When.** Each ticked ending is checked for every name of a new list, after the names appear. The newest list goes first, and older
  lists go on after it. If you tick one more ending later, only that one is checked for the names already shown. Unticking one stops its
  lookups that are still waiting; a request already sent can finish. The choice is saved with the project, stays after each list and starts the next project.
- **Time.** Different registries are asked at the same time. Each one gets one request at a time, at least 400 ms apart. Endings of one
  registry share its line: `.com` and `.net`; `.app` and `.dev`; `.tech` and `.store`. All nine endings for ten names take about 10 to 15 seconds or more.
- **What the lines under a name say.** "Taken": the registry has a record. "Looks free": the registry answered that it has no record; the
  domain can still be reserved or cost more, and only a registrar can confirm that you can buy it. "Unknown": anything else, for example no
  connection. "Checking domains…": an answer is still on its way.
- **Filters:** All, Looks free (at least one ticked ending looks free), Liked, Maybe. A domain answer never changes the order of the names and
  never hides one.
- **Not offered:** `.io` and `.co` are missing because IANA's public list of lookup services does not include them, so a check could only say
  "unknown" (list of 2 December 2026).

The shortlist check, **Compare**, the CSV and the report use the same ticked endings. Registry evidence is not pricing or legal clearance.

The server listens on `127.0.0.1` only (`SECURITY.md`).

**Dark and light.** Namentum starts dark. The button **Light** or **Dark** at the top right changes the page at once, and the choice is kept on this
computer. The downloaded report is always light.

## 2. How the Studio makes names

- **The engine.** One warm worker process (about 2 GB once ready) reads your keywords and your description, chooses one meaning for each important
  word, and makes names of these kinds:
  - real words that suit the business;
  - two words joined;
  - blends of two words, including a blend of two of your own keywords when it reads well;
  - your word with a small ending;
  - sound-only names, only when a board is short of related ones.
- **The checks every name passes.** Namentum's creative gate, selection and final calibration, plus the Studio's brief-material, safety and
  finish rules.
- **The board.** A board shows up to 12 names, best first, with a mix of kinds. Many are ordinary words, so check that a name is free before
  you use it. Businesses of the same kind can get some of the same names.
- **Where each name comes from.** Each name says how it was made, from its recorded sources only: your words, your keywords, dictionary
  relations of your words (named as such), naming words, or sound patterns.
- **Refining.** **More names**, **More like this** and words to avoid refine a board. Favourites, **Compare** and **Check** work on your
  shortlist.
- **Safety.** Namentum refuses names that show, or are built from, terms on its hard safety list, such as sexual terms and slurs. Milder words
  are shown with a warning. It also refuses sound-first coinages that would be heard as a slur, an offensive term, or an insult or identity
  word you did not give.
  - These are automatic checks with known limits: other languages and deliberate misspellings (letters swapped for digits, words split
    by spaces). The check can also refuse a harmless word or a person's name that happens to contain a listed term.
  - Safety is not taste: a refused name is not a judgement of your brief.
- **Replay.** The same brief and seed give the same board. The engine can also be used from code:
  `import {createFastEngineV2} from './namentum/studio/naming/fast_engine_v2.mjs'`, then
  `await (await createFastEngineV2()).generate({input: 'your brief', seed: 1})`.

**Timing on a 4-core reference machine:**

| Step | Time |
|---|---|
| First board after a start (engine warm-up while you type) | a few seconds; up to about 20 s right after a start |
| Later boards for a new brief | about 3.5–6.5 s |
| A repeat of the same brief | about 2 s |

**Your projects.** Studio projects are saved in the Namentum data folder as you work. **Projects** lists them; **Delete** removes a project and
its saved reports. **Downloads** on the project page has the CSV files, the report and the project data.

## 3. Preliminary checks (evidence, not clearance)

**Statuses.** Each source answers `found`, `no_result`, `unknown`, `retryable_error` or `unsupported`. A name's summary is one of:
- "possible conflicts found";
- "nothing found in the sources searched", with the sources not searched listed;
- "incomplete".

It is **never** "clear" or "available", and Unknown is never "available". The report:
- lists every source and how it was searched: live, in a local snapshot with its coverage, not checked, or could not be read;
- says "No trademark register was searched" when that is the case;
- names how a trademark record matched: same spelling, one or two letters apart, or the same consonant sound pattern (a weaker match);
- counts the similar records a register snapshot holds, not only the ones listed (up to 20,000 per match type, then "at least").

| Source | In this package |
|---|---|
| Domains (RDAP, through IANA's bootstrap file) | Live lookups for the endings you tick, paced: one at a time, at least 400 ms apart, in the Studio. "Looks free" is never "yours to buy" |
| npm, PyPI | Live exact-name lookups for the names you check |
| US trademarks (USPTO) | Not included. You can build a local index from the official Trademark Case Files Dataset (`USPTO_LOCAL_INDEX.md`). The bundled release definition ends in March 2024, and every result says so. Without an index the source is "Not checked" |
| EU trademarks (EUIPO) | Only with your own credentials from an application approved in the EUIPO API portal (`NAMENTUM_EUIPO_CLIENT_ID`, `NAMENTUM_EUIPO_CLIENT_SECRET`). Implemented, not verified against the live service |
| Web and product search | Only with your own Brave Search API key (`NAMENTUM_BRAVE_SEARCH_KEY`), on a plan whose terms allow automated queries. Implemented, not verified against the live service |

Results saved by older versions stay under **Projects**, read-only, with their original CSV and ZIP files when present.

## 4. What Namentum does not do

- It does not clear trademarks or predict registrability.
- It does not guarantee that a domain, package or social handle can be obtained.
- It does not judge whether goods and services overlap: classes are listed, not judged.
