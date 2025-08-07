(globalThis.TURBOPACK = globalThis.TURBOPACK || []).push([typeof document === "object" ? document.currentScript : undefined, {

"[turbopack]/browser/dev/hmr-client/hmr-client.ts [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname } = __turbopack_context__;
{
/// <reference path="../../../shared/runtime-types.d.ts" />
/// <reference path="../../runtime/base/dev-globals.d.ts" />
/// <reference path="../../runtime/base/dev-protocol.d.ts" />
/// <reference path="../../runtime/base/dev-extensions.ts" />
__turbopack_context__.s({
    "connect": (()=>connect),
    "setHooks": (()=>setHooks),
    "subscribeToUpdate": (()=>subscribeToUpdate)
});
function connect({ addMessageListener, sendMessage, onUpdateError = console.error }) {
    addMessageListener((msg)=>{
        switch(msg.type){
            case "turbopack-connected":
                handleSocketConnected(sendMessage);
                break;
            default:
                try {
                    if (Array.isArray(msg.data)) {
                        for(let i = 0; i < msg.data.length; i++){
                            handleSocketMessage(msg.data[i]);
                        }
                    } else {
                        handleSocketMessage(msg.data);
                    }
                    applyAggregatedUpdates();
                } catch (e) {
                    console.warn("[Fast Refresh] performing full reload\n\n" + "Fast Refresh will perform a full reload when you edit a file that's imported by modules outside of the React rendering tree.\n" + "You might have a file which exports a React component but also exports a value that is imported by a non-React component file.\n" + "Consider migrating the non-React component export to a separate file and importing it into both files.\n\n" + "It is also possible the parent component of the component you edited is a class component, which disables Fast Refresh.\n" + "Fast Refresh requires at least one parent function component in your React tree.");
                    onUpdateError(e);
                    location.reload();
                }
                break;
        }
    });
    const queued = globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS;
    if (queued != null && !Array.isArray(queued)) {
        throw new Error("A separate HMR handler was already registered");
    }
    globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS = {
        push: ([chunkPath, callback])=>{
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    };
    if (Array.isArray(queued)) {
        for (const [chunkPath, callback] of queued){
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    }
}
const updateCallbackSets = new Map();
function sendJSON(sendMessage, message) {
    sendMessage(JSON.stringify(message));
}
function resourceKey(resource) {
    return JSON.stringify({
        path: resource.path,
        headers: resource.headers || null
    });
}
function subscribeToUpdates(sendMessage, resource) {
    sendJSON(sendMessage, {
        type: "turbopack-subscribe",
        ...resource
    });
    return ()=>{
        sendJSON(sendMessage, {
            type: "turbopack-unsubscribe",
            ...resource
        });
    };
}
function handleSocketConnected(sendMessage) {
    for (const key of updateCallbackSets.keys()){
        subscribeToUpdates(sendMessage, JSON.parse(key));
    }
}
// we aggregate all pending updates until the issues are resolved
const chunkListsWithPendingUpdates = new Map();
function aggregateUpdates(msg) {
    const key = resourceKey(msg.resource);
    let aggregated = chunkListsWithPendingUpdates.get(key);
    if (aggregated) {
        aggregated.instruction = mergeChunkListUpdates(aggregated.instruction, msg.instruction);
    } else {
        chunkListsWithPendingUpdates.set(key, msg);
    }
}
function applyAggregatedUpdates() {
    if (chunkListsWithPendingUpdates.size === 0) return;
    hooks.beforeRefresh();
    for (const msg of chunkListsWithPendingUpdates.values()){
        triggerUpdate(msg);
    }
    chunkListsWithPendingUpdates.clear();
    finalizeUpdate();
}
function mergeChunkListUpdates(updateA, updateB) {
    let chunks;
    if (updateA.chunks != null) {
        if (updateB.chunks == null) {
            chunks = updateA.chunks;
        } else {
            chunks = mergeChunkListChunks(updateA.chunks, updateB.chunks);
        }
    } else if (updateB.chunks != null) {
        chunks = updateB.chunks;
    }
    let merged;
    if (updateA.merged != null) {
        if (updateB.merged == null) {
            merged = updateA.merged;
        } else {
            // Since `merged` is an array of updates, we need to merge them all into
            // one, consistent update.
            // Since there can only be `EcmascriptMergeUpdates` in the array, there is
            // no need to key on the `type` field.
            let update = updateA.merged[0];
            for(let i = 1; i < updateA.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateA.merged[i]);
            }
            for(let i = 0; i < updateB.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateB.merged[i]);
            }
            merged = [
                update
            ];
        }
    } else if (updateB.merged != null) {
        merged = updateB.merged;
    }
    return {
        type: "ChunkListUpdate",
        chunks,
        merged
    };
}
function mergeChunkListChunks(chunksA, chunksB) {
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    return chunks;
}
function mergeChunkUpdates(updateA, updateB) {
    if (updateA.type === "added" && updateB.type === "deleted" || updateA.type === "deleted" && updateB.type === "added") {
        return undefined;
    }
    if (updateA.type === "partial") {
        invariant(updateA.instruction, "Partial updates are unsupported");
    }
    if (updateB.type === "partial") {
        invariant(updateB.instruction, "Partial updates are unsupported");
    }
    return undefined;
}
function mergeChunkListEcmascriptMergedUpdates(mergedA, mergedB) {
    const entries = mergeEcmascriptChunkEntries(mergedA.entries, mergedB.entries);
    const chunks = mergeEcmascriptChunksUpdates(mergedA.chunks, mergedB.chunks);
    return {
        type: "EcmascriptMergedUpdate",
        entries,
        chunks
    };
}
function mergeEcmascriptChunkEntries(entriesA, entriesB) {
    return {
        ...entriesA,
        ...entriesB
    };
}
function mergeEcmascriptChunksUpdates(chunksA, chunksB) {
    if (chunksA == null) {
        return chunksB;
    }
    if (chunksB == null) {
        return chunksA;
    }
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeEcmascriptChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    if (Object.keys(chunks).length === 0) {
        return undefined;
    }
    return chunks;
}
function mergeEcmascriptChunkUpdates(updateA, updateB) {
    if (updateA.type === "added" && updateB.type === "deleted") {
        // These two completely cancel each other out.
        return undefined;
    }
    if (updateA.type === "deleted" && updateB.type === "added") {
        const added = [];
        const deleted = [];
        const deletedModules = new Set(updateA.modules ?? []);
        const addedModules = new Set(updateB.modules ?? []);
        for (const moduleId of addedModules){
            if (!deletedModules.has(moduleId)) {
                added.push(moduleId);
            }
        }
        for (const moduleId of deletedModules){
            if (!addedModules.has(moduleId)) {
                deleted.push(moduleId);
            }
        }
        if (added.length === 0 && deleted.length === 0) {
            return undefined;
        }
        return {
            type: "partial",
            added,
            deleted
        };
    }
    if (updateA.type === "partial" && updateB.type === "partial") {
        const added = new Set([
            ...updateA.added ?? [],
            ...updateB.added ?? []
        ]);
        const deleted = new Set([
            ...updateA.deleted ?? [],
            ...updateB.deleted ?? []
        ]);
        if (updateB.added != null) {
            for (const moduleId of updateB.added){
                deleted.delete(moduleId);
            }
        }
        if (updateB.deleted != null) {
            for (const moduleId of updateB.deleted){
                added.delete(moduleId);
            }
        }
        return {
            type: "partial",
            added: [
                ...added
            ],
            deleted: [
                ...deleted
            ]
        };
    }
    if (updateA.type === "added" && updateB.type === "partial") {
        const modules = new Set([
            ...updateA.modules ?? [],
            ...updateB.added ?? []
        ]);
        for (const moduleId of updateB.deleted ?? []){
            modules.delete(moduleId);
        }
        return {
            type: "added",
            modules: [
                ...modules
            ]
        };
    }
    if (updateA.type === "partial" && updateB.type === "deleted") {
        // We could eagerly return `updateB` here, but this would potentially be
        // incorrect if `updateA` has added modules.
        const modules = new Set(updateB.modules ?? []);
        if (updateA.added != null) {
            for (const moduleId of updateA.added){
                modules.delete(moduleId);
            }
        }
        return {
            type: "deleted",
            modules: [
                ...modules
            ]
        };
    }
    // Any other update combination is invalid.
    return undefined;
}
function invariant(_, message) {
    throw new Error(`Invariant: ${message}`);
}
const CRITICAL = [
    "bug",
    "error",
    "fatal"
];
function compareByList(list, a, b) {
    const aI = list.indexOf(a) + 1 || list.length;
    const bI = list.indexOf(b) + 1 || list.length;
    return aI - bI;
}
const chunksWithIssues = new Map();
function emitIssues() {
    const issues = [];
    const deduplicationSet = new Set();
    for (const [_, chunkIssues] of chunksWithIssues){
        for (const chunkIssue of chunkIssues){
            if (deduplicationSet.has(chunkIssue.formatted)) continue;
            issues.push(chunkIssue);
            deduplicationSet.add(chunkIssue.formatted);
        }
    }
    sortIssues(issues);
    hooks.issues(issues);
}
function handleIssues(msg) {
    const key = resourceKey(msg.resource);
    let hasCriticalIssues = false;
    for (const issue of msg.issues){
        if (CRITICAL.includes(issue.severity)) {
            hasCriticalIssues = true;
        }
    }
    if (msg.issues.length > 0) {
        chunksWithIssues.set(key, msg.issues);
    } else if (chunksWithIssues.has(key)) {
        chunksWithIssues.delete(key);
    }
    emitIssues();
    return hasCriticalIssues;
}
const SEVERITY_ORDER = [
    "bug",
    "fatal",
    "error",
    "warning",
    "info",
    "log"
];
const CATEGORY_ORDER = [
    "parse",
    "resolve",
    "code generation",
    "rendering",
    "typescript",
    "other"
];
function sortIssues(issues) {
    issues.sort((a, b)=>{
        const first = compareByList(SEVERITY_ORDER, a.severity, b.severity);
        if (first !== 0) return first;
        return compareByList(CATEGORY_ORDER, a.category, b.category);
    });
}
const hooks = {
    beforeRefresh: ()=>{},
    refresh: ()=>{},
    buildOk: ()=>{},
    issues: (_issues)=>{}
};
function setHooks(newHooks) {
    Object.assign(hooks, newHooks);
}
function handleSocketMessage(msg) {
    sortIssues(msg.issues);
    handleIssues(msg);
    switch(msg.type){
        case "issues":
            break;
        case "partial":
            // aggregate updates
            aggregateUpdates(msg);
            break;
        default:
            // run single update
            const runHooks = chunkListsWithPendingUpdates.size === 0;
            if (runHooks) hooks.beforeRefresh();
            triggerUpdate(msg);
            if (runHooks) finalizeUpdate();
            break;
    }
}
function finalizeUpdate() {
    hooks.refresh();
    hooks.buildOk();
    // This is used by the Next.js integration test suite to notify it when HMR
    // updates have been completed.
    // TODO: Only run this in test environments (gate by `process.env.__NEXT_TEST_MODE`)
    if (globalThis.__NEXT_HMR_CB) {
        globalThis.__NEXT_HMR_CB();
        globalThis.__NEXT_HMR_CB = null;
    }
}
function subscribeToChunkUpdate(chunkListPath, sendMessage, callback) {
    return subscribeToUpdate({
        path: chunkListPath
    }, sendMessage, callback);
}
function subscribeToUpdate(resource, sendMessage, callback) {
    const key = resourceKey(resource);
    let callbackSet;
    const existingCallbackSet = updateCallbackSets.get(key);
    if (!existingCallbackSet) {
        callbackSet = {
            callbacks: new Set([
                callback
            ]),
            unsubscribe: subscribeToUpdates(sendMessage, resource)
        };
        updateCallbackSets.set(key, callbackSet);
    } else {
        existingCallbackSet.callbacks.add(callback);
        callbackSet = existingCallbackSet;
    }
    return ()=>{
        callbackSet.callbacks.delete(callback);
        if (callbackSet.callbacks.size === 0) {
            callbackSet.unsubscribe();
            updateCallbackSets.delete(key);
        }
    };
}
function triggerUpdate(msg) {
    const key = resourceKey(msg.resource);
    const callbackSet = updateCallbackSets.get(key);
    if (!callbackSet) {
        return;
    }
    for (const callback of callbackSet.callbacks){
        callback(msg);
    }
    if (msg.type === "notFound") {
        // This indicates that the resource which we subscribed to either does not exist or
        // has been deleted. In either case, we should clear all update callbacks, so if a
        // new subscription is created for the same resource, it will send a new "subscribe"
        // message to the server.
        // No need to send an "unsubscribe" message to the server, it will have already
        // dropped the update stream before sending the "notFound" message.
        updateCallbackSets.delete(key);
    }
}
}}),
"[next]/internal/font/google/geist_b6f6e40c.module.css [client] (css module)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v({
  "className": "geist_b6f6e40c-module__vpxWEq__className",
  "variable": "geist_b6f6e40c-module__vpxWEq__variable",
});
}}),
"[next]/internal/font/google/geist_b6f6e40c.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_b6f6e40c$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[next]/internal/font/google/geist_b6f6e40c.module.css [client] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_b6f6e40c$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'Geist', 'Geist Fallback'",
        fontStyle: "normal"
    }
};
if (__TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_b6f6e40c$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_b6f6e40c$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}}),
"[next]/internal/font/google/geist_mono_5fbb1682.module.css [client] (css module)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v({
  "className": "geist_mono_5fbb1682-module__p_K62q__className",
  "variable": "geist_mono_5fbb1682-module__p_K62q__variable",
});
}}),
"[next]/internal/font/google/geist_mono_5fbb1682.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_mono_5fbb1682$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[next]/internal/font/google/geist_mono_5fbb1682.module.css [client] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_mono_5fbb1682$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'Geist Mono', 'Geist Mono Fallback'",
        fontStyle: "normal"
    }
};
if (__TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_mono_5fbb1682$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_mono_5fbb1682$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}}),
"[project]/src/styles/Home.module.css [client] (css module)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v({
  "galleryimage": "Home-module__Ho9lYW__galleryimage",
  "main": "Home-module__Ho9lYW__main",
  "page": "Home-module__Ho9lYW__page",
});
}}),
"[project]/src/assets/UrImages/mobile/Group801.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Group801.0ac6f9a5.webp");}}),
"[project]/src/assets/UrImages/mobile/Group801.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/Group801.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/Group801.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 104,
    height: 54,
    blurDataURL: "data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIgAAAAvB8AAEM1VICICHgjICQAAAIB7AAAAGAAoAIAAEBhAQAAAAAHAAAAAAgCACEAAAAAAgCAABAAAACI8EAASAAAAgPNnDNjAAQwahjEDAAAAAAAAAAAAAAAAAAAAAAAD2QADBqOfg0GukGHSdw2f7IeqYL7HkZMpGCWSLOv8e9CIWJfJdrZBhWh0",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/Group801.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Group801.6177b502.webp");}}),
"[project]/src/assets/UrImages/desktop/Group801.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/Group801.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/Group801.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 104,
    height: 54,
    blurDataURL: "data:image/webp;base64,UklGRgABAABXRUJQVlA4TPQAAAAvB8AAEM1VICICHgiICQQAAIAbABIDiABAAgAEoBcACAAAJEAAMAAAAAAAgAAAAQAAD0AQAAAAAAAPhOAEAAAA4PwPXsIwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgDBAI8UAGTAAAAADOf0QIgAAgAgcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQ4ukAAPBIAEAAAA4PwZAzZwAIOGYcwAAAAAAAAAAAAAAAAAAAAAAMBANmCAwejnYJCjTwh58M8i/d118CGbByqvC7rLt8q4yAlTQKMYyeVb/8Y62r8c0CACC/c7MevsPe/kyIAKBA06",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/GroupM801.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/GroupM801.ac11c777.webp");}}),
