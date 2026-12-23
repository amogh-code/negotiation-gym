const fs = require('fs'), path = require('path');
for (const f of ['scenarios', 'engine', 'analysis', 'speech']) { const p = path.join(__dirname, '../src', f + '.js'); if (fs.existsSync(p)) require(p); }
module.exports = globalThis.NG;
