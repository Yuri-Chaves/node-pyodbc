"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.select = exports.action = void 0;
const action = (query) => ({
    type: "action",
    query,
});
exports.action = action;
const select = (query) => ({
    type: "select",
    query,
});
exports.select = select;
//# sourceMappingURL=transaction.js.map