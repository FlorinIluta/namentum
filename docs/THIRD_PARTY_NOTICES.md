# Namentum third-party notices

Namentum's own material is licensed under the GNU Affero General Public License version 3 only (`NOTICE.md`, `LICENSE`).

This file covers what is **not** Namentum's own:
- the third-party data shipped in this package, with the attribution each source asks for;
- the data a user can add;
- the online services Namentum can call.

Third-party data keeps its own licence and is not relicensed under the AGPL.
- **Per file:** `FILE_LICENCES.json` gives each file's licence. `RELEASE_DATA_LEDGER.md` gives each data file's source, transform and hash.
- **Licence texts:** verbatim copies in `docs/licences/` and `namentum/engine/THIRD_PARTY_NOTICES/`.

Not legal advice.

## A. Data shipped in this package

### Open English WordNet 2025 (CC BY 4.0, with the WordNet licence notice)
- **Shipped:**
  - the OEWN 2025 release file (`namentum/engine/data/open/oewn/english-wordnet-2025.xml.gz`);
  - Namentum's filtered and transformed projections of it: lexical bank, typed relations, sense order, concept vocabulary, hazard tables,
    runtime projections and neutral evidence. Each asset's `.manifest.json` records its transformation.

  The release file ships as source provenance for the projections built from it.
