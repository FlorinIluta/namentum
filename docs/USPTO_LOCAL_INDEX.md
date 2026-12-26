# Optional: add the USPTO trademark snapshot to Namentum's checks

Namentum's **Check** can also search a copy of the US trademark register on your own computer. You build that copy once, from the free
official files. It is optional: without it, reports say "Not checked" for US trademarks.

**What you get.** For each name you check, Namentum looks for marks with:
- the same spelling, including a mark written with its corporate word (LUMA CO and Lumaco);
- the same consonant sound pattern (a weaker match);
- a spelling one letter away;
- for names of 7 or more letters, a spelling two letters away, among marks that share the name's first two or last two letters.

Each record shows its serial and registration numbers, its recorded dates (filed, registered, renewed, abandonment, cancellation), its
classes and a link to its current status at the USPTO. The report counts all the similar records the snapshot holds, not only those it
lists. Each lookup reads up to 20,000 records; beyond that the report says "at least".

**What you do not get.**
- **Recent filings.** The latest official release (2023) ends in **March 2024**. Anything filed later is missing, and every result says
  so. For recent filings, use the USPTO's own trademark search.
- **Other marks.** Design-only marks without text, state trademarks and common-law use are not covered. Goods and services are listed,
  not compared.
- **Clearance.** This is not clearance and not legal advice.

## 1. Download two files

1. Open the USPTO dataset page:
   <https://www.uspto.gov/ip-policy/economic-research/research-datasets/trademark-case-files-dataset>.
2. In the **2023** column, download **CSV** for the `case_file` row (about 414 MB) and **CSV** for the `intl_class` row (about 81 MB). The
   page explains how its download links work. The same files are listed on the USPTO Open Data Portal, which may ask you to sign in.
3. Keep the files as downloaded (`case_file.csv.zip` and `intl_class.csv.zip`). **Do not unzip them.** Namentum reads the ZIP files directly
   and checks them.

## 2. Build the index (one command)

Run from the folder that contains `namentum`, with Namentum stopped. Building needs **5 GB of free disk** (8 GB when replacing an older index)
and about 1 GB of memory. On a typical computer it takes 5–10 minutes.

**Windows (PowerShell):**
```powershell
node namentum\studio\screening\uspto_bulk_v1.mjs ingest --case-file "$HOME\Downloads\case_file.csv.zip" --classes "$HOME\Downloads\intl_class.csv.zip" --release 2023 --db "$env:LOCALAPPDATA\Namentum\screening\uspto_case_files.sqlite" > uspto_build_record.json
```

**macOS / Linux:**
```bash
node namentum/studio/screening/uspto_bulk_v1.mjs ingest --case-file ~/Downloads/case_file.csv.zip --classes ~/Downloads/intl_class.csv.zip --release 2023 --db "${XDG_DATA_HOME:-$HOME/.local/share}/Namentum/screening/uspto_case_files.sqlite" > uspto_build_record.json
```

The `--db` path is where Namentum looks: `<Namentum data folder>/screening/uspto_case_files.sqlite`. If you moved your data folder with
`NAMENTUM_DATA_ROOT`, use that folder instead.

**How the build installs.**
- The build writes `uspto_case_files.sqlite.building`. It renames it over the old index only when the build is complete and has passed
  the release check below.
- A failed or interrupted build leaves the previous index untouched.
- If the final rename fails (for example because another program holds the file), the finished build is kept under the `.building` name,
  and the message says what to do.

## 3. Check the build

`uspto_build_record.json` should show:
- `"case_file_rows_match": true` and `"intl_class_rows_match": true`: the row counts equal the USPTO's own published figures;
- `"release_verified": "1"`;
- `malformed_records` and `unterminated_records` both `"0"`.

**If a check fails, nothing is installed.** The command prints an ERROR and exits with code 2. The download may be damaged; download the
files again. `--accept-count-mismatch` installs such a build anyway. Every result then says "Coverage UNVERIFIED" and shows no coverage
dates.

To try one search:
```bash
node namentum/studio/screening/uspto_bulk_v1.mjs check --db <the --db path above> --name Nike
```

## 4. Source and rights (shown in every report)

"Source: United States Patent and Trademark Office, www.uspto.gov (Trademark Case Files Dataset; Graham, Marco and Miller 2018,
doi:10.1111/jems.12035). Namentum is not affiliated with or endorsed by the USPTO."

According to the USPTO's terms, its government-produced materials are not subject to copyright within the United States, and the USPTO
reserves copyright outside it. The marks shown remain their owners'. Namentum does not ship USPTO data: you download it yourself, under the
USPTO's terms.

To remove the index, delete `uspto_case_files.sqlite` from the `screening` folder of your Namentum data folder.
