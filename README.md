# Namentum

**The naming engine that named itself.** Type a few keywords and get a list of names with the reason behind each one.
One keyword is enough, two work best, five is the most.
It is free, open source and runs on your own computer.

![Namentum Studio: a list of names for a bakery, each with how it was made](.github/images/studio.png)

- **Every name explains itself.** You see which words it came from and how they were joined.
- **No account, no AI key.** It works offline. Nothing is sent anywhere unless you ask for a check.
- **Fast.** Once the engine is warm, a list takes a few seconds.
- **Checks built in.** Nine domain endings, from `.com` and `.ai` to `.store`, and npm and PyPI. They are evidence, not legal clearance.
- **Made with online products in mind:** AI tools, apps, developer tools, shops and agencies, as well as bakeries.

## How it got its name

We needed a name for a naming engine, so we asked the engine. It gave us one we loved. Then a trademark search found a very similar
name, filed for the same kind of product, so we dropped it.

So we tried more pairs of keywords. With **momentum** and **name**, this name came third on the first list.

![The list where the engine found its own name](.github/images/named-itself.png)

Two lessons we kept: **two short words work best**, and **check before you fall in love**.

## Start in three steps

1. Install **Node.js** (22.13 or newer) from <https://nodejs.org>. Nothing else is needed.
2. **[Download Namentum](https://github.com/floriniluta/namentum/archive/refs/heads/main.zip)** (zip, about 55 MB) and extract the whole zip file.
3. Open the new folder and start it:
   - **Windows:** double-click `Start Namentum.cmd`;
   - **macOS:** double-click `Start Namentum.command` (the first time, macOS asks you to allow it: `docs/INSTALL.md`);
   - **Linux:** run `./start-namentum.sh`.

Namentum opens in your browser. Type one or more keywords and press Enter. That's it.

Choose **Quit** on its page to stop it; it also stops by itself about a minute after you close its last page.

**Windows** can warn about an unknown publisher, because the app is not signed. If you downloaded it from our GitHub page, choose **More info**, then
**Run anyway**.

Full instructions, troubleshooting, update, reset and uninstall: `docs/INSTALL.md`.

## Use it from your AI agent

Paste this into your coding agent:

```text
Set up Namentum from https://github.com/floriniluta/namentum by following AGENT_SETUP.md, then find a name for this project.
```

It gives the agent two tools, `suggest_names` and `check_names`. Or add them yourself, with one line. `<folder>` is the folder where you keep
Namentum.

| Agent | One line |
|---|---|
| Claude Code (2.1.275 or newer) | `/plugin install namentum --marketplace floriniluta/namentum` |
| Codex and the ChatGPT desktop app (they share settings) | `codex mcp add namentum -- node "<folder>/namentum/app/mcp.mjs"` |
| Gemini CLI | `gemini extensions install https://github.com/floriniluta/namentum` |
| Grok Build desktop app (formerly Cursor) | the entry below, in `~/.cursor/mcp.json` (the file kept its old name) |
| Grok Build in the terminal | `grok mcp add namentum -- node "<folder>/namentum/app/mcp.mjs"` |
| Antigravity and other MCP clients | the entry below, in the agent's own MCP settings |

```json
{"mcpServers": {"namentum": {"command": "node", "args": ["<folder>/namentum/app/mcp.mjs"]}}}
```

**Tested on 27 December 2026**, the first three in the agent's own Linux cloud environment and Grok Build on a Windows PC:

- **Claude Code:** followed the sentence above, set Namentum up and suggested names for a project.
- **Codex in ChatGPT:** found both tools, made names and checked a live domain.
- **Google Antigravity:** set Namentum up, made names, and all the server's tests passed.
- **Grok Build desktop app (formerly Cursor):** set Namentum up on Windows without Git, made a list of names and loaded both tools.

Gemini CLI and Grok Build in the terminal follow their own documentation, but we have not tried them yet. Every way needs Node.js 22.13 or newer. Gemini CLI no
longer works with a free or Google AI Pro or Ultra account.

**What the agent needs:** it must be able to run programs, on your computer or in its own cloud environment. A plain chat without that cannot
start Namentum; use the app itself there. In a cloud environment you may have to set it up again for each new session.

## What it does

- **Studio**, one page for everything:
  - one to five keywords, then **Generate names**; one line that says what it is helps, but is optional;
  - **More names**, **More like this** and words to avoid;
  - favourites, **Compare**, preliminary **Check**;
  - **CSV** downloads and a **report**;
  - projects kept on your computer, which you can delete.
- **More options** on the same page: words to avoid, direction and maximum length.
- **Check domains:** tick `.com`, `.ai`, `.app`, `.dev`, `.net`, `.org`, `.tech`, `.xyz` or `.store`. **All** turns them all on or off. Every name in a new
  list is then checked after the names appear. Nothing is ticked at first, and nothing is sent while nothing is ticked.
- Change the keywords or the text and press Enter for a new list. Earlier lists stay, with the words they were made from.
- **Preliminary checks**, which are evidence, not clearance:
  - domains, by registry RDAP lookups;
  - npm and PyPI;
  - optionally a US trademark snapshot you build yourself from the official USPTO files (`docs/USPTO_LOCAL_INDEX.md`);
  - EU trademarks and web search with your own credentials.

  "Looks free" means that the registry has no record of the domain; only a registrar can confirm that you can buy it. "Unknown" is never "free".
- **Safety and provenance:**
  - every name says how it was made, from its recorded sources;
  - names that show or are built from terms on Namentum's safety lists (sexual terms, slurs and the like) are refused, and milder words are
    shown with a warning;
  - sound-first coinages are refused when they would be heard as a slur, an offensive term, or an insult or identity word you did not
    give.

  These are automatic checks, not a guarantee.

What Namentum does **not** do: clear trademarks, predict registrability, or guarantee that a domain, package or handle can be obtained. Namentum's
names have no independent human quality evaluation yet: some lists are good, some miss the point. A second keyword usually helps.

## Documents

| Document | What it covers |
|---|---|
| `docs/INSTALL.md` | Install and first run on Windows, macOS and Linux; data folder; export, reset, update, uninstall; troubleshooting |
| `docs/PRODUCT_GUIDE.md` | How Studio and its controls work; checks and their statuses |
| `AGENT_SETUP.md` | Instructions that a coding agent follows to set up Namentum |
| `docs/PRIVACY.md` | What is stored where, and exactly when Namentum uses the network |
| `docs/SECURITY.md` | The local server, keys, and how to report a vulnerability |
| `docs/USPTO_LOCAL_INDEX.md` | The optional US trademark snapshot |
| `docs/MODIFYING.md` | Where the code is, and how to change it and run the changed program |
| `NOTICE.md`, `LICENSE` | Copyright and licence: AGPL-3.0-only |
| `docs/THIRD_PARTY_NOTICES.md`, `docs/licences/` | Third-party data, attribution, licence texts |
| `docs/FILE_LICENCES.json` | The licence of every file |
| `docs/RELEASE_DATA_LEDGER.md` | Every data file with its source, licence, transform and hash |
| `CONTRIBUTING.md` | Outside code contributions are not accepted at this time |

## Tests

<details>
<summary>Commands to run the tests</summary>

From the unzipped folder (no network needed):

```bash
node namentum/studio/test_studio_v1.mjs
```

```bash
node namentum/studio/test_studio_c6l.mjs
```

```bash
node namentum/app/test_refresh_build_records_v1.mjs
```

```bash
node namentum/app/test_c6v_first_user.mjs
```

```bash
node namentum/app/test_start_namentum.mjs
```

```bash
node namentum/app/test_package_start.mjs
```

```bash
node namentum/app/test_mcp.mjs
```

```bash
node namentum/studio/screening/test_screening_v2.mjs
```

```bash
node namentum/studio/screening/test_screening_c6s.mjs
```

The Studio engine tests below load the real naming engine and need about 2 GB of memory:

```bash
node namentum/studio/naming/test_public_studio_c6p.mjs
```

```bash
node namentum/studio/naming/test_c6n_donor_studio.mjs
```

This one loads two engines and needs about 4 GB:

```bash
node namentum/studio/naming/test_c6l_visible_term_studio.mjs
```

On GitHub, the workflow **Start test** (`.github/workflows/start-test.yml`) starts Namentum and its agent server on Windows, macOS and Linux. It runs only when
someone starts it by hand.

The engine can also be used from code:
`import {createFastEngineV2} from './namentum/studio/naming/fast_engine_v2.mjs'`, then
`await (await createFastEngineV2()).generate({input: 'your brief', seed: 1})`. The same input and seed give the same
board.

</details>

## Licence, support and credits

**Free and open source.** You can use, change and share Namentum under the **GNU Affero General Public License version 3 only**
(`AGPL-3.0-only`; `LICENSE`, `NOTICE.md`). The licence covers the program, not the names you make with it. If you modify Namentum and let others
use it over a network, you must offer them your modified source (`docs/MODIFYING.md`).

**As it is.** Namentum comes with no warranty, no support and no promise of updates or fixes. Pull requests and other outside code are not
accepted (`CONTRIBUTING.md`). You are welcome to make your own version under the same licence.

**Thank you.** Namentum runs on Node.js and uses no other software packages. Its words and sounds build on the work of others: Open English
WordNet and Princeton WordNet, the CMU Pronouncing Dictionary, the SCOWL word list, the Google Books Ngram data, the English sentiment lexicon of
Pattern (University of Antwerp) and the U.S. Census Bureau names data. Each keeps its own licence: `docs/THIRD_PARTY_NOTICES.md`.
