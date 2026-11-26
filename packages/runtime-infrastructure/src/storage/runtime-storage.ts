/**
 * RuntimeStorage - Neutral storage interface for runtime entities.
 *
 * This interface abstracts the persistence layer for runtime objects.
 * Implementations can use memory, PostgreSQL, Redis, or any other
 * storage mechanism while maintaining a consistent contract.
 *
 * NOTE: This is a minimal interface for the Runtime Infrastructure layer.
 * Additional storage methods may be added by other layers without
 * affecting this contract.
 */
export interface RuntimeStorage {
    /**
     * Save a record identified by a composite key.
     * @param key - The composite storage key
     * @param record - The record to persist
     * @returns The persisted record
     */
    save(key: string, record: unknown): unknown;

    /**
     * Retrieve a record by key.
     * @param key - The composite storage key
     * @returns The record or null if not found
     */
    get(key: string): unknown | null;

    /**
     * Check if a key exists in storage.
     * @param key - The composite storage key
     * @returns True if the key exists
     */
    exists(key: string): boolean;

    /**
     * Delete a record by key.
     * @param key - The composite storage key
     */
    delete(key: string): void;
}