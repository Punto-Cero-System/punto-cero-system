const {
  createRuntimeConsumerEntryWithPersistence,
} = require('../../../runtime-application/dist/composition/createRuntimeConsumerEntry.js')
const { InMemoryRuntimePersistence } = require('../../dist/persistence/InMemoryRuntimePersistence.js')
const { RuntimePersistencePortAdapter } = require('../../dist/persistence/RuntimePersistencePortAdapter.js')

function createRuntimeConsumerEntry(
  dependencies,
  admission,
  trustValidation,
  persistence = new RuntimePersistencePortAdapter(new InMemoryRuntimePersistence()),
) {
  return createRuntimeConsumerEntryWithPersistence(
    dependencies,
    admission,
    trustValidation,
    persistence,
  )
}

module.exports = { createRuntimeConsumerEntry }