"[project]/src/assets/UrImages/desktop/GroupM801.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/GroupM801.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/GroupM801.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 104,
    height: 54,
    blurDataURL: "data:image/webp;base64,UklGRhABAABXRUJQVlA4TAQBAAAvB8AAEM1VICICHgiwCQAAAIAlEcELQAABBAAAAAAAAAAIAAAAAAAAPAAAAAAAAAAFAC4gSAMAAPBAAE4gAAAAzn9362OEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAC8AFgK2YeCDgKAAAAwPlvH4QAEAAhIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEBBEk0HkgACQAAAAA588YsIEDDDQMYwYAAAAAAAAAAAAAAAAAAAAAAAayAQMGTD8HgxxzhtovzL/R9uxSGj+QCz1XqG4Him3fxooSziFlYgRmjyIvkumzdss6TP99HIg1GwLCpK6uMXX3vU5lXxrUXwkRoQahAw==",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/Header.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>Header)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/styled-jsx/style.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/Group801.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/Group801.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/Group801.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/Group801.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/GroupM801.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/GroupM801.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$rx$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/rx/index.mjs [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$io$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/io/index.mjs [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
function Header() {
    _s();
    const [isOpen, setIsOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [activeLink, setActiveLink] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("#home");
    const [isScrolled, setIsScrolled] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [isDesktop, setIsDesktop] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Header.useEffect": ()=>{
            const checkSize = {
                "Header.useEffect.checkSize": ()=>{
                    setIsDesktop(window.innerWidth > 991);
                }
            }["Header.useEffect.checkSize"];
            checkSize();
            window.addEventListener("resize", checkSize);
            const handleScroll = {
                "Header.useEffect.handleScroll": ()=>{
                    if (window.innerWidth > 991) {
                        setIsScrolled(window.scrollY > 5);
                    } else {
                        setIsScrolled(false); // no scroll effect on mobile
                    }
                }
            }["Header.useEffect.handleScroll"];
            handleScroll();
            window.addEventListener("scroll", handleScroll);
            return ({
                "Header.useEffect": ()=>{
                    window.removeEventListener("scroll", handleScroll);
                    window.removeEventListener("resize", checkSize);
                }
            })["Header.useEffect"];
        }
    }["Header.useEffect"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Header.useEffect": ()=>{
            document.body.style.overflow = isOpen ? "hidden" : "auto";
        }
    }["Header.useEffect"], [
        isOpen
    ]);
    const closeMenu = ()=>setIsOpen(false);
    const handleLinkClick = (section)=>{
        setActiveLink(section);
        closeMenu();
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        style: {
            zIndex: 999,
            backgroundColor: isScrolled ? "#fff" : "transparent",
            boxShadow: isScrolled ? "0 2px 6px rgba(0,0,0,0.1)" : "none",
            top: 0,
            left: 0
        },
        className: "jsx-4e3c2f13fd46b0a9" + " " + "py-3 px-3 px-lg-5 position-fixed w-100 transition-all",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-4e3c2f13fd46b0a9" + " " + "d-lg-none d-flex justify-content-end align-items-center position-relative",
                children: !isOpen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    onClick: ()=>setIsOpen(true),
                    style: {
                        zIndex: 10
                    },
                    className: "jsx-4e3c2f13fd46b0a9" + " " + "btn fs-3 border-0 bg-transparent p-0",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$rx$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["RxHamburgerMenu"], {
                        className: "text-white"
                    }, void 0, false, {
                        fileName: "[project]/src/Components/Header.js",
                        lineNumber: 84,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/Components/Header.js",
                    lineNumber: 79,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Header.js",
                lineNumber: 65,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-4e3c2f13fd46b0a9" + " " + "container",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "jsx-4e3c2f13fd46b0a9" + " " + "d-none d-lg-flex justify-content-between align-items-center Navbar1",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                            src: isScrolled ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$GroupM801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Group801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                            alt: "logo",
                            className: "img-fluid",
                            priority: true
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Header.js",
                            lineNumber: 92,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                            className: "jsx-4e3c2f13fd46b0a9" + " " + "d-flex gap-5 ms-4",
                            children: [
                                "#home",
                                "#floor-plans",
                                "#amenities",
                                "#contact-us"
                            ].map((section)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: section,
                                    onClick: ()=>handleLinkClick(section),
                                    className: "jsx-4e3c2f13fd46b0a9" + " " + `nav-link fw-medium position-relative ${activeLink === section ? "text-warning translate-up" : isScrolled ? "text-dark" : "text-light"}`,
                                    children: [
                                        section.replace("#", "").replace("-", " ").replace(/\b\w/g, (c)=>c.toUpperCase()),
                                        activeLink === section && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            style: {
                                                position: "absolute",
                                                bottom: -25,
                                                left: "50%",
                                                transform: "translateX(-50%)",
                                                fontSize: "1.2rem",
                                                marginTop: "0.2rem"
                                            },
                                            className: "jsx-4e3c2f13fd46b0a9",
                                            children: "•"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Header.js",
                                            lineNumber: 118,
                                            columnNumber: 21
                                        }, this)
                                    ]
                                }, section, true, {
                                    fileName: "[project]/src/Components/Header.js",
                                    lineNumber: 101,
                                    columnNumber: 17
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Header.js",
                            lineNumber: 98,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/Header.js",
                    lineNumber: 91,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Header.js",
                lineNumber: 90,
                columnNumber: 7
            }, this),
            isOpen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    zIndex: 1050
                },
                onClick: closeMenu,
                className: "jsx-4e3c2f13fd46b0a9" + " " + "position-fixed top-0 start-0 w-100 h-100 bg-white p-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "jsx-4e3c2f13fd46b0a9" + " " + "position-absolute top-0 end-0 mt-3 me-3",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            onClick: closeMenu,
                            className: "jsx-4e3c2f13fd46b0a9" + " " + "btn fs-3 text-dark",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$io$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["IoMdClose"], {}, void 0, false, {
                                fileName: "[project]/src/Components/Header.js",
                                lineNumber: 147,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Header.js",
                            lineNumber: 146,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/Components/Header.js",
                        lineNumber: 145,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        onClick: (e)=>e.stopPropagation(),
                        className: "jsx-4e3c2f13fd46b0a9" + " " + "d-flex flex-column gap-4 mt-5 pt-5",
                        children: [
                            "#home",
                            "#floor-plans",
                            "#amenities",
                            "#contact-us"
                        ].map((section)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: section,
                                onClick: ()=>handleLinkClick(section),
                                className: "jsx-4e3c2f13fd46b0a9" + " " + `nav-link fs-5 ${activeLink === section ? "text-warning" : "text-dark"}`,
                                children: section.replace("#", "").replace("-", " ").replace(/\b\w/g, (c)=>c.toUpperCase())
                            }, section, false, {
                                fileName: "[project]/src/Components/Header.js",
                                lineNumber: 156,
                                columnNumber: 17
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/src/Components/Header.js",
                        lineNumber: 150,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/Header.js",
                lineNumber: 140,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                id: "4e3c2f13fd46b0a9",
                children: ".translate-up.jsx-4e3c2f13fd46b0a9{transition:transform .2s;transform:translateY(-10px)}"
            }, void 0, false, void 0, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/Header.js",
        lineNumber: 54,
        columnNumber: 5
    }, this);
}
_s(Header, "VPHGeHJqM88v+NvZdPZlkj6pHGQ=");
_c = Header;
var _c;
__turbopack_context__.k.register(_c, "Header");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/Layer_1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Layer_1.e749261a.webp");}}),
"[project]/src/assets/UrImages/desktop/Layer_1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/Layer_1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/Layer_1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 90,
    height: 43,
    blurDataURL: "data:image/webp;base64,UklGRpQAAABXRUJQVlA4TIgAAAAvB8AAEM1VICICHgiwCQAAAIBNOAAQAAUAQAAAACAAAAAAAAQIQAAAOAQAAABgAAIAoAQAQQAAACI8EAAIAAAAgPMnAJQQQIhgABAAAAACAAAAkIAMAAAgIGEAAAiAiEYAGcgfZiozw01bvQ+AuKKkwKMYxrW7Y8Mhw+W3ZdtI70+upqKorCEP",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/Rectangle.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Rectangle.fc4cd8b5.webp");}}),
"[project]/src/assets/UrImages/desktop/Rectangle.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/Rectangle.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/Rectangle.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 252,
    height: 100,
    blurDataURL: "data:image/webp;base64,UklGRu0AAABXRUJQVlA4TOEAAAAvB4AAEM1VICICHgiwCQAAAIBzAAAAAAKAAABwAAAAAABAAAACAAAAuMQPAxIEAADgEAAA4HAAAMADwSYAAAAAOP/tARABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQMDxQEhMAAAAAM7/DAgCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBCw90CAaQAAAADOPyAAAAh8DhwAAABAAAAAgAAAADgAAAAAAAABAAAAARw3AAFQtiy49DtFGIJUYvp+l3sxZ+FYjr0BtTPM4k+ev/d2HkDgm3EZX2oA",
    blurWidth: 8,
    blurHeight: 3
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/Layer_1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Layer_1.0ba6c501.webp");}}),
"[project]/src/assets/UrImages/mobile/Layer_1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/Layer_1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/Layer_1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 54,
    height: 26,
    blurDataURL: "data:image/webp;base64,UklGRokAAABXRUJQVlA4TH0AAAAvB8AAEM1VICICHgiJCQAAAIADAAAAAAAAAAAAAAAAAAAAAwAgAAAAAAAAPAAAEIYAAAAIAAAgwgMBgAAAAAA4fwIQIQhCiBAABAAAIAAAACAgKgAAAASQKAAgABgoEqCB/F4yQVT1ABiicJKhubF7MNe3bOT0J26rFMuNAgA=",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/Rectangle.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Rectangle.f467cd76.webp");}}),
"[project]/src/assets/UrImages/mobile/Rectangle.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/Rectangle.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/Rectangle.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 131,
    height: 52,
    blurDataURL: "data:image/webp;base64,UklGRvEAAABXRUJQVlA4TOUAAAAvB4AAEM1VICICHggACQAAAIBGAgAAAzAAADAAAAAbgAMBAAAAAAAAAAAsAwKeAQAABhAAaAAAgAdCcAIAAABw/vcPAAkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACACMw8EIITAAAAgPM/DxACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgRs74EA0wAAAACcfyAAAADHygEBAADAAQAAAA4AAMABAAAAAAAQAAAACMBPAQ4AZc6CFnsSuBqgH1Ciy/mr3rdbB4wIk1WHtd6O94/vd49NrpKTtyJP1TUfAA==",
    blurWidth: 8,
    blurHeight: 3
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/Intro.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>Intro)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/axios/lib/axios.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/Group801.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/Group801.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/Layer_1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/Layer_1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/Rectangle.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/Rectangle.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/Layer_1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/Layer_1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/Rectangle.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/Rectangle.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$bootstrap$2f$esm$2f$Spinner$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-bootstrap/esm/Spinner.js [client] (ecmascript)"); // Optional spinner (Bootstrap)
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$tb$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/tb/index.mjs [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
;
;
;
;
;
function Intro() {
    _s();
    const [name, setName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [phone, setPhone] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [date, setDate] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [email, setEmail] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false); // Loading state
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 991px)"
    });
    const handleDownload = ()=>{
        const link = document.createElement('a');
        link.href = 'UR_MiniBrochure.pdf'; // PDF path relative to `public` folder
        link.download = 'UR_MiniBrochure.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    const handleSubmit = async (e)=>{
        e.preventDefault();
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("name", name);
            formData.append("phone", phone);
            formData.append("message", "Startup Modal Submission");
            formData.append("email", ""); // dummy
            formData.append("property", "Urban Ranch");
            await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"].post("https://irarealty.in/cms/api/submitContact", formData);
            alert("Submitted successfully!");
            setName("");
            setPhone("");
            const link = document.createElement("a");
            link.href = "/UR_MiniBrochure.pdf";
            link.download = "UR_MiniBrochure.pdf";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        // handleClose();
        } catch (error) {
            console.error("Submission error", error);
            alert("Something went wrong. Please try again.");
        } finally{
            setLoading(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "  align-items-start justify-content-center justify-content-lg-end d-flex flex-column top-gradient  pb-5",
        id: "home",
        style: {
            height: "100vh"
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "d-flex flex-column  w-100 g-5 ps-lg-5 container",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex-end ",
                    children: [
                        isMobile ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "d-flex align-items-center justify-content-center my-5",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Group801$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                alt: "Mobile Logo",
                                priority: true,
                                className: "img-fluid"
                            }, void 0, false, {
                                fileName: "[project]/src/Components/Intro.js",
                                lineNumber: 75,
                                columnNumber: 94
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Intro.js",
                            lineNumber: 75,
                            columnNumber: 23
                        }, this) : null,
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "d-flex justify-content-center justify-content-lg-end form-box ",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "d-flex align-items-center justify-content-end flex-column",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "d-flex align-items-center rera justify-content-center font-poppins",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$tb$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["TbRosetteDiscountCheckFilled"], {
                                                color: "white"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Intro.js",
                                                lineNumber: 86,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-light mb-0 ps-2 ",
                                                children: "RERA APPROVED"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Intro.js",
                                                lineNumber: 87,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/Components/Intro.js",
                                        lineNumber: 84,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "position-relative ",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "introForm1 bg-white p-4 p-lg-4 d-flex flex-column justify-content-between align-items-center position-relative",
                                                style: {
                                                    zIndex: 10
                                                },
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                        className: "text-center form-heading",
                                                        children: "Unlock Pre Launch Pricing"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/Intro.js",
                                                        lineNumber: 94,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                                        onSubmit: handleSubmit,
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "row g-3 mb-3 mt-3 mt-lg-4",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                    type: "text",
                                                                    className: "form-control introinput1",
                                                                    placeholder: "Name",
                                                                    value: name,
                                                                    onChange: (e)=>setName(e.target.value),
                                                                    required: true
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/Components/Intro.js",
                                                                    lineNumber: 98,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                                    type: "tel",
                                                                    className: "form-control introinput1",
                                                                    placeholder: "Mobile Number",
                                                                    value: phone,
                                                                    onChange: (e)=>setPhone(e.target.value),
                                                                    required: true
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/Components/Intro.js",
                                                                    lineNumber: 106,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/Components/Intro.js",
                                                            lineNumber: 96,
                                                            columnNumber: 21
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/Intro.js",
                                                        lineNumber: 95,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/Components/Intro.js",
                                                lineNumber: 90,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "submit",
                                                className: "btn w-100 introdb position-absolute pt-3 pt-lg-4",
                                                disabled: loading,
                                                onClick: handleSubmit,
                                                style: {
                                                    backgroundColor: "var(--active_nav_item)",
                                                    color: "white"
                                                },
                                                children: loading ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$bootstrap$2f$esm$2f$Spinner$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                            animation: "border",
                                                            size: "sm",
                                                            className: "me-2"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/Intro.js",
                                                            lineNumber: 145,
                                                            columnNumber: 23
                                                        }, this),
                                                        "Submitting..."
                                                    ]
                                                }, void 0, true) : "Download Brochure"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Intro.js",
                                                lineNumber: 135,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/Components/Intro.js",
                                        lineNumber: 89,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/Components/Intro.js",
                                lineNumber: 83,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Intro.js",
                            lineNumber: 82,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/Intro.js",
                    lineNumber: 73,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "d-flex flex-column align-items-center align-items-lg-start",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Layer_1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Layer_1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                    alt: "logo",
                                    className: "img-fluid me-4",
                                    priority: true
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Intro.js",
                                    lineNumber: 167,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$Rectangle$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Rectangle$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                    alt: "logo",
                                    className: "img-fluid ",
                                    priority: true
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Intro.js",
                                    lineNumber: 168,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/Intro.js",
                            lineNumber: 166,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mb-0 text-light font-nunito logodesc",
                                children: "A Project by Ira in Partnership with Iron Horse"
                            }, void 0, false, {
                                fileName: "[project]/src/Components/Intro.js",
                                lineNumber: 172,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Intro.js",
                            lineNumber: 171,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/Intro.js",
                    lineNumber: 165,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/Components/Intro.js",
            lineNumber: 71,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/Intro.js",
        lineNumber: 67,
        columnNumber: 5
    }, this);
}
_s(Intro, "n3LIpHtUgBBb5nfaaqjuV+zQg7w=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = Intro;
var _c;
__turbopack_context__.k.register(_c, "Intro");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/style.module.css [client] (css module)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v({
  "smartliving_p": "style-module__pfj9SG__smartliving_p",
});
}}),
"[project]/src/Components/Home.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>HomePage)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Header$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Header.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Intro$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Intro.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$style$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/src/Components/style.module.css [client] (css module)");
;
;
;
;
function HomePage() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$style$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].sharedBackground,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Intro$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/src/Components/Home.js",
                lineNumber: 11,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/Home.js",
            lineNumber: 10,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/Home.js",
        lineNumber: 8,
        columnNumber: 5
    }, this);
}
_c = HomePage;
var _c;
__turbopack_context__.k.register(_c, "HomePage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/Maskgroup.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Maskgroup.b863457d.webp");}}),
"[project]/src/assets/UrImages/desktop/Maskgroup.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/Maskgroup.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/Maskgroup.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 517,
    height: 360,
    blurDataURL: "data:image/webp;base64,UklGRjcBAABXRUJQVlA4TCsBAAAvB0ABEM1VICICHgiADQIAAAAPy/U7AQAAAOAAAAAAAAAA4CAAAAAACAAAAQCAu+Ml5QcRT/R3nFQHAADAAwHIQQAAADh/GkixtIHEDABgeQAQAAAAAAAAAAAAAAAAAAAAEAAAgBhABKPhrb+9BwKQgwAAAHD+N5uIwQAwBBAAAAAAAAAAAAAAAAAAAAAAAAAABkDIiIAtFfi22mpreCASAAAAAADnnwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACw7K9x6CwQrlbAQ6N2Z4iHbDBKa+Q0IFmVi9Dy4ayIe9Bl3TcXm8+WuNFkOJrEY/Zvu9bdwvSyLBn5rZb49TKOlQyLOXgThJ2TAgINDulcf5CUO/Egek5RMG2er3c/1VuhKUx+xQA=",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/Maskgroup2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Maskgroup2.a0af20b5.webp");}}),
"[project]/src/assets/UrImages/desktop/Maskgroup2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/Maskgroup2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/Maskgroup2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 517,
    height: 390,
    blurDataURL: "data:image/webp;base64,UklGRjYBAABXRUJQVlA4TCoBAAAvB0ABEM1VICICHgiADQIAAAC0UwdSBINA4EAAAAAAAADgAAAAAAAAAAA4AARAEJD7C8Gl5UQDeg4AAAAPBMCEAQAA4PwfH9wFUu1VJwBwwAEAAAAAAAAAAAAAAAAAAAAAAAAAEIALPOe8qZ0HApCDAAAAcP6yhgeWwEoKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMHAbBsovEV69yoPRAIAAAAA4PwzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJY6D8NHIXwQlBy/1K1vGG5tNzY2xgz2oPPRsB0qrAqf7DH3H8lz7jBdONxWxQwWs2PKWu0iBPXE9GKArKB3nVKrd34cl7NUMrG45IlMRQKIIZIKz/T5erYufFltZXPfM9lG9e8G",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/vs1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/vs1.90a90ce3.webp");}}),
