# -*- coding: utf-8 -*-
import json
path = r'C:\Users\darwi\punto-cero-system\packages\system-ai-adapter\package.json'
with open(path, 'r', encoding='utf-8') as f:
    d = json.load(f)
if 'universal-adapter' in d['dependencies']:
    d['dependencies']['punto-cero-universal-adapter'] = d['dependencies'].pop('universal-adapter')
if 'core-client' in d['dependencies']:
    d['dependencies']['punto-cero-core-client'] = d['dependencies'].pop('core-client')
if 'runtime-contracts' in d['dependencies']:
    d['dependencies']['punto-cero-runtime-contracts'] = d['dependencies'].pop('runtime-contracts')
with open(path, 'w', encoding='utf-8') as f:
    json.dump(d, f, indent=2)
print('Done')