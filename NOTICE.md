# Namentum: copyright and licence notice

Namentum, a local naming studio.
Copyright (C) 2026 Florin Iluta

Namentum's own material in this package (its code, configuration, documents and data) is licensed under the
**GNU Affero General Public License version 3 only** (SPDX identifier `AGPL-3.0-only`).

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, version 3 of the License.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License along with this program, in the file `LICENSE`. If not, see
<https://www.gnu.org/licenses/>.

## What the licence covers, file by file

`docs/FILE_LICENCES.json` lists every file of this package with its licence:

- Namentum's own code, configuration, documents and data: `AGPL-3.0-only`.
- **Third-party data keeps its own licence.** It is not relicensed under the AGPL. It includes:
  - Open English WordNet 2025 (CC BY 4.0, with the WordNet licence);
  - the CMU Pronouncing Dictionary (BSD-style);
  - a SCOWL/Hunspell English word list (the SCOWL notice);
  - an English sentiment lexicon (ODC PDDL 1.0);
  - U.S. Census Bureau name data.

  A file Namentum built from these sources names the licence of every source. `docs/THIRD_PARTY_NOTICES.md` holds the attribution each
  source asks for, and `docs/licences/` holds the licence texts.
- The licence texts and third-party notices are shipped verbatim and keep their own terms, including the AGPL text in `LICENSE`
  (Copyright (C) 2007 Free Software Foundation, Inc.).

## Using Namentum over a network

Namentum runs on your own computer. Its local web page is served only to that computer. If you **modify** Namentum and let other people use your
modified version over a network, section 13 of the AGPL requires you to offer them its complete corresponding source.

## Source form

This package is Namentum's source code: JavaScript run directly by Node.js, with no build step, neither minified nor generated. The development
comments were removed from this copy. Data files that Namentum's development tools generated ship as data; those tools are not part of this
package. Studio loads your modified JavaScript directly after restart. Run
`node namentum/app/refresh_build_records_v1.mjs` to refresh the local build manifest. `docs/MODIFYING.md` explains how to change Namentum and
run the changed program.

## Other licensing

The copyright holder may also offer Namentum under separate commercial terms, for uses that the AGPL does not suit. Such terms are not part of
this package. They do not limit anyone's rights under the AGPL.

The AGPL grants no right to use the name "Namentum" or any logo as a trademark.

## Contributions

Outside code contributions are not accepted at this time (`CONTRIBUTING.md`).

## Not legal or trademark advice

Namentum's preliminary checks (domains, software packages and the optional trademark sources) are evidence, not clearance. They are no
guarantee that a name is available or registrable.

## Patents

Section 11 of the AGPL includes a patent licence from each contributor for their contributions.
