# Changing Namentum's code

Namentum is plain JavaScript run directly by Node.js: no build step, no packages to install, nothing generated at install time. You change a
file, restart Namentum, and the changed program runs. The build manifest can be refreshed after changes (step 3 below).

## Where things are

| Folder | What it holds |
|---|---|
| `namentum/app/` | The local server (`server.mjs`), the Studio page (`studio.html`), the start program (`start_namentum.cjs`, `start_main.mjs`), the server for coding agents (`mcp.mjs`), the local HTTP checks (`local_http_security.mjs`), and `refresh_build_records_v1.mjs` (step 3) |
| `namentum/studio/` | The Studio: projects, boards, favourites, reports and deletion (`studio_local_v1.mjs`) |
| `namentum/studio/naming/` | The Studio naming engine: `fast_engine_v2.mjs` (the default engine), `fast_worker.mjs` (the process it runs in), `fast_policy_v2.mjs` (its settings), the sound lexicon (`c6e_sound_supply_v1.mjs`, `SOUND_LEXICON_C6E_V1.json`), what a brief supplies (`brief_material_*.mjs`) and the finishing rules (`c6d_finish_v1.mjs`, `c6e_finish_v1.mjs`) |
| `namentum/studio/screening/` | Preliminary checks (domains, npm, PyPI, the local USPTO index, EUIPO, web search) and the report |
| `namentum/runtime/` | The lightweight Studio host, historical evidence access, backups and recovery |
| `namentum/engine/src/` | The shared creative gate, selection and calibration; `lib/` holds brief reading, word sources, name formation and safety |
| `namentum/engine/configs/` | Shared formation configurations used by Studio |
| `namentum/engine/data/`, `namentum/studio/naming/*.json` | Word and sound data. `docs/RELEASE_DATA_LEDGER.md` gives each file's source, licence and transform |

**Safety layers.** Names are refused or warned about by the brand-safety registry (`engine/src/lib/brand_safety_v1.mjs` and its term
policy), source-lineage safety (`c51_lineage_safety_v1.mjs`), sound-donor safety (`c6n_sound_donor_safety_v1.mjs`) and visible-term safety
(`c6l_visible_term_safety_v1.mjs`). Their tests are listed in `README.md`. Keep them on in any copy you let others use.

**Comments.** This copy's development comments were removed; they record private development history. The code is otherwise identical,
token for token, to the code that was tested, and every line and column is where it was, so blank space marks where a comment stood.
Function names carry the stage that added them (for example `c6eSoundDrawV1`) and a version suffix.

## The steps

1. **Work in your own copy.** Unzip the package and make your changes there.
2. **Studio, pages, checks:** change the file, then restart Namentum (choose **Quit**, then start it again). The
   Studio engine is loaded once per start, so a change is not picked up until the restart.
3. **Refresh the build manifest** after changing source:

   ```bash
   node namentum/app/refresh_build_records_v1.mjs
   ```

   This records the modified copy's hashes. `--check` reports without writing (exit 1 if stale). It does not certify your changes or prevent Studio from running them. No deep-generation verification record is needed.
4. **Run the tests** listed in `README.md`. They need no network.
5. **Start Namentum** and use it as before.

`MANIFEST.sha256` at the top of the package describes the package as it was distributed. Nothing checks it at run time, and it no longer
matches a changed copy. Leave it, or remove it from a copy you share.

## Sharing a changed copy

You may share a changed copy under the GNU Affero General Public License version 3 only (`LICENSE`, `NOTICE.md`). Among its conditions:
- the copy carries prominent notices that you changed it, with a date;
- `NOTICE.md`, `LICENSE`, `docs/THIRD_PARTY_NOTICES.md` and `docs/licences/` stay with it. Third-party data keeps its own licence;
- if people use your changed copy over a network, you must offer them its source (section 13).

The licence grants no right to use the name "Namentum" as a trademark.

## Not in this package

- **The development tools that generated the data files.** The data files ship in the form Namentum reads and edits;
  `docs/RELEASE_DATA_LEDGER.md` records each file's source, transform and hash.
- **The retired deep controller and private research fixtures.**
- **The development history** and the development comments.