"[project]/src/assets/UrImages/mobile/vs1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/vs1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/vs1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 297,
    height: 186,
    blurDataURL: "data:image/webp;base64,UklGRh8BAABXRUJQVlA4TBMBAAAvBwABEM1VICICHgiACQMAAABWEgcEgAMAAAAAAAGAAAAAAAAAAAAA4AAAAOLA5YDJTAE/XFbvDgAAADwQABMGAACA88emHY7iAIDcGgAgEAAAAAAAAAAAAAAAAAAAAAAAAEAAAOhq8tMeDwTAhAEAAOD8M4lzQigAAAAAAAAAAAAAAAAAAAAAAAAAAAAAmOME+gER6X7YtDceiAQAAAAAwPlnAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACy3mra/psdOzY0BVcIjXcNLcr9rUtCdT5cULTarJ34EocUEAS5vP1iMB+bsTJdDUOUbuim/5LFuAmB0yCY+CdFLbA1bOPgtao2H/d8HuvrUDAA=",
    blurWidth: 8,
    blurHeight: 5
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/vs2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/vs2.a5cab6ad.webp");}}),
"[project]/src/assets/UrImages/mobile/vs2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/vs2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/vs2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 297,
    height: 186,
    blurDataURL: "data:image/webp;base64,UklGRiEBAABXRUJQVlA4TBUBAAAvBwABEM1VICICHgiACQMAAACEIJVAMCCOAwAAAAAAAAAAgAAAAABwAAEAcOAAAQQ//UiSn7QHCAAAADwQABMGAACA819SF5T4HqIDOEAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAPqihOw5DwTAhAEAAOD8x4Ml45cOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABEAE9nfxfXmUeiAQAAAAAwPlnAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACwtvS8f9evPeiywUWEFf7HZ8syxXjzxZCM9Hl+5M9jDxeCWcoyITgIYemhXo2/A4kSNeAndA3nZVHv7MEHVJfhdi8VqD+10vM5JuzRJ7gfOBgg9AA==",
    blurWidth: 8,
    blurHeight: 5
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/area.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/area.c3e61b85.png");}}),
"[project]/src/assets/specicons/area.png.mjs { IMAGE => \"[project]/src/assets/specicons/area.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/area.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAo0lEQVR42l2PvQrCQBCErxVExJ9KDIJPYCPpFBUxisREjSAX0YCNELCQYKGN4HvlwZTROciRS7EwsN/s7Ag7jFLLl9+Wu0d+2p78cCcoSsMlsqlMVuhFF3SDI2gUpPNAcx5g93pjdE3UJQOozzYYxDd01gfU/loD5bGLhrNVS8uT2qCB/jnG4v5kphGnAD5CwEkeqE59A2ABwSoUxZo02uEp/QG2JHC/3+OlqwAAAABJRU5ErkJggg==",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/location.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/location.b439bbc2.png");}}),
"[project]/src/assets/specicons/location.png.mjs { IMAGE => \"[project]/src/assets/specicons/location.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/location.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAsklEQVR42l2PXwvBYBTG3zv5Exdy4WLuXLtZtiJsDVEbk1BcUGKxjE0yn84Hsx7vefO2cvHU6ZzfOZ0fy6jdd7ZnJzz4y4dmjApq1NwNWqcbdC9A1V5JKCEA5dEcVvjEIIpFzOsDRcsVkACU6RrD+wvNwwXtc8jrGJXxIgVK/ZnYIkA7Buj4EQrmJAUo9eUO6t6HzgGF/yP7TBrkTQcav9DYesgZqQn7aQqTnOGISAOafQERWG6Eb0Z82gAAAABJRU5ErkJggg==",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/type.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/type.62fb0f47.png");}}),
"[project]/src/assets/specicons/type.png.mjs { IMAGE => \"[project]/src/assets/specicons/type.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/type.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAvklEQVR42m2PXQvBcBjFdye3XFuJQiGyCy405YJdSNYQ7cXasmF5yaTsglISX8oH2zr2/6cpuTj19Dy/83QOE+P4V7zVC0LhRz65MWRIdCWwoozMaIbsWEdaUpEMd8RIABSVOYbnK/reBdr9CeX2QEVf0E8UKGs2hIMHznTQdPZo746o6ssvkJ+aqFsbCvBrl87EFAGFEOi4J9SMFRr2FiXVQm5iREBAQw5kpEKRgKyoICnQkD7zqen/qRmQ2xvAd3HqKeEBQgAAAABJRU5ErkJggg==",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/totalvillas.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/totalvillas.0d6bf6fa.png");}}),
"[project]/src/assets/specicons/totalvillas.png.mjs { IMAGE => \"[project]/src/assets/specicons/totalvillas.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/totalvillas.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAqklEQVR42m3PXQsBQRQG4L2TLSkXFPn4A1xJmywmyQWLbYuSjysNoRH5f37YTq9zJrNJe3FqmvN0znucTHvwzg4DTYW/irnn8MN+5schcqPlL9IM4IoAtXCL3uWB7vmO0mydIAMa0Q7eSaEwiVCcruATtMiA8mKD5l7Ckwqtg0TneDM4Aax5tFAv9K9P+FScxwLNweq0pkKTqpSF87hibi5xvmfGKWdq7n0A1pVr1wqgvRkAAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/plotarea.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/plotarea.4c730fb5.png");}}),
"[project]/src/assets/specicons/plotarea.png.mjs { IMAGE => \"[project]/src/assets/specicons/plotarea.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/plotarea.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAArUlEQVR42m2P3wvBUBTH75uMlBIhXmRPysuePJghD9jWFNtEzZKskIf9gf6we/u6925ukodv58f3c07nkIJhvooTm3HhR1R4RCTfRslyUF1soPEoBsnHqK98dL0DBscLzEeKDs9FXwKVuYdhlMA43zC+pxglTwkroLbcoumEEuwHJ+hBjBavFdBY+9DDGL1dxDddORSj7e4VwDTLRnnqZpplMT+SkvxN+udNJrw3YjhqHxHlh9AAAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/villaarea.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/villaarea.4ea0479f.png");}}),
"[project]/src/assets/specicons/villaarea.png.mjs { IMAGE => \"[project]/src/assets/specicons/villaarea.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/villaarea.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAArUlEQVR42m2POQvCQBSE04mtYgQlGpVYWygoFlqK9xF345W4gniARP+hPyzLuG9RFEkx8GC+N8MYiXrnmeyOpBL+FJFn0GFNNyi5AcwBU+JwuEB2yAmSBKC8DNA632G7vjabpxD5yVonaSDTZ7AXPhrHG2riguJ8h1TP/QIU7XhCm6QK2yP9C1S9g6oI9SeZ7esDBXV/AJkbr2DNtjqWPqnOVLU0wHjPjGJmSvJexlJssOxoMiQAAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/structure.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/structure.fcfcb6ff.png");}}),
"[project]/src/assets/specicons/structure.png.mjs { IMAGE => \"[project]/src/assets/specicons/structure.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/structure.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAqklEQVR42m2POQvCQBSEtxOPKlG8sBUUbMTOwgMhHomLeEUNFkER0imCEhD/mj9sl3F3SUyQFAOPNx/z3pBUp/dJ9y0uhD8x6RE5hMvMYK4Ug7gEkBtS1BYOms4ZjcMJVbr/gQoomTa63hWF6QYVYcpZH68ioGztQP23SqnbLmaPF/KTdQQUzS2Mu4/W8YK262F0e0KLJfCsuCcXeiDNWIY/MBLUZAk1ufS+iY5rIZf8gPUAAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/specicons/clubhouse.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/clubhouse.5e95ed0c.png");}}),
"[project]/src/assets/specicons/clubhouse.png.mjs { IMAGE => \"[project]/src/assets/specicons/clubhouse.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/specicons/clubhouse.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 61,
    height: 61,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAoUlEQVR42m2PuwrCMBiFs4mliIODizg4CY6iY5oqgmi9FApCKS5epkaHWl36bj6Y4dj8bSiUDgdOcr5/+Fhryr9tx1N5UMtPb0yXhtFEMfOwxA6DY4hRcKZu/gnoLA8Yhxc48gX3mWIS3dBd+RXQ907YvDMCeJxg+8kw9KMK6K0DzK4xuEwgHinmd0lHBiAD293DXpTJuyUKE1ZqNpkovf0BjxVrU12VR64AAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/VillaSpecs.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>VillaSpecs)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/Maskgroup.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/Maskgroup.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$Maskgroup2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/Maskgroup2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/Maskgroup2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/vs1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/vs1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$vs2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/vs2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/vs2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/area.png.mjs { IMAGE => "[project]/src/assets/specicons/area.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/location.png.mjs { IMAGE => "[project]/src/assets/specicons/location.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/type.png.mjs { IMAGE => "[project]/src/assets/specicons/type.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/totalvillas.png.mjs { IMAGE => "[project]/src/assets/specicons/totalvillas.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/plotarea.png.mjs { IMAGE => "[project]/src/assets/specicons/plotarea.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/villaarea.png.mjs { IMAGE => "[project]/src/assets/specicons/villaarea.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/structure.png.mjs { IMAGE => "[project]/src/assets/specicons/structure.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/specicons/clubhouse.png.mjs { IMAGE => "[project]/src/assets/specicons/clubhouse.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
;
;
;
;
;
;
;
;
function VillaSpecs() {
    _s();
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: '(max-width: 768px)'
    });
    const data = [
        {
            id: 1,
            name: "Area",
            value: "17 acres",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$area$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 2,
            name: "Location",
            value: "Kongarakalan",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$location$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 3,
            name: "Type",
            value: "4BHK Villas",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$type$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 4,
            name: "Total villas",
            value: "163",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$totalvillas$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 5,
            name: "Plot area",
            value: "298-351 Sq. Yds",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$plotarea$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 6,
            name: "Villa area",
            value: "3,718-4,711 Sq.ft",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$villaarea$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 7,
            name: "Structure",
            value: "G+2",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$structure$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 8,
            name: "Clubhouse",
            value: "20500 SFT",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$specicons$2f$clubhouse$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "py-3 py-md-5 villa-specs",
        id: "villa-specs",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "container",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "px-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "villa-specs-title title-container",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            className: "mb-0 Title ",
                            children: "Villa Specifications"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/VillaSpecs.js",
                            lineNumber: 36,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/Components/VillaSpecs.js",
                        lineNumber: 35,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "row align-items-start gap-3 gap-lg-0",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "col-lg-7 d-flex flex-column gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                        className: "fw-bold mb-0 Heading",
                                        children: isMobile ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                            children: [
                                                "Designed for Comfort, ",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                                    lineNumber: 43,
                                                    columnNumber: 41
                                                }, this),
                                                "Built with Intention"
                                            ]
                                        }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                            children: [
                                                "4BHK Gated Villa  ",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                                    lineNumber: 44,
                                                    columnNumber: 37
                                                }, this),
                                                "Community in Adibatla"
                                            ]
                                        }, void 0, true)
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/VillaSpecs.js",
                                        lineNumber: 41,
                                        columnNumber: 15
                                    }, this),
                                    isMobile ? null : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: " villadesc",
                                        children: "Searching for 4 BHK villas for sale in Hyderabad that feel spacious and soulful? Look no further."
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/VillaSpecs.js",
                                        lineNumber: 46,
                                        columnNumber: 34
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "row gx-2 gx-lg-4 gy-2 gy-lg-4 mb-2 mb-lg-0 ",
                                        children: data.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "col-6",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "d-flex align-items-center p-1 p-md-3 villacont",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                            src: item.icon,
                                                            alt: `${item.name} icon`,
                                                            className: "me-3 villaicon"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/VillaSpecs.js",
                                                            lineNumber: 54,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h6", {
                                                                    className: "mb-1 villaspecshead",
                                                                    children: item.name
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                                                    lineNumber: 60,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                    className: "mb-0 villaspecdetail",
                                                                    children: item.value
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                                                    lineNumber: 61,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/Components/VillaSpecs.js",
                                                            lineNumber: 59,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                                    lineNumber: 53,
                                                    columnNumber: 21
                                                }, this)
                                            }, item.id, false, {
                                                fileName: "[project]/src/Components/VillaSpecs.js",
                                                lineNumber: 52,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/VillaSpecs.js",
                                        lineNumber: 50,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/Components/VillaSpecs.js",
                                lineNumber: 40,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "col-lg-5 position-relative d-flex flex-column align-items-center justify-content-center gap-2 ",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "https://urbanranch.irarealty.in/_next/static/media/vsmobile.eeeaceed.webp",
                                    alt: "",
                                    className: "img-fluid rounded w-100"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/VillaSpecs.js",
                                    lineNumber: 74,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/VillaSpecs.js",
                                lineNumber: 70,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/VillaSpecs.js",
                        lineNumber: 39,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/VillaSpecs.js",
                lineNumber: 34,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/VillaSpecs.js",
            lineNumber: 33,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/VillaSpecs.js",
        lineNumber: 32,
        columnNumber: 5
    }, this);
}
_s(VillaSpecs, "7khsyUHgctuHIPa2/KlDS6LcnT0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = VillaSpecs;
var _c;
__turbopack_context__.k.register(_c, "VillaSpecs");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/g1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g1.5e560d37.webp");}}),
"[project]/src/assets/UrImages/desktop/g1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/g1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/g1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 395,
    height: 391,
    blurDataURL: "data:image/webp;base64,UklGRmABAABXRUJQVlA4TFQBAAAvB8ABEM1VICICHgiADQIAAIAI/wlEV0QAgAARAAAAAAAACAgAIAAAAAAAAECBAABfcg4d7l7iat0DAADwQABsEAAAAM5/ntTJkYMIogSkCAgACAAAAAAAAAAAAAAAAAgAQOhCEERchR/oKTehPBAAHEQAAIDzX6GUQspNUYVQAHgAAAAAAAAAAAAAAAAAAAAAADwBFBQgSEOgaSVu18YDkQAAAAAAOP8wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYOTU/abAosAwQkwkLNlGsZuH8JKrKi4V7JX7VmtAp7n6TjTWL9SrpP0LzehJBIwv/R8Z9sZ41CJFuxNYQ2UuBrKcQLWQ+cylO0HJhsbxSs61lOcSHwJ+guBg0XhRywghj+c0WrAPPB23+USFfh37tkKUuXRN4dzzoqOHFpuquQC8B2QEdilpxZkLXJgN",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/g2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g2.04ce17b6.webp");}}),
"[project]/src/assets/UrImages/desktop/g2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/g2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/g2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 397,
    height: 227,
    blurDataURL: "data:image/webp;base64,UklGRh8BAABXRUJQVlA4TBMBAAAvBwABEM1VICICHgiACQMAAAAZCAcKCPwAAAAAAAAAAAAAAAAAAAAAAAAADwAAjk4dpXJfoGPqLwAAADwQgBMIAACA81/yCe2pAYMH4HkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAjgc62PBCAHAQAAIDzdy98JVhAaAAAAAAAAAAAAAAAAAAAAAAAAAAGAAZgAEhooIFtsrzZeyASAAAAAADnHwYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACMPLBds3ZzQQd6EFiz5V+Ux7/rk9YgjRdIkjUy78V9zlXvLHXBf7iFp+EF+w1yWX3XgQdjMDA+p0FM8DgZEIgJzf12rMknIbBJtfZM3kq1NgA=",
    blurWidth: 8,
    blurHeight: 5
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/g3.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g3.e89ba66c.webp");}}),
"[project]/src/assets/UrImages/desktop/g3.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/g3.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/g3.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 391,
    height: 636,
    blurDataURL: "data:image/webp;base64,UklGRhwBAABXRUJQVlA4TBABAAAvBMABEM1VICICHgiACQMAAAD2TpJfwgEpAQAAAAAAAAAHAAAAAAAAAAAAAAgAQAToB8AvJGg1EAAAgAcCkMIAAABw/tUrSgoEYAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIDKDPikd+M9EAATBgAAgPNnm21gdsFxAQ4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOBkhJ50Lw9EAgAAAADg/DMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAljeNae+sJzIgZnQj3lXNiEkWV6/10xKZBf5lgAT00ucoQefHTIHcy1ewRcYbcL05n+KZp/JmuG40LrscwCllhQfBs3yfan99oes6gSKhMg==",
    blurWidth: 5,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/g4.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g4.b1bbef3f.webp");}}),
"[project]/src/assets/UrImages/desktop/g4.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/g4.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/g4.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 397,
    height: 347,
    blurDataURL: "data:image/webp;base64,UklGRkYBAABXRUJQVlA4TDoBAAAvB4ABEM1VICICHgiADQIAAIBQ+Re0IhLgQABACAAcwAEAAAAAAAAAAAAcAAAQkEQQnAicBafDK3EAAAA8EIAcBAAAgPPft3+wzZSsADTLBwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQTMlnV5IAA5CAAAAOe/raRQgwFMQMAAAAAAAAAAAAAAAAAAAAAAAAAQAAARqIxQCpH10XfvgUgAAAAAAJx/GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADBS4rj9TOMddK8D7pEaljMw+VdP1wCv2AlpZMrKX6M7T75wdx699VxsOqjXKEszF4mJZE67yxrVECUB8itI4vhzIDONk5dGgLDN0qgs1dmbQv3yTCBo83dGtfBC4yaX/BqHQNQil+PM+i1pFoCggLOY9yK1Aw==",
    blurWidth: 8,
    blurHeight: 7
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/g5.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g5.494d9c90.webp");}}),
"[project]/src/assets/UrImages/desktop/g5.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/g5.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/g5.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 397,
    height: 263,
    blurDataURL: "data:image/webp;base64,UklGRhUBAABXRUJQVlA4TAkBAAAvBwABEM1VICICHgiACQMAAADkBHEAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAEA4DD/MKMLZ2jP6FwAAgAcCcAIBAABw/lvt8zMCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFI+6n9o8ELQTCAAAgPM/b+0fQXAXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAJXZPBAJAAAAAIDzDwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABGHt963qpL4OYMEqPZuFmFSU/Fkj4mKP63YzPa8Wj21s+UachPzuBFnF6IkD1ZggPNHS7Avk6E+0II3/RpFDjbRaHyY6RJv+zQAA==",
    blurWidth: 8,
    blurHeight: 5
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/g1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g1.25cd8b10.webp");}}),
"[project]/src/assets/UrImages/mobile/g1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/g1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/g1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 141,
    height: 149,
    blurDataURL: "data:image/webp;base64,UklGRmEBAABXRUJQVlA4TFUBAAAvB8ABEM1VICICHgiADQIAAICn6DiQy4UAAAkgAAAAAAAAAoAAgAAAAAAAAEAgAQB+vxPkUdMFWq8DAADwQABsEAAAAM7fva4iSQjEQQQ8ggCAAAAAAAAAAAAAAAAAAAAACIIKHhDpEl2oiXe98kAAbBAAAADO/6Uegd+r5+oQBAgAAAAAAAAAAAAAAAAAAAAAAABBgBQFUCTgqR7+2vNAJAAAAAAAzj/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAATnWzdSg6IvQ3znj3UJXOrghwleeTrgPbr0K9Gv2RLcKNVBCxZFiklStUA4eusHk0uJIv0iDKAHGtB2ao8PEOpb1TD6T2ehOF5YYSn2cUTxxVscnP0uFivFPhwbfYzAM8ivgDwtvLZ4eAECk829EEEKcuXQi3qGCbc01EuPZZc/wjsk4B2Nhk7kdUpemAwA=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/g2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g2.9f3464f1.webp");}}),
"[project]/src/assets/UrImages/mobile/g2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/g2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/g2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 141,
    height: 149,
    blurDataURL: "data:image/webp;base64,UklGRlsBAABXRUJQVlA4TE8BAAAvB8ABEM1VICICHgiADQIAAIBp90gQQiEcgAIAAAAAAAAAAAAAAAAAQAABAAAASMKivHqURIqkXN0BAAA8EAAcRAAAgPO/W6nBZR+DElSIAAkAAAAAAAAAAAAAAAAAAAAAAAAAAABPCCJQt7XbeSAANggAAADnP///uVIoilQAAAAAAAAAAAAAAAAAAAAAAAAAAAAKcEDCwUEd/6X6fx6IBAAAAADA+QcYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwIKtr+StSZ1nAg1CEOyITGBPFw6Arx4PqjG4+NatSb5t139lJR3Tj9geNlVQvbr2WHpNz5KL0bzAH7gKAJkJhYpY8YQ4kdKZeNSRHOaICJAmAlHA+h6ViT5nmD0sgggQy9SvnRmB/K/SzoK8JH4jWy5yV0sWvs/Bof/6j8ZzQPSDuKGxsprJQPwA=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/g3.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g3.d48406b3.webp");}}),
