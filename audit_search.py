import os
import re

base = r'C:\Users\darwi\punto-cero-system\packages'

# Search for repository-related files and classes
search_terms = [
    'IdentityRepository',
    'OrganizationRepository', 
    'WorkspaceRepository',
    'MembershipRepository',
    'LicenseRepository',
    'EntitlementRepository',
    'ConsumerRepository',
    'GrantRepository',
    'AuditRepository'
]

for term in search_terms:
    print(f'\n=== Searching for: {term} ===')
    # Search in all .ts files
    for root, dirs, files in os.walk(base):
        for f in files:
            if f.endswith('.ts'):
                filepath = os.path.join(root, f)
                try:
                    with open(filepath, 'r', encoding='utf-8', errors='ignore') as fh:
                        content = fh.read()
                        if term in content:
                            # Find the line numbers
                            for i, line in enumerate(content.split('\n'), 1):
                                if term in line:
                                    rel_path = os.path.relpath(filepath, base)
                                    print(f'  Line {i}: {rel_path}')
                except:
                    pass

PYEOF