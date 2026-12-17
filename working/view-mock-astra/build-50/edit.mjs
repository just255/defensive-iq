// Puts build-50/staff.js into the page: node build-50/edit.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const page = readFileSync('index.html', 'utf8'), staff = readFileSync('build-50/staff.js', 'utf8').trimEnd();
const out = page.replace(/<script id="staff">\n[\s\S]*?\n<\/script>/, () => `<script id="staff">\n${staff}\n</script>`);
writeFileSync('index.html', out); console.log(out === page ? 'same' : 'staff block replaced');
