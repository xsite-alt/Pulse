"""Build offline and Pages editions from the unpacked Chrome extension."""
import base64
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

root = Path(__file__).resolve().parents[1]
src = root / 'extension'
docs = root / 'docs'
out = docs / 'downloads'
out.mkdir(exist_ok=True, parents=True)
manifest = json.loads((src / 'manifest.json').read_text(encoding='utf8'))
version = manifest['version']
label = version.removesuffix('.0') if version.count('.') == 2 else version
template = (root / 'tools/site.template.html').read_text(encoding='utf8')
if f'Pulse {label}<' not in template or version not in template:
    raise SystemExit('Update version, supported versions and release notes in site.template.html')
files = sorted(p for p in src.iterdir() if p.is_file() and p.suffix in {'.txt','.png','.js','.html','.json','.css'})
encode = lambda data: base64.b64encode(data).decode('ascii')
archive = out / f'Pulse-{label}.zip'
with ZipFile(archive, 'w') as z:
    for f in files:
        item=ZipInfo('Pulse/'+f.name)
        item.external_attr=0o100644 << 16
        z.writestr(item,f.read_bytes(),compress_type=ZIP_DEFLATED)
icon = (src / 'icon.png').read_bytes()
(docs / 'assets').mkdir(exist_ok=True)
(docs / 'assets/favicon.png').write_bytes(icon)
data = {p.name:encode(p.read_bytes()) for p in files}
page = template.replace('PAYLOAD', json.dumps(data, separators=(',',':')))
(docs / 'index.html').write_text(page.replace('ZIP_URL','downloads/'+archive.name).replace('ICON_URL','assets/favicon.png'),encoding='utf8')
offline = page.replace('ZIP_URL','data:application/zip;base64,'+encode(archive.read_bytes())).replace('ICON_URL','data:image/png;base64,'+encode(icon))
(out / f'Pulse-Update-{label}.html').write_text(offline,encoding='utf8')
print('Built Pulse',version)
