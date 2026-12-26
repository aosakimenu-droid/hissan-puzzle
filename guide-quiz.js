// Keep each exercise usable as a question and a native answer disclosure without JS.
for (const quiz of document.querySelectorAll('[data-quiz]')) {
  const choices = quiz.querySelector('.quiz-choices');
  const feedback = quiz.querySelector('.quiz-feedback');
  const solution = quiz.querySelector('details p');
  const buttons = choices.querySelectorAll('button');

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const correct = button.textContent === quiz.dataset.quiz;
      for (const option of buttons) {
        option.setAttribute('aria-pressed', String(option === button));
      }
      quiz.dataset.state = correct ? 'correct' : 'retry';
      feedback.textContent = correct
        ? 'せいかい！ ' + solution.textContent
        : button.textContent + ' をえらんだね。' + button.dataset.hint;
      const list = quiz.closest('.question-grid');
      if (list) {
        const count = list.parentElement.querySelector('.quiz-progress');
        const solved = list.querySelectorAll('[data-state="correct"]').length;
        const total = list.querySelectorAll('[data-quiz]').length;
        count.textContent = solved === total
          ? total + '問ぜんぶできたよ！'
          : solved + ' / ' + total + '問できたよ';
      }
    });
  }
  choices.hidden = false;
}
