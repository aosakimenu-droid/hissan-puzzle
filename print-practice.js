"use strict";

const topics = {
  multiply: { name: "掛け算の筆算", levels: ["繰り上がりなし", "繰り上がりあり"],
    tips: ["一の位から順番にかけよう。", "次の位をかけたあとで、繰り上がった数を足そう。"],
    guide: ["seo-multiplication", "seo-carry-multiplication"] },
  divide: { name: "割り算の筆算", levels: ["あまりなし", "あまりあり"],
    tips: ["たてる、かける、ひく、おろす。十の位から始めよう。", "あまりは、わる数より小さくなったかな？"],
    guide: ["seo-division", "seo-division-confusing"] },
  kuku: { name: "九九の穴埋め", levels: ["2〜5の段", "6〜9の段"],
    tips: ["□に何を入れたら、右の数になるかな？", "近くの九九から、ひとつずつ進んでみよう。"],
    guide: ["seo-kuku-fill", "seo-kuku-fill"] },
};

function questionPool(topic, level) {
  const pool = [];
  const harder = level === 2;
  for (let a = 2; a <= 99; a++) {
    for (let b = 1; b <= 9; b++) {
      if (topic === "kuku") {
        if (a > 9 || (a >= 6) !== harder) continue;
        pool.push({ a, b, answers: [b], prompt: `${a} × □ ＝ ${a * b}`, solution: `${a} × ${b} ＝ ${a * b}`,
          reason: b === 1 ? `${a}が1つ。` : `${a} × ${b - 1} ＝ ${a * (b - 1)}。あと${a}を足そう。` });
      } else if (a >= 10 && b >= 2) {
        if (topic === "multiply") {
          const ones = a % 10, tens = Math.floor(a / 10);
          const carry = Math.floor(ones * b / 10);
          if (harder ? !carry : a * b >= 100 || carry) continue;
          pool.push({ a, b, answers: [a * b], prompt: `${a} × ${b}`, solution: `${a} × ${b} ＝ ${a * b}`,
            reason: `一の位は${ones}×${b}＝${ones * b}。十の位は${tens}×${b}${carry ? "＋" + carry : ""}＝${tens * b + carry}。` });
        } else {
          const quotient = Math.floor(a / b), remainder = a % b;
          if (quotient < 10 || (remainder > 0) !== harder) continue;
          pool.push({ a, b, answers: harder ? [quotient, remainder] : [quotient], prompt: `${a} ÷ ${b}`,
            solution: `${a} ÷ ${b} ＝ ${quotient}${harder ? " あまり " + remainder : ""}`,
            reason: `たしかめ　${b} × ${quotient}${harder ? " ＋ " + remainder : ""} ＝ ${a}` });
        }
      }
    }
  }
  return pool;
}

// Share only the six pairs of operands. Accept a set only if every pair belongs to this level.
function pairId({ a, b }) { return a * 10 + b; }

// A separate tab keeps the original six questions and any work still in progress.
function lessonLink(topic, { a, b }) {
  const op = { multiply: "x", divide: "d", kuku: "k" }[topic];
  return `./#problem=${a}${op}${b}`;
}

function chooseQuestions(topic, level, shared = "", previous = []) {
  const pool = questionPool(topic, level);
  if (/^\d{2,3}(-\d{2,3}){5}$/.test(shared)) {
    const selected = shared.split("-").map(id => pool.find(q => String(pairId(q)) === id));
    if (selected.every(Boolean) && new Set(selected).size === 6) return selected;
  }
  const exclude = new Set(previous.map(pairId));
  const available = pool.filter(q => !exclude.has(pairId(q)));
  return Array.from({ length: 6 }, () => available.splice(Math.floor(Math.random() * available.length), 1)[0]);
}

function grade(question, values) {
  const nums = values.map(value => value.normalize("NFKC").trim());
  if (nums.some(value => !value)) return "blank";
  return question.answers.every((expected, i) => /^\d+$/.test(nums[i]) && Number(nums[i]) === expected) ? "good" : "retry";
}

