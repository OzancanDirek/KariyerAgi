#!/usr/bin/env python3
"""Install a Supabase secret key supplied on stdin without printing it."""

import os
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path


env_path = Path('/etc/careerpath/api.env')
secret = sys.stdin.read().strip()
if not secret.startswith('sb_secret_') or len(secret) < 25 or '\n' in secret:
    raise SystemExit('Geçerli bir Supabase secret key panoda bulunamadı; ayar değişmedi.')

rows = env_path.read_text().splitlines()
settings = dict(row.split('=', 1) for row in rows if '=' in row)
url = settings['Supabase__Url'] + '/rest/v1/meslekler?select=id&limit=1'
request = urllib.request.Request(
    url,
    headers={'apikey': secret, 'Authorization': 'Bearer ' + secret},
)
try:
    with urllib.request.urlopen(request, timeout=12) as response:
        if response.status != 200:
            raise SystemExit('Supabase anahtarı doğrulanamadı; ayar değişmedi.')
except urllib.error.HTTPError as error:
    raise SystemExit(f'Supabase anahtarı reddedildi ({error.code}); ayar değişmedi.') from None

updated = [
    'Supabase__SecretKey=' + secret if row.startswith('Supabase__SecretKey=') else row
    for row in rows
]
fd, temp_path = tempfile.mkstemp(prefix='api.env.', dir=env_path.parent)
try:
    os.fchmod(fd, 0o600)
    with os.fdopen(fd, 'w') as output:
        output.write('\n'.join(updated) + '\n')
    os.replace(temp_path, env_path)
finally:
    if os.path.exists(temp_path):
        os.unlink(temp_path)

subprocess.run(
    ['docker', 'compose', '-f', '/opt/careerpath/deploy/vps/compose.yaml',
     'up', '-d', '--force-recreate', 'api'],
    check=True,
)
print('Anahtar doğrulandı ve API yeniden başlatıldı.')
