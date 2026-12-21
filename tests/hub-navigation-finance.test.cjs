const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function finance() {
  const box = vm.createContext({document:{readyState:"loading",addEventListener(){}},localStorage:{getItem(){return null;}}});
  vm.runInContext(read("finance-core-v8.8.1.js"),box);
  return (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`,box));
}

test("Fälligkeiten bleiben im Finanzmonat und kurze Monate laufen nicht über", () => {
  const run = finance();
  assert.equal(run("dueDateForCycle(31, getFinanceCycle(new Date(2027,1,16)))"),"2027-02-28");
  assert.equal(run("dueDateForCycle(1, getFinanceCycle(new Date(2026,11,21)))"),"2027-01-01");
  assert.equal(run("dueDateForCycle(15, getFinanceCycle(new Date(2026,11,21)))"),"2026-12-15");
  assert.equal(run("dueDateForCycle(14, getFinanceCycle(new Date(2026,11,21)))"),"2027-01-14");
});
test("Status einer wiederkehrenden Buchung gilt nur für ihr Fälligkeitsdatum", () => {
  const run = finance();
  assert.equal(run(`(() => {
    config.recurrences = [{id:"beispiel",day:1,amount:50}];
    const current = expandRecurrences(getFinanceCycle(new Date(2026,11,21)))[0];
    const next = expandRecurrences(getFinanceCycle(new Date(2027,0,21)))[0];
    state.dueActive[current.id] = false;
    return current.id !== next.id && state.dueActive[next.id] !== false;
  })()`),true);
});
test("Kalenderseite und Handy-Navigation behalten gültige Ziele und keine eingebetteten Konten", () => {
  for (const [, url] of read("kalender.html").matchAll(/href="([^"#:]+\.html)"/g)) {
    assert.ok(fs.existsSync(path.join(__dirname, "..",url)),url);
  }
  assert.match(read("privat.html"),/href="kalender.html"/);
  assert.doesNotMatch(read("index.html"),/id="hubCalendarFrame"/);
  for (const name of ["kalender.html","hub-sync.js"]) assert.doesNotMatch(read(name),/(?:@|%40)gmail\.com/i);
});
