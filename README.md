# DeadDrop · Read it once.

Seal a note for another browser on this computer. Anyone with the complete link can open it once.

## Quick demonstration

Create a test note, copy the link into another tab and press Reveal. Try the original link again.

![Example session](preview.png)

## Run locally

Open PowerShell in this folder. Use Python 3.13. On an already configured Desktop, double-click Run.cmd. DROP_DB defaults to notes.sqlite. Tests use test-notes.sqlite.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python app.py
```

Open http://127.0.0.1:4317 and stop the process with Ctrl+C. Keep this learning application local.

## Architecture and features

Web Crypto performs AES-GCM encryption. Flask accepts encrypted envelopes and SQLite coordinates readers.

public/app.js generates a fresh key and puts it in the URL fragment. app.py deletes and returns the matching row in one SQL statement. The browser decrypts locally.

- public/index.html defines controls and labels.
- public/style.css handles responsive cards and narrow screens.
- public/app.js handles user events, results and failures.
- test.cjs drives the browser and regenerates preview.png during the demo.

### Data model

notes contains a random primary key, nonce, ciphertext with authentication tag and an expiry timestamp. Expired rows are purged on subsequent valid API calls.

### API

POST /api/seal takes JSON with base64 iv and cipher and ttl of 600, 3600 or 86400 seconds. It returns id. POST /api/open accepts id and returns iv and cipher once, then 410. Invalid envelopes return 400.

### Engineering decisions

A separate SELECT followed by DELETE could let two readers win. DELETE RETURNING allows only one retrieval.

## Tests

Install Node 24 and Microsoft Edge. Stop the app first. Use the same terminal and runtime environment as above.

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
node test.cjs
```

## Limitations and next steps

Local demo only. Delivery can fail after consumption. Links, browser history and copied messages may persist. Deletion does not guarantee forensic erasure. Before hosting I would add HTTPS, abuse limits and independent security review.

Recommended license is MIT. Review before adding a license. See [interview guide](INTERVIEW.md).
