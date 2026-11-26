#!/usr/bin/env python3
import re

filepath = r'C:\Users\darwi\punto-cero-system\packages\consumer-registry\src\bootstrap\initial-consumers.ts'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add One consumer declaration after Business consumer
one_consumer_declaration = '''\

/** One consumer declaration. System-owned registration data only.
 * Capabilities are declarative — System does not implement vertical logic.
 */
export const PUNTO_CERO_ONE_CONSUMER: ConsumerUniversal = {
  consumerId: 'puntocero-one',
  consumerType: 'one',
  consumerName: 'Punto Cero One',
  status: 'active',
  version: '0.1.0',
  registeredAt: new Date().toISOString(),
  capabilities: [
    'one.notification.view',
    'one.status.check',
  ],
  consumerStatus: 'DEVELOPMENT',
};
'''

# Insert One consumer declaration after Business consumer (after consumerStatus: 'DEVELOPMENT', })
content = content.replace(
    "  consumerStatus: 'DEVELOPMENT',\n};\n\n/**",
    "  consumerStatus: 'DEVELOPMENT',\n};" + one_consumer_declaration + "\n/**"
)

# Update the register function description
content = content.replace(
    "Currently registers Punto Cero Business. Extensible for future consumers.",
    "Currently registers Punto Cero Business and Punto Cero One. Extensible for future consumers."
)

# Add One consumer to the consumers list
content = content.replace(
    "const consumers: ConsumerUniversal[] = [\n    PUNTO_CERO_BUSINESS_CONSUMER,\n  ];",
    "const consumers: ConsumerUniversal[] = [\n    PUNTO_CERO_BUSINESS_CONSUMER,\n    PUNTO_CERO_ONE_CONSUMER,\n  ];"
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Done: One consumer added to initial-consumers.ts')