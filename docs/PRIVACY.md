# Privacy, network and data location

**Namentum runs on your computer.**
- No account, no AI key. It sends no analytics or telemetry.
- It does not check for updates and does not contact its authors.
- What you type and the names it makes stay in the Namentum data folder on this computer.
- Network use happens only when you start one of the actions below.

## What Namentum stores, and where

| System | Namentum data folder |
|---|---|
| Windows | `%LOCALAPPDATA%\Namentum` |
| macOS and Linux | `$XDG_DATA_HOME/Namentum`, by default `~/.local/share/Namentum` |

`NAMENTUM_DATA_ROOT` moves the data folder.

| In the data folder | What it is |
|---|---|
| `studio/projects/` | Studio projects: your description, keywords and words to avoid, the lists of names, favourites and check results |
| `studio/reports/` | Reports you made (HTML and JSON) |
| `studio/settings.json` | The domain endings you ticked last, and dark or light mode |
| `logs/namentum.log` | Start, stop and error messages of the program on this computer |
| `projects/`, `runs/`, `exports/`, `backups/` | Projects and results of older versions, and backups |
| `screening/uspto_case_files.sqlite` | Only if you build it: the optional USPTO trademark index (`USPTO_LOCAL_INDEX.md`) |

## When Namentum uses the network

| You choose to | Namentum contacts | What they receive |
|---|---|---|
| Tick one or more endings under **Check domains** (none is ticked at first; your last choice also starts the next project) | The RDAP service of each ticked ending's registry, found through IANA's public bootstrap file (`data.iana.org`): Verisign (`.com`, `.net`), Identity Digital (`.ai`), Google (`.app`, `.dev`), Public Interest Registry (`.org`), Radix (`.tech`, `.store`), CentralNic (`.xyz`) | Each name with each ticked ending, for example `example.com`: for all names of every new list, for the names already shown when you tick one more ending, and for your shortlist when you choose **Check**. Requests are paced, one at a time. Your keywords and your description are not sent |
| Check names (Studio **Check**) | The public npm and PyPI registries | The names you check |
| Check names, with your own EUIPO or web-search credentials configured | The EUIPO trademark search, or the web-search provider | The names you check |

**From a coding agent.** The agent server makes no network request unless the agent asks for a check: `check_names`, or `check_domains` in
`suggest_names`. The same registries then receive the names, never your keywords or description. It saves nothing and does not open your Studio
projects. The agent itself can send your request and the names to its own provider; that is between you and the agent.

Each of these services has its own terms and privacy policy. Namentum sends no other data and runs no other network request. Without a
network connection, naming works fully; checks then say they could not reach the source. **Unknown** is never "available".

The "updates" signup form is turned off in this package.

## Deleting your data

- **One Studio project:** open **Projects**, choose **Delete** and confirm. The project and its saved reports are deleted.
- **Everything:** stop Namentum and delete the Namentum data folder (`INSTALL.md`, "Reset Namentum").

## The local web page

Namentum's page is served by Namentum itself at `127.0.0.1`, which only this computer can reach. Other people on your network cannot open it. See
`SECURITY.md` for what that does and does not protect.
