"""Vor jedem Hochladen ausführen: trägt Dateiliste und Version in sw.js ein, damit Geräte das Update erkennen."""
import hashlib, json, re
from pathlib import Path
W = Path(__file__).resolve().parent.parent
D = sorted(p.relative_to(W).as_posix() for p in W.rglob('*') if p.is_file() and p.suffix in {'.html', '.css', '.js', '.json', '.png', '.woff2', '.webmanifest'} and not {'.git', 'werkzeug', 'ocr'} & set(p.relative_to(W).parts) and p.name != 'sw.js')
sw = (W / 'sw.js').read_text(encoding='utf-8')
rest = re.sub(r"const VERSION = '.*?';\nconst DATEIEN = .*?;\n", '', sw, flags=re.S)
v = hashlib.sha256(rest.encode() + b''.join(n.encode() + (W / n).read_bytes() for n in D)).hexdigest()[:10]
sw = re.sub(r"const VERSION = '.*?';\nconst DATEIEN = .*?;\n", lambda m: f"const VERSION = '{v}';\nconst DATEIEN = {json.dumps(['./'] + [n for n in D if n != 'index.html'])};\n", sw, flags=re.S)
(W / 'sw.js').write_text(sw, encoding='utf-8'); print(v, len(D), 'Dateien')
