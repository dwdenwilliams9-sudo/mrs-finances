# MRS Finances apps

Two installable web apps for Mines Rescue Services, published with GitHub Pages:

- `finances/` – MRS Finances (opened with the CFO's access code only)
- `staff/` – MRS Finances (Staff) (each staff member opens it with their own access code)

The figures in `data.enc.json` are encrypted (AES-256-GCM). They can only be opened in the browser with a valid access code; `keys.json` holds no codes, only the data key locked under each code (PBKDF2, 400,000 rounds).