function startPrintPractice() {
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  let topic = Object.hasOwn(topics, params.get("practice")) ? params.get("practice") : "multiply";
  let level = params.get("level") === "2" ? 2 : 1;
  let questions = chooseQuestions(topic, level, new URLSearchParams(location.hash.slice(1)).get("q"));
  const list = byId("questions");
  const toggle = byId("toggleKey");
  const topicButtons = document.querySelectorAll("[data-practice]");
  const levelButtons = document.querySelectorAll("[data-level]");

  function setKey(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "答えをかくす" : "答えと考え方を見る";
  }

  function renderQuestion(q, i) {
    const num = i + 1;
    const field = (which, label) => `<input inputmode="numeric" autocomplete="off" maxlength="${q.answers[which].toString().length}"
      aria-label="${num}問目 ${q.prompt} ${label}" aria-describedby="result-${num}" />`;
    let work;
    if (topic === "kuku") {
      work = `<div class="fill-sum">${q.a} × ${field(0, "しかくに入る数")}<span class="print-only">□</span> ＝ ${q.a * q.b}</div>`;
    } else if (topic === "multiply") {
      work = `<div class="column-sum"><div>${q.a}</div><div>× ${q.b}</div>${field(0, "答え")}</div>`;
    } else {
      work = `<div class="division"><div>${field(0, "商")}<div class="dividend"><span>${q.b}</span>${q.a}</div></div>
        ${q.answers.length === 2 ? `<div class="remainder">あまり ${field(1, "あまり")}</div>` : ""}</div>`;
    }
    return `<div class="exercise"><span class="number">${num}</span>${work}<span class="mark screen" id="result-${num}"></span></div>`;
  }

  function draw() {
    const info = topics[topic];
    topicButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.practice === topic)));
    levelButtons.forEach((button, index) => {
      button.textContent = info.levels[index];
      button.setAttribute("aria-pressed", String(index + 1 === level));
    });
    const title = `${info.name}　${info.levels[level - 1]}`;
    byId("sheetTitle").textContent = title;
    byId("answerTitle").textContent = `${title}　答えと考え方`;
    byId("hint").textContent = info.tips[level - 1];
    list.innerHTML = questions.map(renderQuestion).join("");
    byId("key").innerHTML = questions.map(q => `<li><strong>${q.solution}</strong>${q.reason}</li>`).join("");
    byId("filled").textContent = "0 / 6 問";
    byId("score").textContent = "";
    byId("toolStatus").textContent = "";
    byId("shareLink").hidden = true;
    setKey(false);
    byId("game").href = `./?practice=${topic}&from=print-practice`;
    byId("game").textContent = `${info.name}をゲームで練習`;
    byId("guide").href = "./" + info.guide[level - 1];
    byId("guide").textContent = `${info.name}の解き方を見る`;
  }

  function reset(next, difficulty, regenerate = false) {
    if (!regenerate && next === topic && difficulty === level) return;
    const hasAnswers = [...list.querySelectorAll("input")].some(input => input.value);
    if (hasAnswers && !window.confirm("今の答えを消して、別の6問にしますか？")) return;
    questions = chooseQuestions(next, difficulty, "", regenerate ? questions : []);
    topic = next;
    level = difficulty;
    draw();
    byId("toolStatus").textContent = "新しい6問ができました。";
  }

  function values(card) { return [...card.querySelectorAll("input")].map(input => input.value); }
  list.addEventListener("input", event => {
    const card = event.target.closest(".exercise");
    card.removeAttribute("data-mark");
    card.querySelector(".mark").textContent = "";
    byId("score").textContent = "";
    const filled = [...list.children].filter(item => values(item).every(value => value.trim())).length;
    byId("filled").textContent = `${filled} / 6 問`;
  });
  list.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    const inputs = [...list.querySelectorAll("input")];
    (inputs[inputs.indexOf(event.target) + 1] || byId("checkSheet")).focus();
  });
  byId("checkSheet").addEventListener("click", () => {
    let good = 0, blank = 0;
    [...list.children].forEach((card, i) => {
      const result = grade(questions[i], values(card));
      if (result === "good") good++;
      if (result === "blank") blank++;
      card.dataset.mark = result;
      card.querySelector(".mark").textContent = { good: "○ せいかい！", blank: "まだだよ", retry: "もう一度！" }[result];
      if (result === "retry") {
        const link = document.createElement("a");
        link.href = lessonLink(topic, questions[i]);
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "この問題をれんしゅう";
        link.setAttribute("aria-label", `${i+1}問目をゲームで練習（別のタブ）`);
        card.querySelector(".mark").replaceChildren(link);
      }
    });
    byId("score").textContent = good === 6 ? "6問ぜんぶ正解！ よくできたね！" :
      `${good}問正解！　${blank ? "あと" + blank + "問入れてみよう。" : "オレンジの問題を見直そう。"}`;
  });
  toggle.addEventListener("click", () => setKey(toggle.getAttribute("aria-expanded") !== "true"));
  topicButtons.forEach(button => button.addEventListener("click", () => reset(button.dataset.practice, level)));
  levelButtons.forEach(button => button.addEventListener("click", () => reset(topic, Number(button.dataset.level))));
  byId("regenerate").addEventListener("click", () => reset(topic, level, true));
  byId("printSheet").addEventListener("click", () => window.print());
  byId("copySheet").addEventListener("click", async () => {
    const url = new URL(location.pathname, location.origin);
    url.search = new URLSearchParams({ practice: topic, level });
    url.hash = "q=" + questions.map(pairId).join("-");
    try {
      await navigator.clipboard.writeText(url.href);
      byId("toolStatus").textContent = "同じ6問を開けるリンクをコピーしました。";
    } catch {
      const input = byId("shareLink");
      input.hidden = false;
      input.value = url.href;
      input.select();
      byId("toolStatus").textContent = "下のリンクを選択してコピーしてください。";
    }
  });
  draw();
  byId("builder").hidden = false;
}

if (typeof document !== "undefined") startPrintPractice();
