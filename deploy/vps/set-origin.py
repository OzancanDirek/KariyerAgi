#!/usr/bin/env python3
"""Set the canonical HTTPS origin without exposing other environment values."""

import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path


domain = sys.argv[1].strip().lower() if len(sys.argv) == 2 else ''
if not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}', domain):
    raise SystemExit('Geçerli bir alan adı girilmedi; ayar değişmedi.')

env_path = Path('/etc/careerpath/api.env')
rows = env_path.read_text().splitlines()
updated = [
    'Web__Origin=https://' + domain if row.startswith('Web__Origin=') else row
    for row in rows
]
if updated == rows:
    print('Web adresi zaten güncel.')
    raise SystemExit(0)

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
print('Web adresi güncellendi ve API yeniden başlatıldı.')
