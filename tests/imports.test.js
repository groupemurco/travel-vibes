import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Une fonction déplacée sans son import ne casse qu'au toucher : ce contrôle la trouve avant.
test('chaque fonction partagée est importée là où elle sert', () => {
  const dir = new URL('../public/js/', import.meta.url), T = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8')]));
  const exportes = new Set(Object.values(T).flatMap((t) => [...t.matchAll(/^export (?:async )?(?:const|let|function) ([\w$]+)/gm)].map((m) => m[1]))), oublis = [];
  for (const [f, t] of Object.entries(T)) {
    const connus = new Set([...t.matchAll(/^import \{([^}]*)\}/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(' as ').at(-1))));
    const corps = t.replace(/^import .*$/gm, '').replace(/^\s*\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
    for (const n of exportes) if (n.length > 3 && !connus.has(n) && new RegExp(`(?<![\\w$.'’-])${n}\\(`).test(corps) && !new RegExp(`(?:function|const|let) ${n}\\b|[,({[] ?${n} ?[,=)}\\]:]|\\b${n} = |\\b${n}: |^ *${n}\\(|, ${n}\\([\\w, ]*\\) \\{`, 'm').test(corps)) oublis.push(`${f} : ${n}`);
  }
  assert.deepEqual(oublis, []);
});
