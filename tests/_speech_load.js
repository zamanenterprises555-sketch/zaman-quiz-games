// loads treasure/speech.js (browser script) for node tests
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, localStorage: { getItem() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../treasure/speech.js'), 'utf8'), ctx);
module.exports = ctx.ZSpeech;
