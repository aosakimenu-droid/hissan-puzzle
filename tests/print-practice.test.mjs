import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const context = vm.createContext({});
vm.runInContext(readFileSync(new URL("../print-practice.js", import.meta.url), "utf8"), context);
const { questionPool, chooseQuestions, pairId, grade } = context;

for (const topic of ["multiply", "divide", "kuku"]) {
  for (const level of [1, 2]) {
    test(`${topic} level ${level} has valid answers for all problems`, () => {
      const pool = questionPool(topic, level);
      assert.ok(pool.length >= 12);
      assert.equal(pool.length, new Set(pool.map(pairId)).size);
      for (const q of pool) {
        const { a, b, answers } = q;
        if (topic === "multiply") {
          assert.equal(answers[0], a * b);
          assert.equal(a % 10 * b >= 10, level === 2);
          if (level === 1) assert.ok(a * b < 100);
        } else if (topic === "divide") {
          const [quotient, remainder = 0] = answers;
          assert.equal(b * quotient + remainder, a);
          assert.ok(quotient >= 10 && remainder < b);
          assert.equal(remainder > 0, level === 2);
        } else {
          assert.equal(answers[0], b);
          assert.equal(a >= 6, level === 2);
          assert.ok(a >= 2 && a <= 9 && b >= 1 && b <= 9);
        }
        assert.equal(grade(q, answers.map(String)), "good");
        assert.equal(grade(q, answers.map(() => "")), "blank");
        assert.equal(grade(q, answers.map(() => "0")), "retry");
      }
    });

    test(`${topic} level ${level} supports reproducible and fresh sets`, () => {
      const first = chooseQuestions(topic, level);
      const ids = first.map(pairId);
      assert.equal(new Set(ids).size, 6);
      assert.deepEqual(chooseQuestions(topic, level, ids.join("-")), first);
      const more = chooseQuestions(topic, level, "", first);
      assert.equal(new Set([...ids, ...more.map(pairId)]).size, 12);
      for (const invalid of ["<bad>", ids.slice(1).join("-"), ids.map(() => ids[0]).join("-")]) {
        assert.equal(new Set(chooseQuestions(topic, level, invalid).map(pairId)).size, 6);
      }
    });
  }
}

test("grading handles full-width input and requires a remainder when appropriate", () => {
  const q = { answers: [21, 1] };
  assert.equal(grade(q, ["２１", "１"]), "good");
  assert.equal(grade(q, ["21", ""]), "blank");
  assert.equal(grade(q, ["21", "2"]), "retry");
});
