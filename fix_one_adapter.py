# -*- coding: utf-8 -*-
import json
path = r'C:\Users\darwi\punto-cero-system\packages\one-adapter\package.json'
with open(path, 'r', encoding='utf-8') as f:
    d = json.load(f)
if 'universal-adapter' in d['dependencies']:
    d['dependencies']['punto-cero-universal-adapter'] = d['dependencies'].pop('universal-adapter')
with open(path, 'w', encoding='utf-8') as f:
    json.dump(d, f, indent=2)
print('Done')