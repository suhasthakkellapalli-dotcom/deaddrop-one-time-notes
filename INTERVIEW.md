# Learning DeadDrop

## First walkthrough

1. Create a test note, copy the link into another tab and press Reveal. Try the original link again.
2. Open public/app.js and trace the handler. public/app.js generates a fresh key and puts it in the URL fragment. app.py deletes and returns the matching row in one SQL statement. The browser decrypts locally.
3. Follow the data. notes contains a random primary key, nonce, ciphertext with authentication tag and an expiry timestamp. Expired rows are purged on subsequent valid API calls.
4. Read test.cjs and change a sample input. Predict the result before running it.

## One-minute pitch

I built DeadDrop to help users seal a note for another browser on this computer. Anyone with the complete link can open it once. Web Crypto performs AES-GCM encryption. Flask accepts encrypted envelopes and SQLite coordinates readers. public/app.js generates a fresh key and puts it in the URL fragment. app.py deletes and returns the matching row in one SQL statement. The browser decrypts locally. A separate SELECT followed by DELETE could let two readers win. DELETE RETURNING allows only one retrieval. For a quick demo, here is what I would do. Create a test note, copy the link into another tab and press Reveal. Try the original link again. I used browser automation to check the main workflow and a narrow screen. Local demo only. Delivery can fail after consumption. Links, browser history and copied messages may persist. Deletion does not guarantee forensic erasure. Before hosting I would add HTTPS, abuse limits and independent security review.

## Interview practice

### 1. What problem does it solve?

Seal a note for another browser on this computer. Anyone with the complete link can open it once.

### 2. What would you show a first-time user?

Create a test note, copy the link into another tab and press Reveal. Try the original link again.

### 3. What technologies did you choose?

Web Crypto performs AES-GCM encryption. Flask accepts encrypted envelopes and SQLite coordinates readers.

### 4. Where do you start reading?

Start with public/index.html and locate the control for the demo. Find its event handler in public/app.js.

### 5. How does data move?

public/app.js generates a fresh key and puts it in the URL fragment. app.py deletes and returns the matching row in one SQL statement. The browser decrypts locally.

### 6. What gets stored?

notes contains a random primary key, nonce, ciphertext with authentication tag and an expiry timestamp. Expired rows are purged on subsequent valid API calls.

### 7. How does the UI communicate?

POST /api/seal takes JSON with base64 iv and cipher and ttl of 600, 3600 or 86400 seconds. It returns id. POST /api/open accepts id and returns iv and cipher once, then 410. Invalid envelopes return 400.

### 8. What was a tricky part?

A separate SELECT followed by DELETE could let two readers win. DELETE RETURNING allows only one retrieval.

### 9. Why a fragment?

The browser omits the fragment from HTTP requests, so the app can read the key locally.

### 10. What grants access?

Possession of the complete link. There is no identity check.

### 11. Why require a button?

Previewing the page should not spend the single retrieval.

### 12. How do you test expiry?

Insert a record with an expiry in the past and assert HTTP 410.

### 13. How would you reproduce the demo?

Create a test note, copy the link into another tab and press Reveal. Try the original link again.

### 14. How do you test the interface?

Run node test.cjs. Playwright starts the app, drives Edge, checks for uncaught page errors and checks horizontal overflow at 390 pixels.

### 15. What is a limitation?

Local demo only. Delivery can fail after consumption. Links, browser history and copied messages may persist. Deletion does not guarantee forensic erasure.

### 16. What would you build next?

Before hosting I would add HTTPS, abuse limits and independent security review.
