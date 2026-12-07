const {
  createRuntimeConsumerEntryWithPersistence,
} = require('../../dist/composition/createRuntimeConsumerEntry.js')

function createRuntimeConsumerEntry(dependencies, admission, trustValidation) {
  const records = []
  const persistence = {
    createExecution: async (record) => { records.push(record) },
    recordTransition: async (record) => { records.push(record) },
    storeEvidenceReference: async (record) => { records.push(record) },
    appendAudit: async (record) => { records.push(record) },
  }
  return createRuntimeConsumerEntryWithPersistence(dependencies, admission, trustValidation, persistence)
}

module.exports = { createRuntimeConsumerEntry }
