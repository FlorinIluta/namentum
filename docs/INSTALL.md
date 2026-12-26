# Install, first run, update, reset and uninstall

Namentum runs on your own computer, in your web browser. It needs **Node.js 22.13 or newer** and nothing else. Nothing is installed from a
package registry, it needs no account and no AI key, and Namentum makes no network connection until you start a check or tick a domain ending
(`PRIVACY.md`).

## What you need

- **Node.js 22.13 or newer.** Use the installer from <https://nodejs.org> (the LTS version is fine).
- **Memory.** 8 GB or more is recommended. The Studio's naming worker uses about 2–3 GB once ready. Deep search is retired; no heap increase is required.
- **Disk.** About 100 MB for Namentum itself (55 MB as a ZIP). Your projects need little space. The optional USPTO trademark index needs about
  3 GB, plus 5 GB free while it is built (`USPTO_LOCAL_INDEX.md`).
- **A current browser:** Chrome, Edge, Firefox or Safari.

## Install

Extract the whole zip file into a folder you like, for example in Documents. A path with spaces is fine. Do not start Namentum from inside
the zip file.

## Start Namentum

The start files are at the top of the extracted folder.

### Windows

1. Double-click `Start Namentum.cmd`.
2. A small window says "Namentum is opening in your browser..." and closes by itself. Namentum opens in your default browser.

Windows can warn about an unknown publisher, because the app is not signed. Continue only if you downloaded Namentum from our GitHub page.

### macOS

1. Double-click `Start Namentum.command`. Terminal opens for a moment and Namentum opens in your browser. You can close the Terminal window.
2. The first time, macOS can say that it cannot verify the developer. Open **System Settings**, **Privacy & Security**, and choose
   **Open Anyway** (on older versions: right-click the file, choose **Open**, then **Open** again). Do this only if you downloaded Namentum
   from our GitHub page.

### Linux

From a terminal in the extracted folder:

```bash
./start-namentum.sh
```

Namentum opens in your browser and keeps running in the background; you can close the terminal.

Starting Namentum again while it is running opens the page that is already there. Starting a different copy, for example a new version, stops
the one that is running first; a list that it is making is finished.

## First run

- Type one to five keywords, for example `momentum name`, and press Enter. Two short words work best. The line under them, "What is it?", is optional: it helps Namentum pick the
  right meaning of your keywords.
- The engine gets ready while you type, so the first list usually takes a few seconds; just after a start it can take up to about 20 seconds.
- Namentum is served at <http://127.0.0.1:41737/>. If another program uses that port, Namentum picks the next free one, up to 41747.

## Stop Namentum

Choose **Quit** on the Namentum page. Namentum also stops by itself about a minute after its last page is closed. When a page disappears
without closing normally (the browser crashed, or was ended with its own Quit command), it stops after 30 minutes. Your work is saved as you go.
Domain checks that were not finished go on when you open the project again.

## Run it from a terminal instead

`node namentum/app/server.mjs` runs Namentum in the terminal window, with its messages; Ctrl+C stops it.

## Where your data is

| System | Namentum data folder |
|---|---|
| Windows | `%LOCALAPPDATA%\Namentum` (for example `C:\Users\<you>\AppData\Local\Namentum`) |
| macOS and Linux | `$XDG_DATA_HOME/Namentum`, by default `~/.local/share/Namentum` |

To use another folder, set `NAMENTUM_DATA_ROOT` before starting Namentum. If you used a test version from before the first release, Namentum
keeps using the data folder that version made and never moves it.

## Export and back up

- **A project's names:** under **Downloads**, the CSV files hold the shortlist or all names, and the **Evidence report** is a page that you can
  save or print.
- **A Studio project:** download its **Project data**; it holds every list with the text and settings it was made from.
- **Results saved by older versions:** open them in Projects and download the original CSV or ZIP file when there is one.
- **Everything:** stop Namentum and copy the whole Namentum data folder.

## Delete a project

Studio: open **Projects**, choose **Delete** next to a project, and confirm. Namentum deletes the project and the reports saved for it from
this computer.

## Reset Namentum

Stop Namentum, then delete (or rename) the Namentum data folder. The next start begins with no projects.

## Update Namentum

Back up the data folder. Extract the new version into its own folder and start it: it stops the old version if that is still running, and
uses the same data folder. Keep the old copy until you have checked your saved projects; then delete its folder.

## Uninstall

1. Stop Namentum.
2. Delete the Namentum application folder.
3. To remove your projects and settings too, delete the Namentum data folder.

Namentum installs nothing else: no service, no background task, no registry entry and no shortcut. Node.js stays installed; remove it
separately if you no longer need it.

## If something goes wrong

| What you see | What to do |
|---|---|
| "Namentum needs Node.js" or "Namentum needs version 22.13 or newer" | Install the newest Node.js from <https://nodejs.org>, then start Namentum again |
| "Namentum is still inside the zip file" | Right-click the zip file, choose **Extract All**, and start Namentum from the new folder |
| "Namentum could not start" | Restart your computer and try again. The reason is in `logs/namentum.log` in the data folder; the message shows its full path |
| "Another copy of Namentum is still open" | Choose **Quit** on its page, then start Namentum again |
| "Another copy of Namentum is still making names" | Wait until its list is done, then start Namentum again |
| The browser does not open | Open the address the message shows, usually <http://127.0.0.1:41737/> |
| The page says that Namentum has stopped or is not answering | Double-click the start file again, then reload the page |
| "Some Namentum files were changed or damaged" | Download Namentum again and extract the whole zip file. Your projects are kept in the data folder |
| Naming is interrupted | Saved lists remain. Start Namentum again and make another list |
| A check says "Incomplete", "Unknown" or "could not be reached" | The registry did not answer or you are offline; the sentence under the name says which. Unknown is never "available"; check again later |
