"""Assemble an unsigned Windows x64 folder using the locked Electron release."""
import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

root = pathlib.Path(__file__).resolve().parents[1]
electron = root / 'node_modules' / 'electron'
version = json.loads((electron / 'package.json').read_text())['version']
source = f'electron-v{version}-win32-x64.zip'
dest = pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root / 'release'
dest.mkdir(exist_ok=True, parents=True)
archive = pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else dest / source
if not archive.exists():
    subprocess.run(['curl','-fLsS',f'https://github.com/electron/electron/releases/download/v{version}/{source}','-o',str(archive)],check=True)
checksums = json.loads((electron / 'checksums.json').read_text())
if hashlib.sha256(archive.read_bytes()).hexdigest() != checksums[source]:
    raise ValueError('Electron archive does not match the installed release.')
target = dest / 'Unified-Desktop-2-Alpha16-Windows-x64.zip'
assets = [root / name for name in ['package.json','desktop.cjs','preload.cjs','icon.png','dist/index.html']]
assets.extend(p for p in (root/'dist/assets').rglob('*') if p.is_file())
prefix = "Unified Desktop Alpha 16/"
app = prefix+'resources/app/'
with zipfile.ZipFile(archive) as original, zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as output:
    for info in original.infolist():
        if info.is_dir() or info.filename=='resources/default_app.asar':
            continue
        filename = 'Unified.exe' if info.filename=='electron.exe' else info.filename
        output.writestr(prefix+filename, original.read(info))
    for p in assets:
        output.write(p,app+p.relative_to(root).as_posix())
    for package,meta in json.loads((root/'package-lock.json').read_text())['packages'].items():
        if not package or meta.get('dev'):
            continue
        for notice in (root/package).glob('LICEN*'):
            if notice.is_file():
                output.write(notice,prefix+'notices/'+package.replace('node_modules/','')+'/'+notice.name)
    for name in ['README', 'STATUS', 'ROADMAP', 'BASELINE']:
        output.write(root/(name+'.md'),prefix+name+'.txt')
with zipfile.ZipFile(target) as package:
    bad=package.testzip()
    if bad:
        raise ValueError(bad)
    assert package.read(prefix+'Unified.exe')[:2]==b'MZ'
    assert all(package.read(app+p.relative_to(root).as_posix())==p.read_bytes() for p in assets)
print(target, hashlib.sha256(target.read_bytes()).hexdigest())
