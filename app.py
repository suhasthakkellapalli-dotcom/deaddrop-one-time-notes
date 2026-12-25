import secrets
import sqlite3
import time
from base64 import b64decode
from contextlib import closing
import os

from flask import Flask, request

app = Flask(__name__, static_folder='public', static_url_path='')


@app.before_request
def local_only():
    if request.host != '127.0.0.1:4317' or request.headers.get('Sec-Fetch-Site') == 'cross-site' and request.path.startswith('/api'):
        return {'error': 'Local requests only'}, 403


@app.after_request
def headers(response):
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Content-Security-Policy'] = "default-src 'self'; frame-ancestors 'none'; base-uri 'none'"
    return response


@app.get('/')
def index():
    return app.send_static_file('index.html')


app.config['MAX_CONTENT_LENGTH'] = 16000
database = os.getenv('DROP_DB', 'notes.sqlite')
with closing(sqlite3.connect(database)) as db:
    db.execute('CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, iv TEXT, cipher TEXT, expires INTEGER)')


@app.post('/api/<action>')
def drop(action):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {'error': 'Expected JSON'}, 400
    with closing(sqlite3.connect(database)) as db, db:
        now = int(time.time())
        db.execute('DELETE FROM notes WHERE expires <= ?', (now,))
        if action == 'seal':
            try:
                iv, cipher, ttl = data['iv'], data['cipher'], data['ttl']
                if len(b64decode(iv, validate=True)) != 12 or not 16 < len(b64decode(cipher, validate=True)) <= 8016 or ttl not in (600, 3600, 86400):
                    raise ValueError
            except (KeyError, TypeError, ValueError):
                return {'error': 'Invalid envelope'}, 400
            token = secrets.token_hex(24)
            db.execute('INSERT INTO notes VALUES(?,?,?,?)', (token, iv, cipher, now + ttl))
            return {'id': token}
        if action == 'open' and isinstance(data.get('id'), str):
            row = db.execute('DELETE FROM notes WHERE id=? AND expires>? RETURNING iv,cipher', (data['id'], now)).fetchone()
            if row:
                return {'iv': row[0], 'cipher': row[1]}
            return {'error': 'Already opened, expired or unknown.'}, 410
        return {'error': 'Invalid request'}, 400


if __name__ == "__main__":
    app.run(port=4317)
