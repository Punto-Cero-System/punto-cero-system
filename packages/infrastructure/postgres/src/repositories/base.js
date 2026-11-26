"use strict";
// @fileoverview Base repository class for PostgreSQL-backed repositories.
// Provides common query execution and error handling.
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseRepository = void 0;
const connection_1 = require("../connection");
class BaseRepository {
    async executeQuery(text, params) {
        return (0, connection_1.query)(text, params);
    }
    static toSnakeCase(str) {
        return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    }
}
exports.BaseRepository = BaseRepository;
