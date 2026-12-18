import {test} from "node:test";
import assert from "node:assert/strict";
import {craft, showall} from "./fixtures.js";
import {parse, check} from "../assets/js/core/craft-import.js";
import {buildCommands, LIMIT} from "../assets/js/core/hktrpg-commands.js";
import {parseShowall} from "../assets/js/core/hktrpg-parser.js";
import {makeGrowthCard, growthCheck, growthJSON} from "../assets/js/core/growth-model.js";

test("Craft import corrects SAN maximum and validates budgets", () => {
  const c = parse(craft);
  assert.equal(c.stats["SAN上限"], 96);
  assert.equal(c.stats.SAN, 60);
  assert.deepEqual(check(c).problems, []);
});

test("HKTRPG command splitting preserves the 1800 character cap", () => {
  const c = parse(craft);
  c.notes.push({label:"长备注",value:"测试".repeat(4500)});
  const r = buildCommands(c);
  assert.match(r.result[0].command, /^\.char add/);
  assert.ok(r.result.slice(1).every(x => x.command.startsWith(".char edit")));
  assert.ok(r.result.every(x => x.command.length <= LIMIT));
});

test("growth merges original allocation and exports updated skill", () => {
  const c = makeGrowthCard(parseShowall(showall), craft);
  assert.equal(growthCheck(c).expected, 96);
  c.stats["SAN上限"] = 96;
  const d = growthJSON(c);
  assert.equal(d.deriveAttributes.sanity.max,"96");
  assert.equal(d.skillGroups.explore[0].job,45);
  assert.equal(d.skillGroups.explore[0].growth,5);
  assert.equal(craft.skillGroups.explore[0].growth,0);
});

test("growth works without an original JSON", () => {
  const c = makeGrowthCard(parseShowall(showall),null);
  const d = growthJSON(c);
  const skill = d.skillGroups.explore.find(x=>x.name==="侦查");
  assert.equal(skill.base+skill.job+skill.interest+skill.growth,75);
});

test("invalid input and mismatched character fail safely", () => {
  assert.throws(()=>parse({}));
  assert.throws(()=>parseShowall("wrong input"));
  assert.throws(()=>makeGrowthCard(parseShowall(showall),{...craft,name:"wrong name"}));
});
