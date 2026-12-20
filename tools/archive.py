"""Seal a completed JSON export outside Git. Verify before isolated import."""
from pathlib import Path
import hashlib, json, os, sys

def inventory(root):
    out = {}
    for p in sorted(root.glob("*.json")):
        if p.is_symlink():
            raise ValueError("symlink")
        buf = p.read_bytes()
        data = json.loads(buf)
        if not isinstance(data, dict) or not data or not all(isinstance(x,list) for x in data.values()):
            raise ValueError("unexpected backup structure")
        out[p.name] = dict(sha256=hashlib.sha256(buf).hexdigest(),
                           rows={k:len(v) for k,v in data.items()})
    if not out or not out.get('players.json',{}).get('rows',{}).get('njurun.players'):
        raise ValueError('missing player records')
    return out

if __name__ == '__main__':
    action, folder, manifest = sys.argv[1:]
    root, target = Path(folder).resolve(), Path(manifest).resolve()
    if root in target.parents or any((p/'.git').exists() for p in target.parents):
        raise ValueError('keep manifest outside export and git')
    current = inventory(root)
    if action == 'seal':
        os.umask(0o077)
        with target.open('x') as f:
            json.dump(current,f,sort_keys=True)
    elif action!='verify' or current != json.loads(target.read_text()):
        raise ValueError('inventory mismatch')
    print(action, len(current), 'groups')
