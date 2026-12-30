# MRS Finances apps

Two installable web apps for Mines Rescue Services, published with GitHub Pages:

- `finances/` – MRS Finances (opened with the CFO's access code only)
- `staff/` – MRS Finances (Staff) (each staff member opens it with their own access code)

The figures in `data.enc.json` are encrypted (AES-256-GCM). They can only be opened in the browser with a valid access code; `keys.json` holds no codes, only the data key locked under each code (PBKDF2, 400,000 rounds).

## Offline (keep this when updating the apps)

`sw.js` keeps each app's files in that app's own browser database, not in the shared cache. All apps on this web address share one cache, so an app must never delete caches it did not create; that emptied the offline copies of the other apps before version 14. "Update app" in `index.html` also clears only `mrs-offline-` caches. The two `sw.js` files are identical.

## Device key (keep this when updating the apps)

When a `keys.json` has a `dk` entry, the access code alone no longer opens the figures. The code opens an inner key; the inner key together with the device key (25 characters, kept on each device, never on GitHub) opens the data key (`DK.dataKey`). `finances/keys.json` also holds `sec` (the TEAM inner key and both device keys, locked with the PRIVATE data key) and `rev` (goes up with every new key; publishing is refused when it does not match). The blocks `var DK`, `secure()`, `sameKeys()` and the `#ldkl` / `#gdkl` login fields must stay in every new version of both `index.html` files, otherwise nobody can open the apps. Build new versions from the files in this repository, not from an older copy.

## Amounts in R'000 or Full Rand (keep this when updating the apps)

R'000 is the default on every tab; Full Rand is the option (the unit bar above each tab, `mrs-unit` on the device). New code must show money through `rvR` / `fmtR` (table cells), `rvK` / `rvM` (tiles, headings and sentences), `fmtS` (graph labels) or `rvRx` (exact Rand: hover boxes and unit prices), and take its caption from `uCap()`.

The AFS follows the same switch. `inK()` makes the R'000 copy from the Full Rand workbook when it is needed: only the number formats (`#,##0,`), the captions and the sentences with amounts change, so the Excel cells keep their exact values. Publishing always sends the Full Rand files. Signed prior-year PDFs are never changed.

## Balances come from the Statement of Earnings (keep this when updating the apps)

Every balance or income figure that is in the Statement of Earnings workbooks must be read from them on every tab, never from the monthly review workbook (`rvSoe`, `rvSoeDash`, `rvSoeSec`, `rvSoeStn`). The review workbook supplies only what the Statement of Earnings does not hold (age analysis, receipts, orders, stock per station). `rvSoeCheck` lists the differences between the two on the Exceptions tab.

## Loaded files

- Files loaded on Data Input are kept in the device database (IndexedDB `mrs-afs`), not in localStorage. The Statement of Earnings workbooks themselves are kept too (`src:fin:*`): when `finFrom` reads more from them, raise `FINPARSE.V` and the app reads the kept workbooks again itself. Do not ask for files that were already loaded.
- The AFS uses only trial balances of its own year (`Control!C4`); files of another year are refused (`cleanInputs`, `takeFiles`), and a new file never puts the other entities back (`baseInputs`).
- Change `__mrsBuild` with every update, so that open apps offer "Update now".