"[project]/src/assets/UrImages/mobile/g3.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/g3.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/g3.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 289,
    height: 135,
    blurDataURL: "data:image/webp;base64,UklGRgcBAABXRUJQVlA4TPsAAAAvB8AAEM1VICICHghACgMAAAChSII4PAQlAAgAAIAAAAAAAAAAAAAAAAAAAAAAEAFAAihllogAAAB4IMAmAAAAAOfvegMdAASEhAAAAAAAAAAAAAAAAAAAAAAAAAAAABAEEFCJHJV4IAAkAAAAAOc//X7tZx4AMAwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAA2+AXwgeiAQAAAAAwPlnAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACyT8p1MEuxeshioXWh6phFvlkVPfDhsXlzaEKdnL3Z+QFZHlUtX6jBaA3Y+px0BYsb/FfBv0UNGldYTghcEBwA=",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/g4.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g4.dd1f694f.webp");}}),
"[project]/src/assets/UrImages/mobile/g4.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/g4.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/g4.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 141,
    height: 149,
    blurDataURL: "data:image/webp;base64,UklGRloBAABXRUJQVlA4TE4BAAAvB8ABEM1VICICHgiADQIAAADVdaoTQogSFIQAEAJABAAAAAAAAAAACAAAAKBQEAgA0FEQjQ7viT8dAADAAwHKQQUAADj/7Wq17aOqjgBqgH0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEEzqq1PQ8EwAYBAADg/PtKZzjoBACBACAAAAAAAAAAAAAAAAAAAAAAAAAABDiiobyS3Pr9LQ9EAgAAAADg/AMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYkC2tx4LV54RAc9zLVMKiDzZyc41Vz8CdGRy7dT+8YSGDo9m3RTL+HRpn/0oUEzYGdIqm7XLnh4BiGJa3TNkTtwFrFPgqRIFCFwgAtJC1xutvz+CEuJAsyRik0wH10ptv7UieeDdJvXklwqXIKCl7FhoQdMgni3tztGQpZ/bQeHxLe4R+1ufs",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/g5.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/g5.44f3dde2.webp");}}),
"[project]/src/assets/UrImages/mobile/g5.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/g5.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/g5.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 141,
    height: 149,
    blurDataURL: "data:image/webp;base64,UklGRkUBAABXRUJQVlA4TDkBAAAvB8ABEM1VICICHghADgIAAABZWw0ZEAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAkbAaE1Fkhk33v0UAAAAeCEAKAwAAwPn/d5U0BQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAitld3HghADgIAAMD5b/en/hNJAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEMT67dd7IBIAAAAAAOcfYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwICc3mfY3+MVAeQhfUmJFOU792Lt/jmYoa4MFpOrbn++clPVNo0ToRj7wfRdN4yeRvillhvrlESlBNmgBX0nZYe3J6aqYWiv8FPa4ghHKfFSMYczJqvXFs1szt2Fp1vYrF/nNQRC8FQEPQVWGRagigBAVRIIwXDKAA==",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/Vector.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Vector.308ff6b7.webp");}}),
"[project]/src/assets/Vector.webp.mjs { IMAGE => \"[project]/src/assets/Vector.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/Vector.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 195,
    height: 185,
    blurDataURL: "data:image/webp;base64,UklGRqEAAABXRUJQVlA4TJUAAAAvB8ABEM1VICICHghADgIAAIBr89WiFgAACAAAAAAAAAAAAAAAAAAAAAAAAADAAACAwhAggfLf/QQAACI8kGECAAAAgPNf5AgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAoy1Vb9op1aykaiRZ9oB2CKHmIQDnKFqaTBPC6nUD1GjhD4C4C/snMmYzsacAhBQA=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/gallery/Vector.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/Vector.84658b38.webp");}}),
"[project]/src/assets/gallery/Vector.webp.mjs { IMAGE => \"[project]/src/assets/gallery/Vector.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/gallery/Vector.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 155,
    height: 147,
    blurDataURL: "data:image/webp;base64,UklGRq0AAABXRUJQVlA4TKEAAAAvB8ABEM1VICICHgiADQIAAIAXJBMVRZC7iCpJFAAAAAAAAAAAAAAAAAAAAAAAQBD1oIcir6igIrgcAAAgwgMZJgAAAAA4/0WHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkfIc3dXLxeyMO6M6pozwA4USthu8FCuudvAFHAjhqoDWZCMxt4YqlwJCRJN49BhOYgwc5pUlhJ74AAA=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/Gallery.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>Gallery)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/g1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/g1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/g2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/g2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/g3.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/g3.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/g4.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/g4.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/g5.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/g5.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/g1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/g1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/g2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/g2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/g3.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/g3.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/g4.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/g4.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/g5.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/g5.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/Vector.webp.mjs { IMAGE => "[project]/src/assets/Vector.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/gallery/Vector.webp.mjs { IMAGE => "[project]/src/assets/gallery/Vector.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
;
;
;
;
;
;
;
;
function Gallery() {
    _s();
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 991px)"
    });
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "py-4  position-relative",
        style: {
            backgroundColor: "var(--gallerybg)"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                alt: "Decoration",
                className: "position-absolute start-0 img-fluid",
                style: {
                    bottom: isMobile ? 0 : "22%",
                    zIndex: 0
                }
            }, void 0, false, {
                fileName: "[project]/src/Components/Gallery.js",
                lineNumber: 21,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$gallery$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                alt: "Decoration",
                className: "position-absolute end-0 img-fluid",
                style: {
                    top: isMobile ? 0 : "7%"
                }
            }, void 0, false, {
                fileName: "[project]/src/Components/Gallery.js",
                lineNumber: 27,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container ",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            className: "mb-4 GalleryTitle ps-2 ps-lg-0",
                            children: "Gallery"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Gallery.js",
                            lineNumber: 36,
                            columnNumber: 11
                        }, this),
                        isMobile && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "",
                            style: {
                                position: "relative",
                                zIndex: 10
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "row gx-2 gy-2 ",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "col-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                                alt: "Gallery Image 1",
                                                className: "img-fluid rounded w-100",
                                                style: {
                                                    objectFit: 'cover'
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Gallery.js",
                                                lineNumber: 46,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 45,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "col-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                                alt: "Gallery Image 2",
                                                className: "img-fluid rounded w-100",
                                                style: {
                                                    objectFit: 'cover'
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Gallery.js",
                                                lineNumber: 54,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 53,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 44,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "row gx-2 gy-2 mt-1",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "col-12",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                            alt: "Gallery Image 3",
                                            className: "img-fluid rounded w-100",
                                            style: {
                                                objectFit: 'cover'
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 66,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/Gallery.js",
                                        lineNumber: 65,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 64,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "row gx-2 gy-2 mt-1",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "col-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g4$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                                alt: "Gallery Image 4",
                                                className: "img-fluid rounded w-100",
                                                style: {
                                                    objectFit: 'cover'
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Gallery.js",
                                                lineNumber: 78,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 77,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "col-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$g5$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                                alt: "Gallery Image 5",
                                                className: "img-fluid rounded w-100",
                                                style: {
                                                    objectFit: 'cover'
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Gallery.js",
                                                lineNumber: 86,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 85,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 76,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/Gallery.js",
                            lineNumber: 42,
                            columnNumber: 13
                        }, this),
                        !isMobile && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "row g-3 justify-content-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "col-md-4 d-flex flex-column justify-content-end align-items-end",
                                    style: {
                                        zIndex: 10
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                            alt: "Gallery Image 1",
                                            className: "img-fluid w-100",
                                            style: {
                                                maxHeight: 391,
                                                objectFit: 'cover',
                                                borderRadius: 15
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 103,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                            alt: "Gallery Image 2",
                                            className: "img-fluid w-100 mt-3",
                                            style: {
                                                maxHeight: 227,
                                                objectFit: 'cover',
                                                borderRadius: 15
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 109,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 102,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "col-md-4 d-flex align-items-center justify-content-center",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                        src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                        alt: "Gallery Image 3",
                                        className: "img-fluid w-100",
                                        style: {
                                            maxHeight: 636,
                                            objectFit: 'cover',
                                            borderRadius: 15
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/Gallery.js",
                                        lineNumber: 119,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 118,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "col-md-4 d-flex flex-column justify-content-start",
                                    style: {
                                        zIndex: 10
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g4$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                            alt: "Gallery Image 4",
                                            className: "img-fluid w-100",
                                            style: {
                                                maxHeight: 347,
                                                objectFit: 'cover',
                                                borderRadius: 15
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 129,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$g5$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                            alt: "Gallery Image 5",
                                            className: "img-fluid w-100 mt-4 rounded",
                                            style: {
                                                maxHeight: 263,
                                                objectFit: 'cover',
                                                borderRadius: 15
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Gallery.js",
                                            lineNumber: 135,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/Gallery.js",
                                    lineNumber: 128,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/Gallery.js",
                            lineNumber: 100,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/Gallery.js",
                    lineNumber: 34,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Gallery.js",
                lineNumber: 33,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/Gallery.js",
        lineNumber: 20,
        columnNumber: 5
    }, this);
}
_s(Gallery, "7khsyUHgctuHIPa2/KlDS6LcnT0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = Gallery;
var _c;
__turbopack_context__.k.register(_c, "Gallery");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/smarticons/fan.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/fan.dde164cf.png");}}),
"[project]/src/assets/smarticons/fan.png.mjs { IMAGE => \"[project]/src/assets/smarticons/fan.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/smarticons/fan.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 49,
    height: 42,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAHCAYAAAA1WQxeAAAAzklEQVR42k2NMQuCQACF7zDIhgTd1CGpoSE5TJBDCpMME8ElcFBXBRdFFwVdxB/g5l/wd3YnDb3pPd7HewD8xDAMnKbpU5blE/wLYyxLkrSHEII0TbHneRfioaIovKZpImjb9hHHMTIMQ86yDAdBoFqWpURRhEhnAdM0DxRIkkRbliWb5zmhmQK6rovrDb3ous6p69rp+94riuLO8/xuLTmO2/q+f66q6tY0zYsAbp7npm3bR5ZlN4CY0zAMbhiGqiAIO7pG5q/jOL4RQuIXaSU0m+CsKm4AAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 7
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/smarticons/smartlock.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/smartlock.318e9b7f.png");}}),
"[project]/src/assets/smarticons/smartlock.png.mjs { IMAGE => \"[project]/src/assets/smarticons/smartlock.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/smarticons/smartlock.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 33,
    height: 42,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAYAAAAICAYAAADaxo44AAAAwklEQVR42jWOOwuCUACFLwSutdQWCOXoI6ikyBJcyggh6Q63Ai96B1F0F3US3Fx87K6Ci78wKzzwLecbzgGu60pRFF3DMFQJITuKokbgmzRN72VZorqucZ7nL03TtqIoLkGWZc+u60iSJJc4js9BEChVVT2AaZpSX96KooCe5ymWZW1Ylp0BVVV5mqbHPRNBEBYcx81/G7ZtH9u2fTdNg3VdX/M8/xeO45wghKxhGCuE0JphmOkgDj2y7/syxng/3P0AXFE8m52USRkAAAAASUVORK5CYII=",
    blurWidth: 6,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/smarticons/voice_assistant.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/voice_assistant.537a8c56.png");}}),
"[project]/src/assets/smarticons/voice_assistant.png.mjs { IMAGE => \"[project]/src/assets/smarticons/voice_assistant.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/smarticons/voice_assistant.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 30,
    height: 51,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAICAYAAAAx8TU7AAAAiElEQVR42jXNMQtCIRDA8RuaLKhcRD9CjUVRECI1OIhDRoNDtImbq6vg6u63fd6Dd3D8+Q3HQc75PebWe/9j0aCUOhFCVkKINRYNWuurlPJojDmPHtDgnJPe+1dKyWPR8zljbMs534/u5nNr7YNSulkWDa21XwjhMr4+sWiotX5ijPdSisEOfyfxqC1tqTecgQAAAABJRU5ErkJggg==",
    blurWidth: 5,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/smarticons/remote_access.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/remote_access.ed2ce684.png");}}),
"[project]/src/assets/smarticons/remote_access.png.mjs { IMAGE => \"[project]/src/assets/smarticons/remote_access.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/smarticons/remote_access.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 42,
    height: 42,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAyklEQVR42k2OsQqCUBiFL4FTQYmbc0TUEFQahTbk4CRcAocKQbPUBp18A0F0F1cFR0dfsHMdxLOe83/fT8gogiDMXNc9maa5LYqCxnF8G0qe56dRFKlZltEwDK9BEMhVVd2H0nEcqa7rZ9u2nzzP2UgFadNjLcs6UkrXaZoaXdf9MHqDZEAnEaAUTdOWSZIYKL5sBNIDOoUdE2D2oiguyrKkTdO8bNs+MB3T9n7P884cx00wmuu6vsJAHkoW3/dl/CCBtIPu0mNH+QMf2kYXa3QYNQAAAABJRU5ErkJggg==",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/smarticons/wiring.png (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/wiring.9755c1fe.png");}}),
"[project]/src/assets/smarticons/wiring.png.mjs { IMAGE => \"[project]/src/assets/smarticons/wiring.png (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/smarticons/wiring.png (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png__$28$static__in__ecmascript$29$__["default"],
    width: 42,
    height: 42,
    blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAsElEQVR42lWPKwvDMBSFb2EzhRbGRE1hqoOKmY2JqpqJvdRYGDVzla2sLJQSEZ1A/u76uSwinOTcex4iwcnzPDHG3K21H+ecaprmGPKilDporR9VVe3atj0vQ2+J43gVRZFkWZZM0/Sa51mBi6LYjON4k77vL2maruu63g/D8Oy67gouy3Lrvf8KFw8+IRkCs8SyIIMcsshjA8YWeyEIgQhGQIL+JV+qnKhENSpSNeR/HqU+MlUhQ1QAAAAASUVORK5CYII=",
    blurWidth: 8,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/s1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/s1.950574e7.webp");}}),
"[project]/src/assets/UrImages/desktop/s1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/s1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/s1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 722,
    height: 619,
    blurDataURL: "data:image/webp;base64,UklGRkMBAABXRUJQVlA4TDcBAAAvB4ABEM1VICICHghADgIAAIDK+b1hmEcAAIAAgAAAAAAAAAAAAACAAAAAACAAImZglSBA8C0DhAwAAIAHAmCDAAAAcP7b298q3e4JwI8DAgQAAAAAAAAAAAAAAAAAAAAAAAABAAAAIBHVp+SBANggAAAAnP+5LwgQAAAAAAABAAAAAAAAAAAAAAAAAAAAAAQiihCCiip7rP7V9nsgEgAAAAAA598AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4Jy2esacwYxIWffj8XbHxdPzfZpzAREzIgFS/IPhqYy1bFla29rwZcCeoP10kDSvJVpQsLKJqhxy6ZQ8+uZVdURp86MqrC6P3ml3yiXIJIZesic5QLuL9XTSZeyQBBvMQ3R0AvAsTeCMByW2InMz6Es/PwA=",
    blurWidth: 8,
    blurHeight: 7
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/slmbimg.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/slmbimg.6be35734.webp");}}),
"[project]/src/assets/slmbimg.webp.mjs { IMAGE => \"[project]/src/assets/slmbimg.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/slmbimg.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 290,
    height: 125,
    blurDataURL: "data:image/webp;base64,UklGRvIAAABXRUJQVlA4TOYAAAAvB4AAEM1VICICHgiwCQAAAACgADkAAgAAAAAAAAAAAAAAAAAAAAAAgAOc4OAQABkCDoBTHQEAAMADATYBAAAAOP9VM/uT4wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAEEA8E2AQAAADg/ImAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkFPB361rzgORAAAAAAA4/wYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJ6O/nfUr6hvKaBqIlFJY/Zt6zjleq6jlxhUr+PQW8f8FJKSzNLIn1TZQAw==",
    blurWidth: 8,
    blurHeight: 3
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/SmartLiving.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>SmartLiving)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/smarticons/fan.png.mjs { IMAGE => "[project]/src/assets/smarticons/fan.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/smarticons/smartlock.png.mjs { IMAGE => "[project]/src/assets/smarticons/smartlock.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/smarticons/voice_assistant.png.mjs { IMAGE => "[project]/src/assets/smarticons/voice_assistant.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/smarticons/remote_access.png.mjs { IMAGE => "[project]/src/assets/smarticons/remote_access.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/smarticons/wiring.png.mjs { IMAGE => "[project]/src/assets/smarticons/wiring.png (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/s1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/s1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/slmbimg.webp.mjs { IMAGE => "[project]/src/assets/slmbimg.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$style$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/src/Components/style.module.css [client] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
;
;
;
;
function SmartLiving() {
    _s();
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: '(max-width: 991px)'
    });
    const issmMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: '(max-width: 450px)'
    });
    const data = [
        {
            id: 1,
            name: "App-Controlled Lighting <br> & Fan Automation",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$fan$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            width: 48.18,
            height: 42,
            mbwidth: 24.09,
            mbheight: 21
        },
        {
            id: 2,
            name: "Smart Door Locks <br> & Entry Alerts",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$smartlock$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            width: 32.2,
            height: 42,
            mbwidth: 16.1,
            mbheight: 21
        },
        {
            id: 3,
            name: "Voice Assistant Compatibility <br> (Alexa/Google)",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$voice_assistant$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            width: 30,
            height: 50.28,
            mbwidth: 15,
            mbheight: 25.14
        },
        {
            id: 4,
            name: "Remote-Access for <br> Appliances & Devices",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$remote_access$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            width: 42.01,
            height: 42,
            mbwidth: 21,
            mbheight: 21
        },
        {
            id: 5,
            name: "Future-Ready Automation <br> Wiring Throughout",
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$smarticons$2f$wiring$2e$png__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            width: 42,
            height: 42,
            mbwidth: 21,
            mbheight: 21
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "py-4 bg-white",
        id: "smart-living",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "container text-center",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "px-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h5", {
                        className: "mb-3 fw-bold text-start Heading",
                        children: "Smart Living, Without Lifting A Finger"
                    }, void 0, false, {
                        fileName: "[project]/src/Components/SmartLiving.js",
                        lineNumber: 26,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mb-0 pb-md-4 text-start smartliving_p",
                        children: [
                            " ",
                            !isMobile ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    "Your villa at IRA Urban Ranch comes fully pre-fitted with complete home automation -",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {
                                        className: "d-none d-md-block"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/SmartLiving.js",
                                        lineNumber: 28,
                                        columnNumber: 93
                                    }, this),
                                    "designed to make everyday life smoother, safer, and more intuitive for your family."
                                ]
                            }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    "Your villa at ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "IRA Urban Ranch comes"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/SmartLiving.js",
                                        lineNumber: 29,
                                        columnNumber: 116
                                    }, this),
                                    " fully pre-fitted with ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "complete home automation"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/SmartLiving.js",
                                        lineNumber: 29,
                                        columnNumber: 167
                                    }, this),
                                    " -",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {
                                        className: "d-none d-md-block"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/SmartLiving.js",
                                        lineNumber: 29,
                                        columnNumber: 200
                                    }, this),
                                    "designed to make everyday life smoother, safer, and more intuitive for your family."
                                ]
                            }, void 0, true)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/SmartLiving.js",
                        lineNumber: 27,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "row align-items-center ",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "col-lg-5",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "row row-col-1 g-4 text-start my-3 ",
                                    children: data.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: isMobile ? "col-6 col-lg-12 mt-0 " : "col-6 col-lg-12 d-flex align-items-lg-center align-items-start flex-md-row flex-column smartliving_icon_container mb-4 my-md-0 my-lg-3 ",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "me-3 align-items-center smartliving_icon",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                            src: item.icon,
                                                            alt: item.name,
                                                            width: isMobile ? item.mbwidth : item.width,
                                                            height: isMobile ? item.mbheight : item.height,
                                                            objectFit: "contain"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/SmartLiving.js",
                                                            lineNumber: 44,
                                                            columnNumber: 23
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/SmartLiving.js",
                                                        lineNumber: 41,
                                                        columnNumber: 21
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/SmartLiving.js",
                                                    lineNumber: 40,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "mb-0 me-1 py-2 smartliving_icon_name",
                                                    dangerouslySetInnerHTML: {
                                                        __html: item.name
                                                    }
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/SmartLiving.js",
                                                    lineNumber: 54,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, item.id, true, {
                                            fileName: "[project]/src/Components/SmartLiving.js",
                                            lineNumber: 39,
                                            columnNumber: 17
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/SmartLiving.js",
                                    lineNumber: 37,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/SmartLiving.js",
                                lineNumber: 36,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "col-lg-7 text-center",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$slmbimg$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$s1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                    alt: "Smart Living",
                                    className: "img-fluid rounded shadow w-100"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/SmartLiving.js",
                                    lineNumber: 62,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/SmartLiving.js",
                                lineNumber: 61,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/SmartLiving.js",
                        lineNumber: 34,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/SmartLiving.js",
                lineNumber: 25,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/SmartLiving.js",
            lineNumber: 24,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/SmartLiving.js",
        lineNumber: 23,
        columnNumber: 5
    }, this);
}
_s(SmartLiving, "jf/mzC06cvb1oOIuIkJgFsHIyHo=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = SmartLiving;
var _c;
__turbopack_context__.k.register(_c, "SmartLiving");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/mp.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/mp.93ccc173.webp");}}),
"[project]/src/assets/UrImages/desktop/mp.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/mp.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/mp.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 1438,
    height: 713,
    blurDataURL: "data:image/webp;base64,UklGRtQAAABXRUJQVlA4TMgAAAAvB8AAAM1VICICHggACQAAAADua3cDAAYMAAAAABgAAAAAAAAAAAAAAAAAAAAAgAEMBhum+QEAADwQYBMAAACA8//qJQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA6NT+dw8E2AQAAADg/F9/JQUCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAQdHlB88jaJxfYPaEgpBUNVBUJ4fbx4nieujXNTAGTKGvlVLQ4d/83yGFH8fJPo61Manc8mAZ65O/ICw==",
    blurWidth: 8,
    blurHeight: 4
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/mp.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/mp.7e013606.webp");}}),
"[project]/src/assets/UrImages/mobile/mp.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/mp.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/mp.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 328,
    height: 239,
    blurDataURL: "data:image/webp;base64,UklGRjEBAABXRUJQVlA4TCUBAAAvB0ABEM1VICICHgiADQIAAIBvX9nonkEAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAB5QX5D9U8wAAADwQtBQGAACA85eqVgEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADANlttp/fPAwEwYQAAADj/77XlvQJcAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAADnF7L3s/U8EHIkBgAAgPMfjQMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD1KxPlR1u/npPNDTnQoVdmV6NrT8eVkfdmmouw8vhVCzPMeOvp29m5GZeHG10fam6hAy+gfJjf+Ml5J8Ak0wrTkUWeEjkWv4Zbw+RiliAESH3wW8pVbDWpT75z1lpU79ZwPgA=",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/formpopup.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__),
    "openStartupModal": (()=>openStartupModal)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/axios/lib/axios.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$bootstrap$2f$esm$2f$Spinner$2e$js__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Spinner$3e$__ = __turbopack_context__.i("[project]/node_modules/react-bootstrap/esm/Spinner.js [client] (ecmascript) <export default as Spinner>");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
