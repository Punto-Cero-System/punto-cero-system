/**
 * MemoryRuntimeStorage - In-memory implementation of RuntimeStorage.
 *
 * Used for testing, prototyping, or as a default implementation.
 * Data is kept in memory and lost when the process exits.
 */
export class MemoryRuntimeStorage implements RuntimeStorage {
    private storage: Map<string, unknown> = new Map();

    /**
     * Save a record.
     * @param key - The composite storage key
     * @param record - The record to persist
     * @returns The persisted record
     */
    save(key: string, record: unknown): unknown {
        this.storage.set(key, record);
        return record;
    }

    /**
     * Retrieve a record by key.
     * @param key - The composite storage key
     * @returns The record or null if not found
     */
    get(key: string): unknown | null {
        return this.storage.get(key) || null;
    }

    /**
     * Check if a key exists.
     * @param key - The composite storage key
     * @returns True if the key exists
     */
    exists(key: string): boolean {
        return this.storage.has(key);
    }

    /**
     * Delete a record by key.
     * @param key - The composite storage key
     */
    delete(key: string): void {
        this.storage.delete(key);
    }
}