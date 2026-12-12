// loads treasure/speech.js + treasure/answer.js (browser scripts) for node tests
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, localStorage: { getItem() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
['speech.js', 'answer.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '../treasure', f), 'utf8'), ctx));
module.exports = ctx.ZAnswer;