- **Attribution:** "Open English WordNet, Copyright (c) 2019-present, The Open English WordNet Team
  (https://github.com/globalwordnet/english-wordnet), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), based on
  Princeton WordNet 3.1. Modified by Namentum."
- **WordNet licence.** OEWN carries the WordNet licence:
  - its copyright notice and statements, including the disclaimer, must appear on all copies and documentation (full text:
    `docs/licences/OEWN_WNDB_License.txt`);
  - it forbids using Princeton's name in advertising;
  - its copyright line reads: "WordNet 3.1 Copyright 2011 by Princeton University. All rights reserved."
- **Licence texts (verbatim):** `docs/licences/OEWN_LICENSE.md` and `docs/licences/OEWN_WNDB_License.txt`.
  - Both are byte-identical to the files of the 2025 release (tag `2025-edition`, commit `dc343f2683279ecbb13fab4e2fd778d7b162d287`).
  - The release file itself declares `license="https://creativecommons.org/licenses/by/4.0"`.
  - The WordNet notice file is OEWN's own text; it still reads "Open English Wordnet 2023".

### CMU Pronouncing Dictionary (BSD-style)
- **Shipped:** `namentum/engine/data/corpora/cmudict.dict`. It feeds Namentum's sound-first names and the Studio sound lexicon.
- **Licence text and attribution:** `namentum/engine/THIRD_PARTY_NOTICES/CMUDICT_DATA_LICENSE.txt` and `CMUDICT_DATA_README.txt`.
- **Pinned:** the dictionary and both notice files are byte-identical to `cmudict.dict`, `LICENSE` and `README` of
  https://github.com/cmusphinx/cmudict at commit `74790861f652b15e4ac49015a90074ad62a27690`.

### SCOWL English word list, as built and packaged by Debian (`hunspell-en-us`)
- **Shipped:** `namentum/engine/data/corpora/scowl_en_US_hunspell.dic`, used for word attestation and spelling checks.
- **Identified:** it is byte-identical to `usr/share/hunspell/en_US.dic` of the Debian/Ubuntu package `hunspell-en-us` version
  `1:2020.12.07-2`.
  - Debian built it from SCOWL 2020.12.07 (Kevin Atkinson and contributors, https://github.com/en-wl/wordlist).
  - Debian's own changes: size 70 instead of 60 (`hunspell_size_70`); "mys" removed (`remove_mys`); "sangs" and "reprized" moved to a
    larger size (`move_sangs_to_insane`, `deprecate_reprized`).
  - Namentum has not changed the file.
- **Its notice:** `namentum/engine/THIRD_PARTY_NOTICES/SCOWL_HUNSPELL_EN_US_COPYRIGHT.txt`. This is the package's own copyright file
  (`/usr/share/doc/hunspell-en-us/copyright`), byte for byte. It contains:
  - the SCOWL permission notice;
  - Geoff Kuenning's Ispell licence (BSD-style; its clause asking that modified versions be marked is met by naming Debian's build and
    changes above);
  - the WordNet 1.6 notice;
  - terms for the UKACD material.
- **For reference:** the current SCOWLv2 copyright and permission notice, verbatim from `en-wl/wordlist` tag `rel-2026.02.25`:
  `docs/licences/SCOWL_Copyright_en-wl-wordlist_rel-2026.02.25.txt`.
- **Derived files that use it:** the C4 concept vocabulary (`namentum/engine/data/generic/C4_VOCABULARY_V1.*`) and the Studio attractor
  tables (`namentum/studio/naming/G_ATTRACTORS_V*.json`).

### English sentiment lexicon (ODC PDDL 1.0)
- **Shipped:** `namentum/engine/data/open/EN_SENTIMENT_V1_3_PDDL.xml` and a derived caution table.
- **Pinned:** byte-identical to `pattern/text/en/en-sentiment.xml` of https://github.com/clips/pattern at commit
  `af754685cca3713db0abc4f020f2e94467c19d85`.
- **Authors:** Tom De Smedt and Walter Daelemans, as declared by the file.
- **Licence:** the file declares `license="PDDL"`, the Open Data Commons Public Domain Dedication and Licence 1.0 (text:
  `docs/licences/ODC_PDDL_1.0.txt`).
- **WordNet 3.0 inside it:** 2,918 of its entries carry a Princeton WordNet 3.0 sense id and the WordNet gloss of that sense. The WordNet
  3.0 licence therefore applies to that material: "WordNet 3.0 Copyright 2006 by Princeton University. All rights reserved." (full text,
  verbatim from the same Pattern commit: `docs/licences/WORDNET_3.0_LICENSE.txt`).
  - PDDL asks for no attribution; the notice is kept anyway: `namentum/engine/THIRD_PARTY_NOTICES/EN_SENTIMENT_PDDL_NOTICE.md`.
  - The Pattern repository that distributes the file licenses its software under BSD-3-Clause. That notice ships too
    (`docs/licences/PATTERN_LICENSE.txt`, "Copyright (c) 2011-2013 University of Antwerp, Belgium"), so either reading is met.

### U.S. Census Bureau, 2020 Census names data
- **Shipped:** a person-name warning table. It holds aggregate name strings and counts only, with no race or ethnicity column. Namentum uses
  it for soft "this is also a common personal name" warnings, never for identity decisions.
- **Attribution:** "Source: U.S. Census Bureau, 2020 Census names data."
- **Rights basis:** U.S. federal statistical data (17 U.S.C. 105, a US rule). Counsel is to confirm the position outside the United
  States.

### Files Namentum built from these sources
These generated tables carry the notices of their sources:
- the Studio sound lexicon (`namentum/studio/naming/SOUND_LEXICON_C6E_V1.json`), built from CMUdict pronunciations;
- the Studio word-frequency table (`namentum/studio/naming/C7_WORD_FREQUENCY_V1.json.gz`), built from the Google Books Ngram Viewer data (English
  Fiction 1-grams, 20200217; CC BY 3.0, <https://creativecommons.org/licenses/by/3.0/>; changed by Namentum, see
  `docs/licences/GOOGLE_BOOKS_NGRAMS_NOTICE.md`) for the words of the OEWN-derived bank;
- the Studio idea map (`namentum/studio/naming/C8_IDEA_MAP_V1.json`), written by Namentum with AI assistance; part of its words and expressions were
  chosen from the OEWN word list;
- the C4 concept vocabulary, built from OEWN, WordNet (3.1 through OEWN, and 3.0 through the sentiment lexicon), SCOWL, CMUdict and the
  sentiment lexicon;
- the Studio attractor tables, built by Namentum from OEWN, WordNet and SCOWL;
- the safety tables `C51_SOURCE_HAZARD_V1` and `C6N_SOUND_DONOR_HAZARD_V1`, built from OEWN.

`FILE_LICENCES.json` names, for each of them, the licence of every source and Namentum's own licence where Namentum is a source.

## B. Data you can add yourself

### USPTO Trademark Case Files Dataset
Namentum does not ship USPTO data. You can download the official files and build a local index (`USPTO_LOCAL_INDEX.md`).

**The USPTO's terms** (https://www.uspto.gov/terms-use-uspto-websites):
- most government-produced materials on its website "are not subject to copyright restrictions within the United States";
- "The USPTO reserves the right to assert copyright protection internationally";
- they ask for an acknowledgement;
- links must not imply affiliation or endorsement.

Every report that uses the data shows: "Source: United States Patent and Trademark Office, www.uspto.gov (Trademark Case Files Dataset;
Graham, Marco and Miller 2018, doi:10.1111/jems.12035). Namentum is not affiliated with or endorsed by the USPTO." The marks shown remain their
owners'.

## C. Online services Namentum can call (no data from them is shipped)

They are called only when you start a check (`PRIVACY.md`).

| Service | When | Terms |
|---|---|---|
| IANA RDAP bootstrap (`data.iana.org`) | domain checks | public file |
| Domain registries' RDAP services (Verisign for `.com` and `.net`; Identity Digital for `.ai`; Google for `.app` and `.dev`; Public Interest Registry for `.org`; Radix for `.tech` and `.store`; CentralNic for `.xyz`) | domain checks: only the endings you tick | each registry's terms of use. Identity Digital's notice says its RDAP is "intended only for query-based access" and not for "high volume, automated" querying |
| npm registry, PyPI | package-name checks you start | their public endpoints and terms |
| EUIPO trademark search; Brave Search API | only with your own credentials | your agreement with each provider |

**Pacing.**
- **Studio check:** one RDAP request at a time to each registry server, at least 400 ms apart, only for the names you choose.
- **Check domains:** the same paced Studio adapter checks each new list, only for the endings ticked for the project; names appear first.
