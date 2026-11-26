"use strict";
/**
 * Punto Cero System - Public Contracts
 * Contratos públicos base para comunicación System, Core y consumidores.
 *
 * @version 0.1.0
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTRACT_STATUSES = exports.CONSUMER_TYPES = exports.DEFAULT_STATUS = exports.VERSION = void 0;
exports.VERSION = '0.1.0';
exports.DEFAULT_STATUS = 'draft';
exports.CONSUMER_TYPES = [
    'legal',
    'medical',
    'business',
    'partner',
    'integrator',
];
exports.CONTRACT_STATUSES = [
    'draft',
    'approved',
    'deprecated',
    'superseded',
];
__exportStar(require("./foundation"), exports);
