#!/usr/bin/env python3
"""Add only V6 layered assets to a copy of the existing Yaoyibei bottle index.
Run inside the site checkout *after* normal bottle_sync.py:
    python bottles/v6/merge_dynamic.py --repo .
    python bottles/v6/merge_dynamic.py --repo . --apply
Default is verification only. This script never modifies skins, locks or earlier dynamic entries."""
import argparse, hashlib, json, os, tempfile
from pathlib import Path
from PIL import Image
from copy import deepcopy

def check(bottles):
 pack=Path(__file__).resolve().parent
 assert pack==bottles.resolve()/'v6', 'Extract under bottles/v6, rather than overwrite an old asset directory'
 m=json.loads((pack/'manifest.json').read_text())
 static=json.loads((pack/'static_sources.json').read_text())
 qa=json.loads((pack/'qa.json').read_text())
 index=json.loads((bottles/'index.json').read_text())
 updated=deepcopy(index)
 old=deepcopy(index)
 assert index['canvas']==m['canvas']=={'width':400,'height':640,'baseline_y':580}
 overlay={}
 for skin,ds in m['dynamic'].items():
  for cls,d in ds.items():
   for key in ('empty','liquid','front'):
    f=pack/d[key]
    assert f.is_file()
    with Image.open(f) as img:
     assert img.size==(400,640) and img.mode=='RGBA' and img.format=='WEBP'
   lut=[[point['fraction'],point['y']] for point in d['volume_to_y']]
   assert len(lut)==101 and [q[0] for q in lut]==[i/100 for i in range(101)] and all(lut[i][1]>=lut[i+1][1] for i in range(100))
   px={k:'v6/'+d[k] for k in ('empty','liquid','front')}|{'lut':lut,'hl':d['surface_highlight']}
   for id in m['app_aliases'][cls]:
    path=static[skin][id]
    key=skin+'/'+id
    assert index['skins'][skin][id]==path, (skin,id,'static sprite changed; stop')
    assert hashlib.sha256((bottles/path).read_bytes()).hexdigest()==qa[skin+'/'+cls]['sha256'], (skin,id,'original pixels differ; stop')
    assert key not in overlay, key
    assert key not in index['dynamic'] or index['dynamic'][key]==px, (skin,id,'would override existing dynamic entry')
    overlay[key]=px
 assert len(overlay)==26
 updated['dynamic'].update(overlay)
 assert all(updated[k]==old[k] for k in old if k!='dynamic')
 assert all(updated['dynamic'][k]==v for k,v in old['dynamic'].items())
 return updated,sum(k not in old['dynamic'] for k in overlay)

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--repo',type=Path,default=Path('.'))
 p.add_argument('--apply',action='store_true')
 a=p.parse_args()
 target=a.repo/'bottles'
 doc,n=check(target)
 if a.apply and n:
  with tempfile.NamedTemporaryFile('w',dir=target,delete=False,encoding='utf-8') as f:
   json.dump(doc,f,ensure_ascii=False,indent=1); f.write('\n')
  os.replace(f.name,target/'index.json')
 print(f'Verified 26 pairs; {n} additive entries; static paths and previous dynamic entries unchanged. Applied: {a.apply}.')
