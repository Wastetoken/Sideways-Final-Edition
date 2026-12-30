"""SIDEWAYS E46 Individual Parts + Haruna + Chevelle combined update, Python 3 standard library."""
from pathlib import Path
import json, hashlib, shutil, os, sys, tempfile

ROOT=Path(__file__).resolve().parent
def digest(data):return hashlib.sha256(data).hexdigest()
def main():
 if not (ROOT/'Start Sideways.py').is_file():raise RuntimeError('Extract the ENTIRE ZIP into your Sideways folder beside Start Sideways.py.')
 # Map checks are advisory so a missing map cannot block independent car fixes.
 for folder in ('haruna-handcrafted','haruna-procedural'):
  for filename in ('track.glb','collision.glb'):
   p=ROOT/'game'/'maps'/folder/filename
   if not p.is_file():print('WARNING: missing '+str(p.relative_to(ROOT))+'; restore this from the original Sideways complete ZIP.')
   else:
    with p.open('rb') as f:h=f.read(12)
    if len(h)!=12 or h[:4]!=b'glTF' or int.from_bytes(h[8:12],'little')!=p.stat().st_size:print('WARNING: incomplete '+str(p.relative_to(ROOT))+'; restore it from the original Sideways complete ZIP.')
 manifest=json.loads((ROOT/'sideways-combined-manifest.json').read_text(encoding='utf-8'))
 plan=[]
 for name,entry in manifest.items():
  target=ROOT/name
  old=target.read_bytes() if target.is_file() else None
  current=digest(old) if old is not None else 'missing'
  variants=entry['variants']
  if current!='missing' and any(current==v['sha256'] for v in variants.values()):continue
  if current not in variants:raise RuntimeError('Unknown installed version of '+name+'. No files were changed. Send this error and your current build.')
  v=variants[current]; payload=(ROOT/v['file']).read_bytes()
  if 'delta' in v:
   d=v['delta'];n=d['new_header_length'];start=d['old_bin_offset'];ln=d['common']
   payload=payload[:n]+old[start:start+ln]+payload[n:]
  if digest(payload)!=v['sha256']:raise RuntimeError('Patch damaged for '+name+'. No files were changed.')
  plan.append((name,target,old,payload))
 if not plan:print('Combined update already installed.');return
 backup=ROOT/'Sideways-Combined-Backup'
 if backup.exists():
  # Preserve earlier backups; choose a new directory if needed.
  i=2
  while (ROOT/f'Sideways-Combined-Backup-{i}').exists():i+=1
  backup=ROOT/f'Sideways-Combined-Backup-{i}'
 backup.mkdir(parents=True)
 temps=[]; applied=[]
 try:
  for name,target,old,payload in plan:
   if old is not None:
    dst=backup/name;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(old)
   fd,tmp=tempfile.mkstemp(prefix='.sideways-update-',dir=target.parent)
   with os.fdopen(fd,'wb') as f:f.write(payload)
   temps.append((name,target,old,Path(tmp)))
  for name,target,old,tmp in temps:
   os.replace(tmp,target);applied.append((target,old))
 except Exception:
  for target,old in reversed(applied):
   if old is None:target.unlink(missing_ok=True)
   else:target.write_bytes(old)
  raise
 finally:
  for _,_,_,tmp in temps:tmp.unlink(missing_ok=True)
 print('Installed individual E46 parts, Chevelle glass, Haruna terrain and loading fix. Start Sideways normally.')
 print('Backup:',backup.name,'— existing saves and credits are untouched.')
if __name__=='__main__':
 try:main()
 except Exception as e:
  print('INSTALL NOT COMPLETED:',e)
  if sys.stdin.isatty():input('Press Enter to close.')
  sys.exit(1)
 if sys.stdin.isatty():input('Press Enter to close.')
