const fs = require('fs'), path = require('path');
for (const f of ['art', 'scenarios', 'engine', 'analysis', 'speech', 'lessons']) { const p = path.join(__dirname, '../src', f + '.js'); if (fs.existsSync(p)) require(p); }
module.exports = globalThis.NG;