let externalOpenModal = null; // Global function holder
const StartupModal = ()=>{
    _s();
    const modalRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const modalInstance = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [showContent, setShowContent] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [name, setName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [phone, setPhone] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    // Auto-open after 3 seconds
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "StartupModal.useEffect": ()=>{
            const timer = setTimeout({
                "StartupModal.useEffect.timer": ()=>{
                    showModal();
                }
            }["StartupModal.useEffect.timer"], 3000);
            return ({
                "StartupModal.useEffect": ()=>clearTimeout(timer)
            })["StartupModal.useEffect"];
        }
    }["StartupModal.useEffect"], []);
    // Make available globally
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "StartupModal.useEffect": ()=>{
            externalOpenModal = showModal;
        }
    }["StartupModal.useEffect"], []);
    const showModal = ()=>{
        if (!modalRef.current) return;
        __turbopack_context__.r("[project]/node_modules/bootstrap/js/dist/modal.js [client] (ecmascript, async loader)")(__turbopack_context__.i).then(({ default: Modal })=>{
            modalInstance.current = new Modal(modalRef.current);
            modalInstance.current.show();
            document.body.style.overflow = "hidden";
            modalRef.current.addEventListener("shown.bs.modal", ()=>setShowContent(true), {
                once: true
            });
            modalRef.current.addEventListener("hidden.bs.modal", ()=>{
                setShowContent(false);
                document.body.style.overflow = "auto";
            }, {
                once: true
            });
        });
    };
    const handleClose = ()=>{
        modalInstance.current?.hide();
        setShowContent(false);
        document.body.style.overflow = "auto";
    };
    const handleSubmit = async (e)=>{
        e.preventDefault();
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("name", name);
            formData.append("phone", phone);
            formData.append("message", "Startup Modal Submission");
            formData.append("email", ""); // dummy
            formData.append("property", "Urban Ranch");
            await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"].post("https://irarealty.in/cms/api/submitContact", formData);
            alert("Submitted successfully!");
            setName("");
            setPhone("");
            const link = document.createElement("a");
            link.href = "/UR_MiniBrochure.pdf";
            link.download = "UR_MiniBrochure.pdf";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            handleClose();
        } catch (error) {
            console.error("Submission error", error);
            alert("Something went wrong. Please try again.");
        } finally{
            setLoading(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "modal fade overflow-hidden",
        id: "startupModal",
        tabIndex: "-1",
        "aria-hidden": "true",
        ref: modalRef,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "modal-dialog modal-dialog-centered",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "modal-content border-0 bg-transparent",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "d-flex justify-content-center align-items-center",
                    children: showContent && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "position-relative fade-in",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "introForm bg-white shadow p-4 d-flex flex-column gap-2 w-100 align-items-center",
                            style: {
                                maxWidth: 500,
                                maxHeight: 371
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "text-center form-heading",
                                    children: "Unlock Pre Launch Pricing"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/formpopup.js",
                                    lineNumber: 112,
                                    columnNumber: 19
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                    onSubmit: handleSubmit,
                                    className: "gap-2",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "row g-3 mb-4 mt-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "text",
                                                    className: "form-control introinput",
                                                    placeholder: "Name",
                                                    value: name,
                                                    onChange: (e)=>setName(e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/formpopup.js",
                                                    lineNumber: 115,
                                                    columnNumber: 23
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "tel",
                                                    className: "form-control introinput",
                                                    placeholder: "Mobile Number",
                                                    value: phone,
                                                    onChange: (e)=>setPhone(e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/formpopup.js",
                                                    lineNumber: 123,
                                                    columnNumber: 23
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/formpopup.js",
                                            lineNumber: 114,
                                            columnNumber: 21
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "submit",
                                            className: "btn w-100 introFbtn",
                                            disabled: loading,
                                            style: {
                                                backgroundColor: "var(--active_nav_item)",
                                                color: "white"
                                            },
                                            children: loading ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$bootstrap$2f$esm$2f$Spinner$2e$js__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Spinner$3e$__["Spinner"], {
                                                        animation: "border",
                                                        size: "sm",
                                                        className: "me-2"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/formpopup.js",
                                                        lineNumber: 140,
                                                        columnNumber: 27
                                                    }, this),
                                                    "Submitting..."
                                                ]
                                            }, void 0, true) : "Book a visit"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/formpopup.js",
                                            lineNumber: 132,
                                            columnNumber: 21
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/formpopup.js",
                                    lineNumber: 113,
                                    columnNumber: 19
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/formpopup.js",
                            lineNumber: 108,
                            columnNumber: 17
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/Components/formpopup.js",
                        lineNumber: 107,
                        columnNumber: 15
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/Components/formpopup.js",
                    lineNumber: 105,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/formpopup.js",
                lineNumber: 104,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/formpopup.js",
            lineNumber: 103,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/formpopup.js",
        lineNumber: 96,
        columnNumber: 5
    }, this);
};
_s(StartupModal, "pL+gV3JxHbUHshkEIww/8CXah4k=");
_c = StartupModal;
const __TURBOPACK__default__export__ = StartupModal;
const openStartupModal = ()=>{
    if ("object" !== "undefined" && externalOpenModal) {
        externalOpenModal();
    }
};
var _c;
__turbopack_context__.k.register(_c, "StartupModal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/MasterPlan.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>MasterPlan)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/mp.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/mp.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/mp.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/mp.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/formpopup.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
function MasterPlan() {
    _s();
    const legendItems = [
        "Entry/exit with security cabin",
        "Primary street",
        "Pedestrian walkway",
        "Multipurpose lawn with stepped sitting",
        "Stage with feature wall",
        "Sunken seating with fire pit",
        "Swimming pool",
        "Shade structure and lounge seating",
        "Car parking",
        "Driveway",
        "Plaza",
        "Children's play area",
        "Mini soccer",
        "Outdoor gym",
        "Picnic Zone",
        "Shade structure with yoga/meditation",
        "Play lawn",
        "Half basketball court with seating gallery",
        "Tennis court",
        "Feature wall with sculpture",
        "Skating rink",
        "Informal seating",
        "Edible garden"
    ];
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: '(max-width: 991px)'
    });
    const COLUMN_COUNT = isMobile ? 2 : 3;
    const columns = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "MasterPlan.useMemo[columns]": ()=>{
            const rows = Math.ceil(legendItems.length / COLUMN_COUNT);
            const cols = Array.from({
                length: COLUMN_COUNT
            }, {
                "MasterPlan.useMemo[columns].cols": ()=>[]
            }["MasterPlan.useMemo[columns].cols"]);
            for(let i = 0; i < legendItems.length; i++){
                const colIndex = Math.floor(i / rows);
                cols[colIndex].push({
                    index: i + 1,
                    item: legendItems[i]
                });
            }
            return cols;
        }
    }["MasterPlan.useMemo[columns]"], [
        legendItems,
        isMobile
    ]);
    const handleDownload = ()=>{
        const link = document.createElement('a');
        link.href = 'UR_MiniBrochure.pdf';
        link.download = 'UR_MiniBrochure.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: " pt-3 pt-lg-5 pb-3",
        style: {
            backgroundColor: "var(--mpbgclr)"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container px-3",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "d-flex justify-content-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            className: "mb-3 fw-bold Heading",
                            children: "Master Plan"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/MasterPlan.js",
                            lineNumber: 63,
                            columnNumber: 11
                        }, this),
                        !isMobile && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "mpbroucherbtn mb-5",
                            onClick: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__["openStartupModal"],
                            children: "Download Brochure"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/MasterPlan.js",
                            lineNumber: 65,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/MasterPlan.js",
                    lineNumber: 62,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/MasterPlan.js",
                lineNumber: 61,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: isMobile ? "container" : "d-flex align-items-center justify-content-center",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                        src: isMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$mp$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$mp$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                        alt: "Master plan image",
                        className: "img-fluid align-self-center w-100",
                        priority: true
                    }, void 0, false, {
                        fileName: "[project]/src/Components/MasterPlan.js",
                        lineNumber: 74,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/Components/MasterPlan.js",
                    lineNumber: 73,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/MasterPlan.js",
                lineNumber: 72,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container px-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "d-flex justify-content-center",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "bg-light p-4 ",
                            style: {
                                borderRadius: 10
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "mb-4 fw-bold Heading",
                                    children: "Legend"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MasterPlan.js",
                                    lineNumber: 85,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "row",
                                    children: columns.map((col, colIndex)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "col-6 col-lg-4",
                                            children: col.map(({ index, item })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "mb-2 d-flex align-items-start",
                                                    style: {
                                                        fontSize: isMobile ? "10px" : "16px"
                                                    },
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "me-2",
                                                            children: [
                                                                index,
                                                                "."
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/Components/MasterPlan.js",
                                                            lineNumber: 96,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            children: item
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/MasterPlan.js",
                                                            lineNumber: 97,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, index, true, {
                                                    fileName: "[project]/src/Components/MasterPlan.js",
                                                    lineNumber: 91,
                                                    columnNumber: 21
                                                }, this))
                                        }, colIndex, false, {
                                            fileName: "[project]/src/Components/MasterPlan.js",
                                            lineNumber: 89,
                                            columnNumber: 17
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MasterPlan.js",
                                    lineNumber: 87,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/MasterPlan.js",
                            lineNumber: 84,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/Components/MasterPlan.js",
                        lineNumber: 83,
                        columnNumber: 9
                    }, this),
                    isMobile && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "mpbroucherbtn",
                        onClick: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__["openStartupModal"],
                        children: "Download Brochure"
                    }, void 0, false, {
                        fileName: "[project]/src/Components/MasterPlan.js",
                        lineNumber: 106,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/MasterPlan.js",
                lineNumber: 82,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/MasterPlan.js",
        lineNumber: 60,
        columnNumber: 5
    }, this);
}
_s(MasterPlan, "y73aen9hyqtSuGIp6uL8LQTwJJs=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = MasterPlan;
var _c;
__turbopack_context__.k.register(_c, "MasterPlan");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/urdesktop/ladesktop.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/ladesktop.1d505c89.webp");}}),
"[project]/src/assets/urdesktop/ladesktop.webp.mjs { IMAGE => \"[project]/src/assets/urdesktop/ladesktop.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/urdesktop/ladesktop.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 537,
    height: 689,
    blurDataURL: "data:image/webp;base64,UklGRiABAABXRUJQVlA4TBQBAAAvBcABEM1VICICHghADgIAAAAbaSug1AgAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAhLGXf1r/XwcAAOCBAJxAAAAAnH91GmoBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApdKqtn94IIBGEAAAAOffZu4fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADguloeiAQAAAAAwPk3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADhP4kt0TUcqlAD4+pXVRnJkGjzY3z6HJgoAfhddS9UP43AbHNplP+MGLDUIySLBzE/G2guNXt4FZoJA1MFnFFztCIlxjXAevVInyPDUyiPhz0TWvT0=",
    blurWidth: 6,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/urmobile/lamobile.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/lamobile.6fc96519.webp");}}),
"[project]/src/assets/urmobile/lamobile.webp.mjs { IMAGE => \"[project]/src/assets/urmobile/lamobile.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/urmobile/lamobile.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 305,
    height: 229,
    blurDataURL: "data:image/webp;base64,UklGRiIBAABXRUJQVlA4TBYBAAAvB0ABEM1VICICHgiACQMAAID7KqeQGgEAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAA3EW1t+7iGQAAgAcCkMIAAABw/n3fVvkxAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYEV9H2278UAADRgAAADOvzU/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAadU9EAkAAAAAgPPPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFiee7e++WALIBIAggecw3goKxaiHfT7jV6suRERM1QK4/sp62u4B2MtBuYRvWEInStdH3dKSMJztJcug3tG1WrNnrv2ccwneh2umYqVEr2C2Cm9htpmGg==",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/LocationAdvantages.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>LocationAdvantages)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/urdesktop/ladesktop.webp.mjs { IMAGE => "[project]/src/assets/urdesktop/ladesktop.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/urmobile/lamobile.webp.mjs { IMAGE => "[project]/src/assets/urmobile/lamobile.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$go$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/go/index.mjs [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/formpopup.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
function LocationAdvantages() {
    _s();
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 991px)"
    });
    const issmallMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 767px)"
    });
    const data = [
        {
            time: "10-15 mins to",
            place: "TCS, Tata Aerospace, Adibatla SEZ"
        },
        {
            time: "15-20 mins to",
            place: "Delhi Public School, Aga Khan Academy"
        },
        {
            time: "10-15 mins to",
            place: "Wonderla & upcoming World Trade Center"
        },
        {
            time: "25 mins to",
            place: "RGI Airport & ORR Exit 13"
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "py-4",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "container ",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "px-3",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "row align-items-center flex-column-reverse flex-md-row ",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "col-12 col-md-5 d-flex justify-content-center mt-4 px-2",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                src: issmallMobile ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$urmobile$2f$lamobile$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$urdesktop$2f$ladesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                alt: "Location Advantages",
                                className: "img-fluid w-100"
                            }, void 0, false, {
                                fileName: "[project]/src/Components/LocationAdvantages.js",
                                lineNumber: 24,
                                columnNumber: 11
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/Components/LocationAdvantages.js",
                            lineNumber: 23,
                            columnNumber: 9
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "col-12 col-md-7 px-2 ps-lg-5 ps-2",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "LaHbg",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: " fw-semibold mb-0 Title",
                                        children: "Location Advantages"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/LocationAdvantages.js",
                                        lineNumber: 30,
                                        columnNumber: 13
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                    lineNumber: 29,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                    className: " fw-bold mb-4 Heading",
                                    children: [
                                        "Close to What Matters. ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {
                                            className: "d-none d-md-block"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/LocationAdvantages.js",
                                            lineNumber: 33,
                                            columnNumber: 36
                                        }, this),
                                        "Away From What Doesn’t."
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                    lineNumber: 32,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                    className: "list-unstyled ",
                                    children: data.map((item, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            className: "d-flex align-items-center mb-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$go$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["GoCheckCircleFill"], {
                                                    className: "text-success me-2 flex-shrink-0",
                                                    size: isMobile ? 16 : 28
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                                    lineNumber: 40,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "la_li",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "fw-semibold",
                                                            style: {
                                                                color: "#73788C"
                                                            },
                                                            children: item.time
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/LocationAdvantages.js",
                                                            lineNumber: 42,
                                                            columnNumber: 19
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "text-dark",
                                                            children: [
                                                                " ",
                                                                item.place
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/Components/LocationAdvantages.js",
                                                            lineNumber: 43,
                                                            columnNumber: 19
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                                    lineNumber: 41,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, index, true, {
                                            fileName: "[project]/src/Components/LocationAdvantages.js",
                                            lineNumber: 39,
                                            columnNumber: 15
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                    lineNumber: 37,
                                    columnNumber: 11
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "btn mt-2 mt-lg-4 px-4 py-2 fw-semibold la_btn",
                                    onClick: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__["openStartupModal"],
                                    children: "Why Adibatla?"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/LocationAdvantages.js",
                                    lineNumber: 49,
                                    columnNumber: 11
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/LocationAdvantages.js",
                            lineNumber: 28,
                            columnNumber: 9
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/LocationAdvantages.js",
                    lineNumber: 21,
                    columnNumber: 7
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/LocationAdvantages.js",
                lineNumber: 20,
                columnNumber: 7
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/LocationAdvantages.js",
            lineNumber: 19,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/LocationAdvantages.js",
        lineNumber: 18,
        columnNumber: 5
    }, this);
}
_s(LocationAdvantages, "1yuNt5qtOETyaO/hjsW6ptXTBIU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = LocationAdvantages;
var _c;
__turbopack_context__.k.register(_c, "LocationAdvantages");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/ct/quotes.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/quotes.89607b22.webp");}}),
"[project]/src/assets/ct/quotes.webp.mjs { IMAGE => \"[project]/src/assets/ct/quotes.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/ct/quotes.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 42,
    height: 34,
    blurDataURL: "data:image/webp;base64,UklGRqQAAABXRUJQVlA4TJgAAAAvB0ABEM1VICICHghBDAIAAID7jBAQAAAAAAMAAAAAAAMAAABAABAAAAADAAAAACEACAAlMFAAACDCAwEwYQAAADj/hX9+IaAHBE4IAIAEDgAHDoAA4AgAQEAAAhwA4AABQACAAAAAOYOTr5CQ6GNlj8t50/b31c0cQzBGPfEyDu3p2bOtZfdNR8TV12ya5LLMiOFFgT8APg==",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/CustomerTestimonials.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>CustomerTestimonials)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/ct/quotes.webp.mjs { IMAGE => "[project]/src/assets/ct/quotes.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/swiper/swiper-react.mjs [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/node_modules/swiper/modules/index.mjs [client] (ecmascript) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$pagination$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Pagination$3e$__ = __turbopack_context__.i("[project]/node_modules/swiper/modules/pagination.mjs [client] (ecmascript) <export default as Pagination>");
;
var _s = __turbopack_context__.k.signature();
;
;
;
;
;
;
;
function CustomerTestimonials() {
    _s();
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 991px)"
    });
    const data = [
        {
            id: 1,
            customer_name: "Priya & Arjun",
            customer_occupation: "NRI Investors",
            customer_voice: "Felt Right Instantly",
            customer_voice2: "We moved from overseas and found not just a home, but a community. Our kids have friends. We have peace.",
            color: "#7CBB00"
        },
        {
            id: 2,
            customer_name: "Kiran Reddy",
            customer_occupation: "Tech Entrepreneur",
            customer_voice: "Perfect Blend of Life",
            customer_voice2: "Urban Ranch was love at first sight. Where else do you find the luxury of a serene green space close to Abibatla TCS?",
            color: "#F79F24"
        },
        {
            id: 3,
            customer_name: "Meera & Sanjay",
            customer_occupation: "Business Owners",
            customer_voice: "Luxury with a Heart",
            customer_voice2: "A combination of a sleek design and rooted lifestyle was what we were looking for. Urban Ranch gave us that exactly!",
            color: "#00A1F1"
        }
    ];
    const getInitials = (fullName)=>{
        if (!fullName) return "";
        const hasAmpersand = fullName.includes("&");
        const words = fullName.split(" ").filter(Boolean);
        if (hasAmpersand) {
            const initials = words.filter((word)=>word !== "&").map((word)=>word[0].toUpperCase());
            return initials.slice(0, 2).join("");
        } else {
            return words[0][0].toUpperCase();
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "py-4 py-md-5",
        style: {
            backgroundColor: "#f2f6f8"
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "container",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "px-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "CtTBg title-container",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "m-0 Title",
                            children: "Customer Testimonials"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/CustomerTestimonials.js",
                            lineNumber: 62,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/Components/CustomerTestimonials.js",
                        lineNumber: 61,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "fw-bold mb-3 Heading",
                        children: [
                            "Built with Heart.",
                            isMobile && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/src/Components/CustomerTestimonials.js",
                                lineNumber: 67,
                                columnNumber: 26
                            }, this),
                            " Backed by Trust."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/CustomerTestimonials.js",
                        lineNumber: 65,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["Swiper"], {
                        slidesPerView: isMobile ? 2 : 3,
                        spaceBetween: 20,
                        pagination: false,
                        modules: [
                            __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$pagination$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Pagination$3e$__["Pagination"]
                        ],
                        loop: true,
                        children: data.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["SwiperSlide"], {
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "border rounded-2 h-100 p-3 d-flex flex-column justify-content-between shadow-sm",
                                    style: {
                                        borderColor: "#DEDCDA",
                                        backgroundColor: "#FEFEFF",
                                        height: "100%"
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$ct$2f$quotes$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                                                    className: "img-fluid mb-2",
                                                    alt: "quotes"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                    lineNumber: 88,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                                    className: "h5 fw-semibold mb-2 ctText",
                                                    style: {
                                                        fontSize: isMobile ? 10 : 24,
                                                        color: "#1f2744"
                                                    },
                                                    children: item.customer_voice
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                    lineNumber: 89,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: " ctText2",
                                                    style: {
                                                        fontSize: isMobile ? 8 : 18,
                                                        height: isMobile ? 40 : 100,
                                                        color: "#1f2744"
                                                    },
                                                    children: item.customer_voice2
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                    lineNumber: 95,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/CustomerTestimonials.js",
                                            lineNumber: 87,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "d-flex align-items-center mt-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "rounded-circle d-flex align-items-center justify-content-center me-2 me-lg-3 cticon",
                                                    style: {
                                                        backgroundColor: item.color,
                                                        width: isMobile ? 20 : 51,
                                                        height: isMobile ? 20 : 51,
                                                        fontSize: isMobile ? 7 : 18,
                                                        fontWeight: "600",
                                                        color: "white"
                                                    },
                                                    children: getInitials(item.customer_name)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                    lineNumber: 104,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "mb-0 fw-semibold ctText2",
                                                            style: {
                                                                fontSize: isMobile ? 7 : 18,
                                                                color: "#0b2e29"
                                                            },
                                                            children: item.customer_name
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                            lineNumber: 118,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                            className: "mb-0 text-muted ctText2",
                                                            style: {
                                                                fontSize: isMobile ? 7 : 18,
                                                                color: "#767676"
                                                            },
                                                            children: item.customer_occupation
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                            lineNumber: 124,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                                    lineNumber: 117,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/CustomerTestimonials.js",
                                            lineNumber: 103,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/CustomerTestimonials.js",
                                    lineNumber: 79,
                                    columnNumber: 17
                                }, this)
                            }, item.id, false, {
                                fileName: "[project]/src/Components/CustomerTestimonials.js",
                                lineNumber: 78,
                                columnNumber: 15
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/src/Components/CustomerTestimonials.js",
                        lineNumber: 70,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/CustomerTestimonials.js",
                lineNumber: 60,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/CustomerTestimonials.js",
            lineNumber: 59,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/CustomerTestimonials.js",
        lineNumber: 58,
        columnNumber: 5
    }, this);
}
_s(CustomerTestimonials, "7khsyUHgctuHIPa2/KlDS6LcnT0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = CustomerTestimonials;
var _c;
__turbopack_context__.k.register(_c, "CustomerTestimonials");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/MobIraHeroSection.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$fa$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/fa/index.mjs [client] (ecmascript)");
;
;
;
;
const MobIraHeroSection = ()=>{
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "Home_main__2uIek",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "py-3 my-5 px-3 px-lg-5 Navbar",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "d-lg-none position-relative",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-center logo-container",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    alt: "logo",
                                    width: 104,
                                    height: 54,
                                    className: "img-fluid mx-auto mt-5 mobile-logo",
                                    src: "https://urbanranch.irarealty.in/_next/static/media/urhmobile.b0919f50.webp"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 12,
                                    columnNumber: 25
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                lineNumber: 11,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "position-absolute hammenu",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "btn text-white fs-3",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        stroke: "currentColor",
                                        fill: "none",
                                        strokeWidth: "0",
                                        viewBox: "0 0 15 15",
                                        height: "1em",
                                        width: "1em",
                                        xmlns: "http://www.w3.org/2000/svg",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                            fillRule: "evenodd",
                                            clipRule: "evenodd",
                                            d: "M1.5 3C1.22386 3 1 3.22386 1 3.5C1 3.77614 1.22386 4 1.5 4H13.5C13.7761 4 14 3.77614 14 3.5C14 3.22386 13.7761 3 13.5 3H1.5ZM1 7.5C1 7.22386 1.22386 7 1.5 7H13.5C13.7761 7 14 7.22386 14 7.5C14 7.77614 13.7761 8 13.5 8H1.5C1.22386 8 1 7.77614 1 7.5ZM1 11.5C1 11.2239 1.22386 11 1.5 11H13.5C13.7761 11 14 11.2239 14 11.5C14 11.7761 13.7761 12 13.5 12H1.5C1.22386 12 1 11.7761 1 11.5Z",
                                            fill: "currentColor"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 31,
                                            columnNumber: 33
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                        lineNumber: 22,
                                        columnNumber: 29
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 21,
                                    columnNumber: 25
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                lineNumber: 20,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                        lineNumber: 10,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "d-none d-lg-flex justify-content-start align-items-center Navbar1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                alt: "logo",
                                width: 104,
                                height: 54,
                                className: "img-fluid",
                                src: "/images/urlogodesktop.webp"
                            }, void 0, false, {
                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                lineNumber: 44,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                                className: "d-flex gap-5",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#home",
                                        className: "nav-link fw-medium position-relative text-warning translate-up",
                                        children: [
                                            "Home",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                style: {
                                                    position: "absolute",
                                                    bottom: "-25px",
                                                    left: "50%",
                                                    transform: "translateX(-50%)",
                                                    fontSize: "1.2rem",
                                                    marginTop: "0.2rem"
                                                },
                                                children: "•"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                lineNumber: 54,
                                                columnNumber: 29
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                        lineNumber: 52,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#floor-plans",
                                        className: "nav-link fw-medium position-relative text-light",
                                        children: "Floor Plans"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                        lineNumber: 67,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#amenities",
                                        className: "nav-link fw-medium position-relative text-light",
                                        children: "Amenities"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                        lineNumber: 70,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#contact-us",
                                        className: "nav-link fw-medium position-relative text-light",
                                        children: "Contact Us"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                        lineNumber: 73,
                                        columnNumber: 25
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                lineNumber: 51,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                        lineNumber: 43,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/MobIraHeroSection.js",
                lineNumber: 8,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "container my-3 my-lg-5 ps-lg-5 align-items-center",
                id: "home",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "row align-items-center g-5 ps-lg-5 w-100 m-0 sub-container",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "col-lg-6 text-white text-center HeroMainHead text-lg-start w-100 left-sideSubContainer",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                    className: "font-seasons intro_h",
                                    children: [
                                        "4BHK",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 89,
                                            columnNumber: 29
                                        }, this),
                                        "GATED VILLA",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 91,
                                            columnNumber: 29
                                        }, this),
                                        "COMMUNITY IN",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 93,
                                            columnNumber: 29
                                        }, this),
                                        "ADIBATLA"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 87,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "intro_desc",
                                    style: {
                                        fontFamily: '"Nunito Sans", sans-serif'
                                    },
                                    children: [
                                        "Experience 19.5 Acres Of ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 97,
                                            columnNumber: 54
                                        }, this),
                                        " Gated Community Living At ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 97,
                                            columnNumber: 87
                                        }, this),
                                        " Urban Ranch"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 96,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "btn fw-bold px-4 py-2 intro_btn",
                                    style: {
                                        backgroundColor: "white",
                                        borderWidth: "1px"
                                    },
                                    children: "Download Brochure"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 99,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mt-3 mt-lg-5",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                            alt: "logo",
                                            width: 54,
                                            height: 26,
                                            className: "img-fluid me-4",
                                            src: "https://urbanranch.irarealty.in/_next/static/media/logohmobile.45a5015e.webp"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 113,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                            alt: "logo",
                                            width: 151,
                                            height: 60,
                                            className: "img-fluid",
                                            src: "https://urbanranch.irarealty.in/_next/static/media/ihlogomobile.111736a5.webp"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 120,
                                            columnNumber: 29
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 112,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                            lineNumber: 86,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "introForm bg-white shadow p-4 p-lg-5 d-flex flex-column justify-content-between w-100 h-100 mt-0",
                            style: {
                                maxWidth: "474px",
                                maxHeight: "438px",
                                height: "10px",
                                width: "100%",
                                backgroundColor: "#cd9c40"
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "text-center text-dark form-heading",
                                    children: "Unlock Early Access"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 140,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "row g-3 mb-3 mt-3 mt-lg-4",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "col-6",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: "form-controlHero  introinput",
                                                        placeholder: "Name",
                                                        required: true,
                                                        type: "text"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                        lineNumber: 144,
                                                        columnNumber: 37
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                    lineNumber: 143,
                                                    columnNumber: 33
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "col-6",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: "form-controlHero introinput",
                                                        placeholder: "Mobile Number",
                                                        required: true,
                                                        type: "tel"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                        lineNumber: 152,
                                                        columnNumber: 37
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                    lineNumber: 151,
                                                    columnNumber: 33
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 142,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mb-3 position-relative",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "react-datepicker-wrapper",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "react-datepicker__input-container",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                            placeholder: "Select date",
                                                            className: "form-controlHero introinput",
                                                            required: true,
                                                            type: "text"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                            lineNumber: 164,
                                                            columnNumber: 41
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                        lineNumber: 163,
                                                        columnNumber: 37
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                    lineNumber: 162,
                                                    columnNumber: 33
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$fa$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["FaCalendarAlt"], {
                                                    className: "calendar-icon"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                    lineNumber: 172,
                                                    columnNumber: 33
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 161,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mb-4",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "form-controlHero introinput",
                                                placeholder: "Email ID",
                                                required: true,
                                                type: "email"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/MobIraHeroSection.js",
                                                lineNumber: 176,
                                                columnNumber: 33
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 175,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "submit",
                                            className: "btn w-100 introFbtn",
                                            style: {
                                                backgroundColor: "#cd9c40",
                                                color: "white"
                                            },
                                            children: "Book a visit"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                                            lineNumber: 184,
                                            columnNumber: 29
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                                    lineNumber: 141,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/MobIraHeroSection.js",
                            lineNumber: 131,
                            columnNumber: 21
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/MobIraHeroSection.js",
                    lineNumber: 82,
                    columnNumber: 17
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/MobIraHeroSection.js",
                lineNumber: 80,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/MobIraHeroSection.js",
        lineNumber: 7,
        columnNumber: 9
    }, this);
};
_c = MobIraHeroSection;
const __TURBOPACK__default__export__ = MobIraHeroSection;
var _c;
__turbopack_context__.k.register(_c, "MobIraHeroSection");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/ContactIraMob.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
;
;
;
const ContactIraMob = ()=>{
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "ContactWrapper text-white py-4 py-lg-5",
        id: "contact-us",
        style: {
            backgroundColor: '#08232a'
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "ContactContainer container",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "ContactRow row px-3 align-items-start justify-content-center",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "ContactCol col-lg-7",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                            className: "ContactTitle fw-bold mb-3 contactus_title",
                            children: "Ready to Make a Move?"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/ContactIraMob.js",
                            lineNumber: 14,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "ContactSubtitle mb-4 contactus_sh",
                            children: "Choose the villa lifestyle that blends luxury with legacy."
                        }, void 0, false, {
                            fileName: "[project]/src/Components/ContactIraMob.js",
                            lineNumber: 15,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "ContactInputGroup row g-3 mb-3",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "ContactInputCol col-6 pe-1",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "form-control contactus_input",
                                                placeholder: "Name",
                                                required: true,
                                                type: "text",
                                                name: "name",
                                                value: ""
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/ContactIraMob.js",
                                                lineNumber: 21,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 20,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "ContactInputCol col-6 ps-1",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "form-control contactus_input",
                                                placeholder: "Email Address",
                                                required: true,
                                                type: "email",
                                                name: "email",
                                                value: ""
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/ContactIraMob.js",
                                                lineNumber: 31,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 30,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/ContactIraMob.js",
                                    lineNumber: 19,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "ContactInputGroup row g-3 mb-3",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "ContactInputCol col-md-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "form-control contactus_input",
                                                placeholder: "Phone Number",
                                                required: true,
                                                type: "tel",
                                                name: "phone",
                                                value: ""
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/ContactIraMob.js",
                                                lineNumber: 44,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 43,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "ContactInputCol col-md-6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "react-datepicker-wrapper",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "react-datepicker__input-container",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        placeholder: "Select Date",
                                                        className: "form-control contactus_input",
                                                        required: true,
                                                        type: "text",
                                                        value: ""
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/ContactIraMob.js",
                                                        lineNumber: 56,
                                                        columnNumber: 23
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/ContactIraMob.js",
                                                    lineNumber: 55,
                                                    columnNumber: 21
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/ContactIraMob.js",
                                                lineNumber: 54,
                                                columnNumber: 19
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 53,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/ContactIraMob.js",
                                    lineNumber: 42,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "ContactCheckbox form-check text-start mb-4",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            className: "form-check-input checkboX",
                                            id: "authorization",
                                            type: "checkbox",
                                            style: {
                                                backgroundColor: '#cd9c40'
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 69,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "form-check-label checkLabel",
                                            htmlFor: "authorization",
                                            children: "I authorize representatives of Urban Ranch to Call, SMS, Email or WhatsApp me about its products and offers. This consent overrides any registration for DNC/NDNC."
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 75,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/ContactIraMob.js",
                                    lineNumber: 68,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "ContactButtons d-flex flex-nowrap gap-3 justify-content-start",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "submit",
                                            className: "custom-btn contactus_s_btn",
                                            children: "Book a visit"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 82,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: "custom-btn contactus_fp_btn",
                                            children: "Download Floor Plans"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/ContactIraMob.js",
                                            lineNumber: 85,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/ContactIraMob.js",
                                    lineNumber: 81,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/ContactIraMob.js",
                            lineNumber: 18,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/ContactIraMob.js",
                    lineNumber: 13,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/ContactIraMob.js",
                lineNumber: 12,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/ContactIraMob.js",
            lineNumber: 11,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/ContactIraMob.js",
        lineNumber: 6,
        columnNumber: 5
    }, this);
};
_c = ContactIraMob;
const __TURBOPACK__default__export__ = ContactIraMob;
var _c;
__turbopack_context__.k.register(_c, "ContactIraMob");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/AboutMob.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
;
;
;
const AboutMob = ()=>{
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "AboutWrapper py-4 py-lg-5 d-flex justify-content-center align-items-center",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "AboutContainer container",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "AboutRow row px-3 align-items-start flex-column-reverse flex-lg-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "AboutImageCol col-lg-5 d-flex flex-column gap-2 gap-md-3 justify-content-end align-items-center px-1",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "AboutImageGroup d-flex gap-2 gap-md-3 align-items-md-center",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                            alt: "About Image 1",
                                            loading: "lazy",
                                            width: "301",
                                            height: "343",
                                            decoding: "async",
                                            "data-nimg": "1",
                                            className: "AboutImg1 img-fluid rounded abtimg",
                                            src: "https://urbanranch.irarealty.in/_next/static/media/aboutimg1.9c6811d2.webp",
                                            style: {
                                                color: 'transparent',
                                                width: '55%'
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/AboutMob.js",
                                            lineNumber: 15,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                            alt: "About Image 2",
                                            loading: "lazy",
                                            width: "225",
                                            height: "343",
                                            decoding: "async",
                                            "data-nimg": "1",
                                            className: "AboutImg2 img-fluid rounded",
                                            src: "https://urbanranch.irarealty.in/_next/static/media/aboutimg2.5ddb16f7.webp",
                                            style: {
                                                color: 'transparent',
                                                width: '41%'
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/AboutMob.js",
                                            lineNumber: 26,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 14,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "AboutBottomImageWrapper",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                        alt: "About Image 3",
                                        loading: "lazy",
                                        width: "537",
                                        height: "273",
                                        decoding: "async",
                                        "data-nimg": "1",
                                        className: "AboutImg3 img-fluid rounded",
                                        src: "https://urbanranch.irarealty.in/_next/static/media/aboutimg3.38199b5f.webp",
                                        style: {
                                            color: 'transparent',
                                            width: '100%'
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/AboutMob.js",
                                        lineNumber: 39,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 38,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/AboutMob.js",
                            lineNumber: 13,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "AboutContent col-lg-7 d-flex flex-column gap-1 gap-xl-2 mt-xl-5 mb-0 px-2",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "AboutTitleWrapper title-container AbTbg",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "AboutTitle fw-semibold mb-0 Title",
                                        children: "About IRA Realty"
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/AboutMob.js",
                                        lineNumber: 56,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 55,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                    className: "AboutHeading fw-bold Heading",
                                    children: "Building Homes. Nurturing Communities."
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 58,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "AboutDesc text-secondary aboutdata",
                                    children: "At IRA Realty, we're redefining real estate with transparency, trust, and transformative design."
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 59,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "AboutProjectsTitle h4 mt-lg-4 mb-4 mb-lg-0 aboutdataheading",
                                    children: "Our Landmark Projects:"
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 62,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                    className: "AboutProjects list-unstyled mt-lg-3 pb-4 d-flex flex-column aboutdata",
                                    style: {
                                        gap: '10px'
                                    },
                                    children: [
                                        {
                                            name: 'IRA The Square Villas',
                                            location: 'Kongarakalan'
                                        },
                                        {
                                            name: 'Moonglade Apartments',
                                            location: 'Narsingi'
                                        },
                                        {
                                            name: 'IRA Elevate Villas',
                                            location: 'Shamshabad'
                                        }
                                    ].map((project, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            className: "AboutProjectItem d-flex align-items-center mb-0 mb-xxl-3 text-secondary",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "AboutIconWrapper",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "AboutIcon d-flex justify-content-center align-items-center bg-success text-white rounded-circle me-3",
                                                        style: {
                                                            width: '20px',
                                                            height: '20px'
                                                        },
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                                            stroke: "currentColor",
                                                            fill: "currentColor",
                                                            strokeWidth: "0",
                                                            viewBox: "0 0 24 24",
                                                            height: "14",
                                                            width: "14",
                                                            xmlns: "http://www.w3.org/2000/svg",
                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                                                id: "Location_On",
                                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                                                    children: [
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                                            d: "M12,21.933a1.715,1.715,0,0,1-1.384-.691L5.555,14.5a7.894,7.894,0,1,1,12.885-.009L13.385,21.24A1.717,1.717,0,0,1,12,21.933ZM11.992,3.066A6.81,6.81,0,0,0,7.414,4.815a6.891,6.891,0,0,0-1.05,9.1l5.051,6.727a.725.725,0,0,0,.584.292h0a.732.732,0,0,0,.586-.292l5.044-6.734A6.874,6.874,0,0,0,12.81,3.113,7.277,7.277,0,0,0,11.992,3.066Z"
                                                                        }, void 0, false, {
                                                                            fileName: "[project]/src/Components/AboutMob.js",
                                                                            lineNumber: 87,
                                                                            columnNumber: 31
                                                                        }, this),
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                                            d: "M12,12.5A2.5,2.5,0,1,1,14.5,10,2.5,2.5,0,0,1,12,12.5Zm0-4A1.5,1.5,0,1,0,13.5,10,1.5,1.5,0,0,0,12,8.5Z"
                                                                        }, void 0, false, {
                                                                            fileName: "[project]/src/Components/AboutMob.js",
                                                                            lineNumber: 88,
                                                                            columnNumber: 31
                                                                        }, this)
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/src/Components/AboutMob.js",
                                                                    lineNumber: 86,
                                                                    columnNumber: 29
                                                                }, this)
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/Components/AboutMob.js",
                                                                lineNumber: 85,
                                                                columnNumber: 27
                                                            }, this)
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/AboutMob.js",
                                                            lineNumber: 76,
                                                            columnNumber: 25
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/Components/AboutMob.js",
                                                        lineNumber: 75,
                                                        columnNumber: 23
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/AboutMob.js",
                                                    lineNumber: 74,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "AboutProjectText fw-bold",
                                                    children: [
                                                        project.name,
                                                        " — ",
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "fw-normal text-muted",
                                                            children: project.location
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/AboutMob.js",
                                                            lineNumber: 97,
                                                            columnNumber: 40
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/AboutMob.js",
                                                    lineNumber: 94,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, index, true, {
                                            fileName: "[project]/src/Components/AboutMob.js",
                                            lineNumber: 73,
                                            columnNumber: 19
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/AboutMob.js",
                                    lineNumber: 67,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/AboutMob.js",
                            lineNumber: 54,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/AboutMob.js",
                    lineNumber: 10,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/AboutMob.js",
                lineNumber: 9,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/Components/AboutMob.js",
            lineNumber: 8,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/Components/AboutMob.js",
        lineNumber: 7,
        columnNumber: 5
    }, this);
};
_c = AboutMob;
const __TURBOPACK__default__export__ = AboutMob;
var _c;
__turbopack_context__.k.register(_c, "AboutMob");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/gfdesktop.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/gfdesktop.cd415380.webp");}}),
"[project]/src/assets/UrImages/desktop/gfdesktop.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/gfdesktop.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/gfdesktop.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 215,
    height: 273,
    blurDataURL: "data:image/webp;base64,UklGRi0BAABXRUJQVlA4TCEBAAAvBcABEM1VICICHgiADQIAAAB/WQZAHjsgAAAAAAAAAAAAAAAAAAAAAAAAAIAg4JCB6wDhP7wy/R0AAMADAThCAAAAOP9tv5KRAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAhBf8w3/Wdh4IgAkDAADA+W/rlnKAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAOzlVbW3zQDYBAAAAAM5/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMDLLf4LdAMR0OxfGGXSKDTLqhVhvewSvBgR9DFDYgBiPqF6M2lxBemBCInaDJ/b4cOMMBb32hAO5y7ALjKBk0GZlX6W5f70dPevIncPDhhHfSfrVmpvqbbskFa9w/0JAA==",
    blurWidth: 6,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/ffdesktop.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/ffdesktop.a00bc199.webp");}}),
