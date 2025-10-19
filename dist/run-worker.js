"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("./setup-env");
console.log('Worker started');
// Keep the process alive; worker runs on import
process.on('SIGINT', function () { return process.exit(0); });
