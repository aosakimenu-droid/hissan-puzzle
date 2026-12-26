(() => {
  const find = selector => document.querySelector(selector);
  const table = find("table");
  const rows = Array.from(table.tBodies[0].rows);
  const cells = rows.map(row => Array.from(row.cells).slice(1));
  const picker = find("#factor");
  const hideButton = find("#cover");
  const allButton = find("#allRows");
  const oneButton = find("#oneRow");
  const dots = find("#dots");
  const game = find("#game");
  const tip = find(".tip");
  const factor = new URLSearchParams(location.search).get("table");
  const validTable = /^[1-9]$/.test(factor);
  let a = validTable ? Number(factor) : 7;
  let b = 6;
  let single = validTable;
  let hidden = false;
  let revealed = true;

  function explain() {
    const show = !hidden || revealed;
    const product = a * b;
    find("#result h2").textContent = show ? `${a} × ${b} ＝ ${product}` : `${a}の段`;
    find("#result p").textContent = show ? `${a}こずつ、${b}つ分で${product}こ。` : "頭の中で答えてから、マスをタップ！";
    dots.hidden = !show;
    dots.replaceChildren();
    if (!show) {
      find("#hint").textContent = "もう一度おすと、またかくせるよ。";
      return;
    }
    // One row represents one group. The last group is highlighted.
    dots.style.setProperty("--columns", a);
    for (let i = 0; i < product; i++) {
      const dot = document.createElement("span");
      if (i >= product - a) dot.className = "last";
      dots.append(dot);
    }
    find("#hint").textContent = b === 1
      ? `${a}こが1つ分。どの段も、はじめの数はその段の数だよ。`
      : `${a} × ${b - 1} ＝ ${product - a} に、黄色の${a}こを足すと${product}だね。`;
  }

  function paint() {
    picker.value = String(a);
    oneButton.setAttribute("aria-pressed", String(single));
    allButton.setAttribute("aria-pressed", String(!single));
    hideButton.setAttribute("aria-pressed", String(hidden));
    hideButton.textContent = hidden ? "答えを見せる" : "答えをかくす";
    table.classList.toggle("single", single);
    table.setAttribute("aria-label", single ? `${a}の段` : "1の段から9の段までのかけ算");
    tip.hidden = single;
    rows.forEach((row, i) => {
      const active = i + 1 === a;
      row.classList.toggle("active", active);
      table.tHead.rows[0].cells[i + 1].classList.toggle("current", i + 1 === b && revealed);
      cells[i].forEach((cell, j) => {
        const selected = active && j + 1 === b && revealed;
        const covered = hidden && !selected;
        const button = cell.firstElementChild;
        // Keep the grid a single tab stop. Arrow keys move within the grid.
        button.tabIndex = active && j + 1 === b ? 0 : -1;
        button.classList.toggle("covered", covered);
        button.setAttribute("aria-pressed", String(selected));
        const equation = `${i + 1} × ${j + 1}`;
        button.setAttribute("aria-label", covered
          ? `${equation} の答えを見る`
          : `${equation} ＝ ${(i + 1) * (j + 1)}${hidden ? "、もう一度おすとかくす" : ""}`);
      });
    });
    game.href = `./?practice=kuku&table=${a}`;
    find("#pdfRow").href = `./assets/kuku-puzzle.pdf#page=${a}`;
    find("#pdfRow").textContent = `${a}の段のプリントを開く（PDF）`;
    game.textContent = `${a}の段で3問あそぶ`;
    explain();
  }

  cells.forEach((row, i) => row.forEach((cell, j) => {
    const button = document.createElement("button");
    button.type = "button";
    const expression = document.createElement("span");
    expression.className = "expression";
    expression.textContent = `${i + 1} × ${j + 1}`;
    const value = document.createElement("span");
    value.className = "product";
    value.textContent = cell.textContent;
    button.append(expression, value);
    cell.replaceChildren(button);
    button.addEventListener("click", () => {
      const repeat = a === i + 1 && b === j + 1;
      a = i + 1;
      b = j + 1;
      revealed = !(hidden && repeat && revealed);
      paint();
    });
    button.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const movements = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      if (!Object.hasOwn(movements, event.key)) return;
      event.preventDefault();
      const [dy, dx] = movements[event.key];
      const columns = single ? 3 : 9;
      if (j % columns + dx < 0 || j % columns + dx >= columns) return;
      const target = single ? cells[i][j + dx + dy * 3] : cells[i + dy]?.[j + dx];
      if (!target) return;
      table.querySelector('[tabindex="0"]').tabIndex = -1;
      target.firstElementChild.tabIndex = 0;
      target.firstElementChild.focus();
    });
  }));

  picker.addEventListener("change", () => {
    a = Number(picker.value);
    single = true;
    revealed = !hidden;
    paint();
  });
  oneButton.addEventListener("click", () => { single = true; paint(); });
  allButton.addEventListener("click", () => { single = false; paint(); });
  hideButton.addEventListener("click", () => {
    hidden = !hidden;
    revealed = !hidden;
    paint();
  });
  find("#print").addEventListener("click", () => window.print());
  find("#print").hidden = false;
  find(".tools").hidden = false;
  find("#instructions").hidden = false;
  paint();
})();