"[project]/src/assets/UrImages/desktop/ffdesktop.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/ffdesktop.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/ffdesktop.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 215,
    height: 273,
    blurDataURL: "data:image/webp;base64,UklGRiIBAABXRUJQVlA4TBYBAAAvBcABEM1VICICHgiADQIAAID2r++DeCIAOAcAAAAAAAAAAAAAAAAAAAAAAAAAABDCHeCHlJwVqQsAAMADATiBAAAAOP9rdV8QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeABmtO08EGAUCAAAgPPf1uc5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACvZP3NA9kEAAAAADj/CQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9Y+/fyFDQ1mQgI0QQ6yeFr0RZtl0D1KDJoF9B1lRd/ztoTgxCgKthxqMeq2WfQCyE17vbdinXsQNAcvZw5ML/gg0mg7NZtSd+nZsTG2IH/uUjhVdpVg==",
    blurWidth: 6,
    blurHeight: 8
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/Component8dv.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>FloorPlans)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/gfdesktop.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/gfdesktop.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/ffdesktop.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/ffdesktop.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/Vector.webp.mjs { IMAGE => "[project]/src/assets/Vector.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$io5$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-icons/io5/index.mjs [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
function FloorPlans() {
    _s();
    const data = [
        {
            id: 1,
            type: "Type‑1",
            name: "East Facing Villa",
            floor: [
                {
                    floor_name: "Ground Floor",
                    built_up_area: "1523.32 SQ.FT",
                    image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
                },
                {
                    floor_name: "First Floor",
                    built_up_area: "1551.31 SQ.FT",
                    image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
                }
            ]
        },
        {
            id: 2,
            type: "Type‑1",
            name: "East Facing Villa",
            floor: [
                {
                    floor_name: "First Floor",
                    built_up_area: "1551.31 SQ.FT",
                    image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$ffdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
                },
                {
                    floor_name: "Ground Floor",
                    built_up_area: "1523.32 SQ.FT",
                    image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$gfdesktop$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
                }
            ]
        }
    ];
    const [activeIndex, setActiveIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const [modalImage, setModalImage] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const modalRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const modalInstance = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const handleDownload = ()=>{
        const link = document.createElement("a");
        link.href = "/FloorPlans.pdf";
        link.download = "Floor Plans.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    const handlePrev = ()=>setActiveIndex((prev)=>(prev - 1 + data.length) % data.length);
    const handleNext = ()=>setActiveIndex((prev)=>(prev + 1) % data.length);
    const handleImageClick = (image)=>{
        setModalImage(image);
    };
    const handleClose = ()=>{
        modalInstance.current?.hide();
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "FloorPlans.useEffect": ()=>{
            if (!modalImage) return;
            __turbopack_context__.r("[project]/node_modules/bootstrap/js/dist/modal.js [client] (ecmascript, async loader)")(__turbopack_context__.i).then({
                "FloorPlans.useEffect": ({ default: Modal })=>{
                    if (modalRef.current) {
                        modalInstance.current = new Modal(modalRef.current, {
                            backdrop: "static",
                            keyboard: false
                        });
                        modalInstance.current.show();
                        // Lock scroll
                        document.body.style.overflow = "hidden";
                        modalRef.current.addEventListener("hidden.bs.modal", {
                            "FloorPlans.useEffect": ()=>{
                                setModalImage(null);
                                document.body.style.overflow = "";
                            }
                        }["FloorPlans.useEffect"], {
                            once: true
                        });
                    }
                }
            }["FloorPlans.useEffect"]);
        }
    }["FloorPlans.useEffect"], [
        modalImage
    ]);
    const villa = data[activeIndex];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        id: "floor-plans",
        className: "py-5 mb-5 text-white text-center",
        style: {
            background: "linear-gradient(to bottom, #CD9C40 70%, #158A44 30%)",
            position: "relative"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                alt: "Decoration",
                width: 162,
                height: 145,
                className: "position-absolute start-0",
                style: {
                    top: 0,
                    zIndex: 0
                }
            }, void 0, false, {
                fileName: "[project]/src/Components/Component8dv.js",
                lineNumber: 95,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$Vector$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$Vector$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
                alt: "Decoration",
                width: 162,
                height: 145,
                className: "position-absolute end-0",
                style: {
                    top: 0
                }
            }, void 0, false, {
                fileName: "[project]/src/Components/Component8dv.js",
                lineNumber: 103,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                            className: "fw-bold mb-3 Heading",
                            style: {
                                position: "relative",
                                zIndex: 10
                            },
                            children: "Spacious by Design. Smart by Default."
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Component8dv.js",
                            lineNumber: 114,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "fs-4 mb-4 floorplanssheading",
                            children: "Choose from East & West‑facing villas:"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Component8dv.js",
                            lineNumber: 117,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            onClick: handleDownload,
                            className: "btn btn-light text-warning fw-semibold px-4 mb-5",
                            children: "Download Floor Plans"
                        }, void 0, false, {
                            fileName: "[project]/src/Components/Component8dv.js",
                            lineNumber: 118,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "d-flex align-items-center justify-content-between",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "btn border-0 d-flex align-items-center justify-content-center",
                                    onClick: handlePrev,
                                    style: {
                                        width: 33,
                                        height: 33,
                                        borderRadius: "50%",
                                        backgroundColor: "rgba(255, 255, 255, 0.3)",
                                        color: "white",
                                        padding: 0
                                    },
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$io5$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["IoChevronBack"], {
                                        size: 18
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/Component8dv.js",
                                        lineNumber: 135,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Component8dv.js",
                                    lineNumber: 123,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "d-flex flex-column flex-lg-row align-items-start justify-content-between text-dark p-4 rounded w-100",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "text-lg-end text-light pt-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                    className: "fw-bold villa_type_dv",
                                                    children: villa.type
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 141,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                                    className: "fw-bold villa_name_dv",
                                                    style: {
                                                        whiteSpace: "nowrap"
                                                    },
                                                    children: villa.name
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 142,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "floor_dv",
                                                    children: villa.floor[0].floor_name
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 143,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "villa_bv_dv fw-bold",
                                                    children: [
                                                        "Built-up Area:",
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                            fileName: "[project]/src/Components/Component8dv.js",
                                                            lineNumber: 145,
                                                            columnNumber: 33
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            style: {
                                                                fontWeight: 200
                                                            },
                                                            children: villa.floor[0].built_up_area
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/Component8dv.js",
                                                            lineNumber: 145,
                                                            columnNumber: 39
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 144,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/Component8dv.js",
                                            lineNumber: 140,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: villa.floor[0].image,
                                            alt: `${villa.floor[0].floor_name} plan`,
                                            className: "img-fluid rounded",
                                            style: {
                                                cursor: "pointer"
                                            },
                                            onClick: ()=>handleImageClick(villa.floor[0].image)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Component8dv.js",
                                            lineNumber: 149,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                            src: villa.floor[1].image,
                                            alt: `${villa.floor[1].floor_name} plan`,
                                            className: "img-fluid rounded",
                                            style: {
                                                cursor: "pointer"
                                            },
                                            onClick: ()=>handleImageClick(villa.floor[1].image)
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Component8dv.js",
                                            lineNumber: 156,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "text-lg-start text-light pt-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                    className: "fw-bold villa_type_dv",
                                                    children: villa.type
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 165,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                                    className: "fw-bold villa_name_dv",
                                                    style: {
                                                        whiteSpace: "nowrap"
                                                    },
                                                    children: villa.name
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 166,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "floor_dv",
                                                    children: villa.floor[1].floor_name
                                                }, void 0, false, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 167,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "villa_bv_dv fw-bold",
                                                    children: [
                                                        "Built-up Area:",
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                                            fileName: "[project]/src/Components/Component8dv.js",
                                                            lineNumber: 169,
                                                            columnNumber: 33
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            style: {
                                                                fontWeight: 200
                                                            },
                                                            children: villa.floor[1].built_up_area
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/Components/Component8dv.js",
                                                            lineNumber: 169,
                                                            columnNumber: 39
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/Components/Component8dv.js",
                                                    lineNumber: 168,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/Components/Component8dv.js",
                                            lineNumber: 164,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/Components/Component8dv.js",
                                    lineNumber: 139,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "btn border-0 d-flex align-items-center justify-content-center",
                                    onClick: handleNext,
                                    style: {
                                        width: 33,
                                        height: 33,
                                        borderRadius: "50%",
                                        backgroundColor: "rgba(255, 255, 255, 0.3)",
                                        color: "white",
                                        padding: 0
                                    },
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$icons$2f$io5$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["IoChevronForward"], {
                                        size: 18
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/Component8dv.js",
                                        lineNumber: 186,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Component8dv.js",
                                    lineNumber: 174,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/Components/Component8dv.js",
                            lineNumber: 122,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/Components/Component8dv.js",
                    lineNumber: 113,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Component8dv.js",
                lineNumber: 112,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `modal fade ${modalImage ? "show d-block" : ""}`,
                ref: modalRef,
                tabIndex: "-1",
                "aria-hidden": "true",
                style: {
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    position: "fixed",
                    top: 0,
                    left: 0,
                    width: "100vw",
                    height: "100vh",
                    zIndex: 1055
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "modal-dialog modal-dialog-centered modal-xl",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "modal-content bg-transparent border-0 position-relative",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: handleClose,
                                className: "position-absolute top-0 end-0 m-2 btn-close btn-close-white",
                                style: {
                                    zIndex: 10
                                },
                                "aria-label": "Close"
                            }, void 0, false, {
                                fileName: "[project]/src/Components/Component8dv.js",
                                lineNumber: 210,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "modal-body p-0 overflow-auto text-center",
                                children: modalImage && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    src: modalImage,
                                    alt: "Full-size floor plan",
                                    className: "img-fluid w-100",
                                    style: {
                                        maxHeight: "88vh",
                                        objectFit: "contain"
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Component8dv.js",
                                    lineNumber: 220,
                                    columnNumber: 17
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/Component8dv.js",
                                lineNumber: 218,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/Component8dv.js",
                        lineNumber: 209,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/Components/Component8dv.js",
                    lineNumber: 208,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Component8dv.js",
                lineNumber: 193,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/Component8dv.js",
        lineNumber: 86,
        columnNumber: 5
    }, this);
}
_s(FloorPlans, "6IkMdqXGUCoOeyDG/5ZOTIvzllU=");
_c = FloorPlans;
var _c;
__turbopack_context__.k.register(_c, "FloorPlans");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/a2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/a2.5cee43df.webp");}}),
"[project]/src/assets/UrImages/desktop/a2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/a2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/a2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 546,
    height: 386,
    blurDataURL: "data:image/webp;base64,UklGRjkBAABXRUJQVlA4TC0BAAAvB0ABEM1VICICHgiADQIAAIBI9us8nR+Bw8EBAAAAAAAAAAAAAAAAAF4SQADEARcIcAAAHLgoA84AAAA8EAAbBAAAgPMPDCy1pAsggAtEAQIAAAAAAAAAAAAAAAAAAAAABACCT2jl8F8BvQEPBMAGAQAA4Px/9xLA+aFBpDoABhgEAAAAAAAAAAAAAAAAAAAEANGLACg4B8+lOwDxQCQAAAAAAM4/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAZt3HTfUn4VTFQpTc3vlwBYN926TKbRLcy7up0+GeH1hVbzjIFDyZnWWz0WJsotN7RX/bBW6AmbqIdEfuMyYQ+o6mCvzA9YPYDCJqOmr16/rDkCbqXG1O3rTJXvwwWvOCG1FKMesYBAA==",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/a3.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/a3.b5eb5ff3.webp");}}),
"[project]/src/assets/UrImages/desktop/a3.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/a3.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/a3.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 546,
    height: 386,
    blurDataURL: "data:image/webp;base64,UklGRjUBAABXRUJQVlA4TCkBAAAvB0ABEM1VICICHgiADQIAAIB43XfeTwkAnAGOKQBARwAEAAAAAAAAAAAAABAgAEAQAIAo0EEA/48AAAA8EIAcBAAAgPO/U19tnYIGAAAAAAAAAAAAAAAAAAAAAAAAAAAQZlAACCBjABAh6HkgACYMAAAA5w+EB+eoeh4/3AUYAAAAAAAAAAAAAAAAAAAAAAAAAAB3GIGTCv/VexcPRAIAAAAA4PwzAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJbU3vlqo/eyPKBLxR2Sq6tOxC2PECcRH2xDlXk9gtc9iVi7IOW3yN/B3f5bG51P2c8qj4PUSylQYaKeoVfEgD7Kmzlqo63EPNEfMZ0jmxW9G/W1QeidOis578BUBQ5hKIvmngcA",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/desktop/c1.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/c1.972e21c6.webp");}}),
"[project]/src/assets/UrImages/desktop/c1.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/desktop/c1.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/desktop/c1.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 546,
    height: 386,
    blurDataURL: "data:image/webp;base64,UklGRjIBAABXRUJQVlA4TCYBAAAvB0ABEM1VICICHgiADQIAAID/zF0P/AogHQgAANxB4AAAAAAAAAAAAAAAAACHAwACgFIAya8IKJ8DAADwQABsEAAAAM5/IlpZxwK9MwAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAIQjJxWr9xsPBCCFAQAA4Pz7HgGMJ0ADYwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKq1FleywORAAAAAAA4/wwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA5fBge7jmLCT9vkEtbsoEpbePwHXbdMZok2aVQazKEfHzSNVDj8bvuyrFFRLpAKZPQbYv1cERwQxM8Y+lQmIjoR6GQXQb/ttjCzRAXd6L3KczgdzfAUuvJt3a/QE5oOrhew0=",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/c1mv.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/c1mv.1ec29ddf.webp");}}),
"[project]/src/assets/c1mv.webp.mjs { IMAGE => \"[project]/src/assets/c1mv.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/c1mv.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 237,
    height: 168,
    blurDataURL: "data:image/webp;base64,UklGRjYBAABXRUJQVlA4TCoBAAAvB0ABEM1VICICHgiADQIAAICuYc5CcQCREAAA4MGBAwAAAAAAAAAAAAAAAAQBABwA4we4FEVwvggAAMADATBhAAAAOH+OXLUijt89AgA4AAAAAAAAAAAAAAAAAAAAAAAAAAAA4CK5ctHcxjwQgBwEAACA8/++JEDYALYYAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsGjR3m3lt3kg5AQAAAAA538GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAyEuOA2/rOvcaZJuiVXDiAhC1/CQ8c0K+L5wyjgIPtQLzkNfzMBhS99cfk+O6kQewn7rO4vZIIWp0AqIQ2fmTncjGwxwKvXRC3cMVcPHN3/tN7r5ZxJwZvjaf6XLUPSFoLjVtgvsB",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/a2.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/a2.cc60ce33.webp");}}),
"[project]/src/assets/UrImages/mobile/a2.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/a2.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/a2.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 236,
    height: 167,
    blurDataURL: "data:image/webp;base64,UklGRgkBAABXRUJQVlA4TP0AAAAvB0ABAM1VICICHgiADQIAAIDjz85oToPAOSAAAAAAAAAAAAAAAAAAgEoOcABBoAACHACAQH7KQTwAAAAPBMCEAQAA4PyhBcLUrwAO4A4hBwEAAAAAAAAAAAAAAAAAAAAACAAHlEl33L0fqB88EAAbBAAAgPN3egmgZKFweg5wB+DnAAAAAAAAAAAAAAAAAACAAAh+BIAjFzDoOoD3yC1wHj+CchcoH82tf3qroR7zsWq3y3AtPln/Oif82axXxOcUGESeJY4DTur2JixT7HmHu+6iwc1CFrXN3z+U3lBdzLHrc+RrsmUbkmjz+j8Eb2YxOfUyJmC/fMGQVKQAAA==",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/assets/UrImages/mobile/a3.webp (static in ecmascript)": ((__turbopack_context__) => {

var { g: global, __dirname } = __turbopack_context__;
{
__turbopack_context__.v("/_next/static/media/a3.253f3a21.webp");}}),
"[project]/src/assets/UrImages/mobile/a3.webp.mjs { IMAGE => \"[project]/src/assets/UrImages/mobile/a3.webp (static in ecmascript)\" } [client] (structured image object, ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>__TURBOPACK__default__export__)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp__$28$static__in__ecmascript$29$__ = __turbopack_context__.i("[project]/src/assets/UrImages/mobile/a3.webp (static in ecmascript)");
;
const __TURBOPACK__default__export__ = {
    src: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp__$28$static__in__ecmascript$29$__["default"],
    width: 236,
    height: 167,
    blurDataURL: "data:image/webp;base64,UklGRgYBAABXRUJQVlA4TPoAAAAvB0ABAM1VICICHgiACQMAAADv1+e0/C4A6AQcUgCAhAAcAAAAAAAAAAAAAOCAAwAcOAAQAQEHeLkAAAB4IAA5CAAAAOd/55fV/xhQAAAAAAAAAAAAAAAAAAAAAAAAAACAGIMGAAGSAAiGoTYPBMCEAQAA4PyBoI47V+9yg+MCAQAAAAAAAAAAAAAAAAAAAAAAAABwB3ZHqMd5ei8SaZ48xFPXN7xm2UpaUpT6jCBxqGFBI1mxc35FyP0e8bCIDLGg3Nyv/zrp3vA1adUPReSnXZ5Z8v1v42Q/fs2pstMKpngj9pi2NOOu+3NTXPZAD3LfzXxJKEJkoDcA",
    blurWidth: 8,
    blurHeight: 6
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/Components/Amenities.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>Amenities)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/styled-jsx/style.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/a2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/a2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/a3.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/a3.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/desktop/c1.webp.mjs { IMAGE => "[project]/src/assets/UrImages/desktop/c1.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/c1mv.webp.mjs { IMAGE => "[project]/src/assets/c1mv.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/a2.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/a2.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__ = __turbopack_context__.i('[project]/src/assets/UrImages/mobile/a3.webp.mjs { IMAGE => "[project]/src/assets/UrImages/mobile/a3.webp (static in ecmascript)" } [client] (structured image object, ecmascript)');
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-responsive/dist/esm/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/swiper/swiper-react.mjs [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$index$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$module__evaluation$3e$__ = __turbopack_context__.i("[project]/node_modules/swiper/modules/index.mjs [client] (ecmascript) <module evaluation>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$pagination$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Pagination$3e$__ = __turbopack_context__.i("[project]/node_modules/swiper/modules/pagination.mjs [client] (ecmascript) <export default as Pagination>");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
;
;
;
;
;
;
function Amenities() {
    _s();
    const [activeIndex, setActiveIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const isMobile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"])({
        query: "(max-width: 991px)"
    });
    const data = [
        {
            id: 1,
            name: "Social & Community Spaces",
            points: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mb-0",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: "Grand Clubhouse, Banquet Hall, Guest Suites"
                    }, void 0, false, {
                        fileName: "[project]/src/Components/Amenities.js",
                        lineNumber: 28,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: "Party Lawns, Amphitheater, Café‑style seating"
                    }, void 0, false, {
                        fileName: "[project]/src/Components/Amenities.js",
                        lineNumber: 29,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/Components/Amenities.js",
                lineNumber: 27,
                columnNumber: 9
            }, this),
            image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$c1$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            mobileimage: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$c1mv$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 2,
            name: "Sports & Active Living",
            points: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mb-0",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                    children: "Futsal, Beach Volleyball, Basketball, Tennis, Badminton"
                }, void 0, false, {
                    fileName: "[project]/src/Components/Amenities.js",
                    lineNumber: 40,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Amenities.js",
                lineNumber: 39,
                columnNumber: 9
            }, this),
            image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            mobileimage: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a2$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        },
        {
            id: 3,
            name: "Nature & Wellness",
            points: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mb-0",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                    children: "Edible Gardens, Tree Courts, Outdoor Gym, Yoga Decks, Infinity Pool"
                }, void 0, false, {
                    fileName: "[project]/src/Components/Amenities.js",
                    lineNumber: 51,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Amenities.js",
                lineNumber: 50,
                columnNumber: 9
            }, this),
            image: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$desktop$2f$a3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"],
            mobileimage: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp$2e$mjs__$7b$__IMAGE__$3d3e$__$225b$project$5d2f$src$2f$assets$2f$UrImages$2f$mobile$2f$a3$2e$webp__$28$static__in__ecmascript$2922$__$7d$__$5b$client$5d$__$28$structured__image__object$2c$__ecmascript$29$__["default"]
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            backgroundColor: "var(--amenitiesbg)"
        },
        id: "amenities",
        className: "jsx-75e81eafe4d228d8" + " " + "text-white  ps-3 py-3 ps-md-5 position-relative mb-lg-5 mb-0",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-75e81eafe4d228d8" + " " + "container",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "jsx-75e81eafe4d228d8" + " " + "px-3",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "jsx-75e81eafe4d228d8" + " " + "row g-5 align-items-center mt-2 align-items-lg-center justify-content-lg-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "jsx-75e81eafe4d228d8" + " " + "col-lg-6 d-flex flex-column mt-2 px-2 align-items-center justify-content-center ",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "jsx-75e81eafe4d228d8" + " " + "Amanities_title align-self-start mb-3 ",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "jsx-75e81eafe4d228d8",
                                            children: "Community & Amenities"
                                        }, void 0, false, {
                                            fileName: "[project]/src/Components/Amenities.js",
                                            lineNumber: 72,
                                            columnNumber: 17
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/Components/Amenities.js",
                                        lineNumber: 71,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "jsx-75e81eafe4d228d8" + " " + "py-2 fw-bold AHeading  align-self-start mb-4",
                                        children: [
                                            "A Lifestyle that Breathes ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {
                                                className: "jsx-75e81eafe4d228d8"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Amenities.js",
                                                lineNumber: 75,
                                                columnNumber: 43
                                            }, this),
                                            "and Belongs"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/Components/Amenities.js",
                                        lineNumber: 74,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "jsx-75e81eafe4d228d8" + " " + "datadiv  align-self-start ",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h5", {
                                                className: "jsx-75e81eafe4d228d8" + " " + "mb-2 Adataheading",
                                                children: data[activeIndex].name
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Amenities.js",
                                                lineNumber: 78,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "jsx-75e81eafe4d228d8" + " " + "text-white Adata pe-2",
                                                children: data[activeIndex].points
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Amenities.js",
                                                lineNumber: 79,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/Components/Amenities.js",
                                        lineNumber: 77,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/Components/Amenities.js",
                                lineNumber: 69,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "jsx-75e81eafe4d228d8" + " " + "col-lg-6 p-0 m-0",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["Swiper"], {
                                    modules: [
                                        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$modules$2f$pagination$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Pagination$3e$__["Pagination"]
                                    ],
                                    loop: true,
                                    pagination: {
                                        clickable: true
                                    },
                                    onSlideChange: (swiper)=>setActiveIndex(swiper.realIndex),
                                    slidesPerView: 1.3,
                                    className: "swiper-amenities swam mt-md-0 pt-4 pt-md-5 w-100",
                                    breakpoints: {
                                        320: {
                                            spaceBetween: 10
                                        },
                                        640: {
                                            spaceBetween: 20
                                        },
                                        768: {
                                            spaceBetween: 30
                                        },
                                        1024: {
                                            spaceBetween: 60
                                        }
                                    },
                                    children: data.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$swiper$2f$swiper$2d$react$2e$mjs__$5b$client$5d$__$28$ecmascript$29$__["SwiperSlide"], {
                                            className: "d-flex justify-content-center align-items-center swiperamenities",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                src: isMobile ? item.mobileimage : item.image,
                                                alt: item.name,
                                                className: " rounded img-fluid w-100"
                                            }, void 0, false, {
                                                fileName: "[project]/src/Components/Amenities.js",
                                                lineNumber: 112,
                                                columnNumber: 21
                                            }, this)
                                        }, item.id, false, {
                                            fileName: "[project]/src/Components/Amenities.js",
                                            lineNumber: 111,
                                            columnNumber: 19
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/Components/Amenities.js",
                                    lineNumber: 87,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/Components/Amenities.js",
                                lineNumber: 86,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/Components/Amenities.js",
                        lineNumber: 67,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/Components/Amenities.js",
                    lineNumber: 66,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/Components/Amenities.js",
                lineNumber: 65,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                id: "75e81eafe4d228d8",
                children: ".swiper-amenities .swiper-pagination{justify-content:flex-end;max-width:70%;margin-top:20px;display:flex;position:relative}.swiper-amenities .swiper-pagination-bullet{opacity:1;background:#999;border-radius:10px;width:25px;height:5px;margin-top:20px;transition:all .3s}.swiper-amenities .swiper-pagination-bullet-active{background:#f7c24c;border-radius:10px;width:25px}@media (width<=992px){.swiper-amenities .swiper-pagination-bullet{width:16px;height:4px}.swiper-amenities .swiper-pagination-bullet-active{width:16px}}@media (width<=768px){.swiper-amenities .swiper-pagination-bullet{width:12px;height:3px}.swiper-amenities .swiper-pagination-bullet-active{width:16px}}@media (width<=475px){.swiper-amenities .swiper-pagination-bullet{width:8px;height:3px}.swiper-amenities .swiper-pagination-bullet-active{width:12px}}"
            }, void 0, false, void 0, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/Components/Amenities.js",
        lineNumber: 60,
        columnNumber: 5
    }, this);
}
_s(Amenities, "guiGUbZdGWwqG1WMRKhCP0CTZcQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$responsive$2f$dist$2f$esm$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMediaQuery"]
    ];
});
_c = Amenities;
var _c;
__turbopack_context__.k.register(_c, "Amenities");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/pages/index.js [client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>Home)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_b6f6e40c$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[next]/internal/font/google/geist_b6f6e40c.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$geist_mono_5fbb1682$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[next]/internal/font/google/geist_mono_5fbb1682.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Home$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/src/styles/Home.module.css [client] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Header$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Header.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Home$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Home.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$VillaSpecs$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/VillaSpecs.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module '@/Components/urbanRanch'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Gallery$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Gallery.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$SmartLiving$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/SmartLiving.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$MasterPlan$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/MasterPlan.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$LocationAdvantages$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/LocationAdvantages.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$CustomerTestimonials$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/CustomerTestimonials.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$MobIraHeroSection$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/MobIraHeroSection.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dynamic$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dynamic.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$formpopup$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/formpopup.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$ContactIraMob$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/ContactIraMob.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$AboutMob$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/AboutMob.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Component8dv$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Component8dv.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Amenities$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/Components/Amenities.js [client] (ecmascript)");
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
const Footer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dynamic$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.r("[project]/src/Components/Footer.js [client] (ecmascript, next/dynamic entry, async loader)")(__turbopack_context__.i), {
    loadableGenerated: {
        modules: [
            "[project]/src/Components/Footer.js [client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: true
});
_c = Footer;
const FloorPlans = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dynamic$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.r("[project]/src/Components/FloorPlans.js [client] (ecmascript, next/dynamic entry, async loader)")(__turbopack_context__.i), {
    loadableGenerated: {
        modules: [
            "[project]/src/Components/FloorPlans.js [client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: true
});
_c1 = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Component8dv$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"];
const LoadingSpinner = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dynamic$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"])(_c2 = ()=>__turbopack_context__.r("[project]/src/Components/LoadingPage.js [client] (ecmascript, next/dynamic entry, async loader)")(__turbopack_context__.i), {
    loadableGenerated: {
        modules: [
            "[project]/src/Components/LoadingPage.js [client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: false
});
_c3 = LoadingSpinner;
function Home() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: ` `,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Home$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].bodyComp,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$MobIraHeroSection$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 43,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$VillaSpecs$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 44,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(UrbanRanch, {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 45,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Amenities$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 46,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Gallery$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 47,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$SmartLiving$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 48,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$MasterPlan$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 49,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$Component8dv$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 50,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$LocationAdvantages$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 51,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$CustomerTestimonials$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 52,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$ContactIraMob$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 53,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$Components$2f$AboutMob$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 54,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Footer, {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 55,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 56,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 57,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 58,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 59,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 60,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 61,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 62,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 63,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 64,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 65,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 66,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 67,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                        fileName: "[project]/src/pages/index.js",
                        lineNumber: 68,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/pages/index.js",
                lineNumber: 41,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/pages/index.js",
            lineNumber: 39,
            columnNumber: 7
        }, this)
    }, void 0, false);
}
_c4 = Home;
var _c, _c1, _c2, _c3, _c4;
__turbopack_context__.k.register(_c, "Footer");
__turbopack_context__.k.register(_c1, "FloorPlans");
__turbopack_context__.k.register(_c2, "LoadingSpinner$dynamic");
__turbopack_context__.k.register(_c3, "LoadingSpinner");
__turbopack_context__.k.register(_c4, "Home");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[next]/entry/page-loader.ts { PAGE => \"[project]/src/pages/index.js [client] (ecmascript)\" } [client] (ecmascript)": (function(__turbopack_context__) {

var { g: global, __dirname, m: module, e: exports } = __turbopack_context__;
{
const PAGE_PATH = "/";
(window.__NEXT_P = window.__NEXT_P || []).push([
    PAGE_PATH,
    ()=>{
        return __turbopack_context__.r("[project]/src/pages/index.js [client] (ecmascript)");
    }
]);
// @ts-expect-error module.hot exists
if (module.hot) {
    // @ts-expect-error module.hot exists
    module.hot.dispose(function() {
        window.__NEXT_P.push([
            PAGE_PATH
        ]);
    });
}
}}),
"[project]/src/pages/index (hmr-entry)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, m: module } = __turbopack_context__;
{
__turbopack_context__.r("[next]/entry/page-loader.ts { PAGE => \"[project]/src/pages/index.js [client] (ecmascript)\" } [client] (ecmascript)");
}}),
}]);

//# sourceMappingURL=%5Broot-of-the-server%5D__632a282f._.js.map