/* =============================================================================
   STATE
   ============================================================================= */
let session = null;   // { questions:[...shuffled], answers:[...], idx }
const el = id => document.getElementById(id);
let selectedDifficulty = "all";

/* =============================================================================
   SHUFFLE HELPERS — Fisher–Yates, re-run fresh on every test start
   ============================================================================= */
function shuffleArr(arr){
  const a = arr.slice();
  for(let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildShuffledQuestionSet(pool, count){
  const chosen = shuffleArr(pool).slice(0, count);
  return chosen.map(q => {
    const optionOrder = shuffleArr(q.options.map((opt, i) => i)); // shuffled original-indices
    const options = optionOrder.map(i => q.options[i]);
    const correct = optionOrder.indexOf(q.correct);
    return { ...q, options, correct };
  });
}

/* =============================================================================
   SETUP SCREEN — Subject -> Chapter -> Difficulty -> Count
   ============================================================================= */
function populateSubjectSelect(){
  const subjects = [...new Set(window.QUESTION_BANK.map(q => q.subject))];
  const sel = el('subjectSelect');
  sel.innerHTML = "";
  subjects.forEach(s => {
    const o = document.createElement('option');
    o.value = s; o.textContent = s;
    sel.appendChild(o);
  });
}

function populateChapterSelect(){
  const subject = el('subjectSelect').value;
  const chapters = [...new Set(window.QUESTION_BANK.filter(q => q.subject === subject).map(q => q.chapter))];
  const sel = el('chapterSelect');
  sel.innerHTML = "";
  const allOpt = document.createElement('option');
  allOpt.value = "__all__"; allOpt.textContent = `All chapters (${chapters.length})`;
  sel.appendChild(allOpt);
  chapters.forEach(c => {
    const o = document.createElement('option');
    o.value = c; o.textContent = c;
    sel.appendChild(o);
  });
}

function currentPool(){
  const subject = el('subjectSelect').value;
  const chapter = el('chapterSelect').value;
  return window.QUESTION_BANK.filter(q =>
    q.subject === subject &&
    (chapter === "__all__" || q.chapter === chapter) &&
    (selectedDifficulty === "all" || q.difficulty === selectedDifficulty)
  );
}

function renderDiffRow(){
  const subject = el('subjectSelect').value;
  const chapter = el('chapterSelect').value;
  const scoped = window.QUESTION_BANK.filter(q =>
    q.subject === subject && (chapter === "__all__" || q.chapter === chapter)
  );
  const counts = {
    all: scoped.length,
    easy: scoped.filter(q=>q.difficulty==='easy').length,
    medium: scoped.filter(q=>q.difficulty==='medium').length,
    hard: scoped.filter(q=>q.difficulty==='hard').length,
    numerical: scoped.filter(q=>q.difficulty==='numerical').length,
  };
  const labels = [["all","Mixed"],["easy","Easy"],["medium","Medium"],["hard","Hard"]];
  if(counts.numerical > 0) labels.push(["numerical","Numerical"]);
  el('diffRow').innerHTML = "";
  labels.forEach(([key,label]) => {
    const b = document.createElement('button');
    b.className = 'diff-btn' + (selectedDifficulty === key ? ' active' : '');
    b.innerHTML = `${label}<span class="count">${counts[key]} available</span>`;
    b.onclick = () => { selectedDifficulty = key; renderDiffRow(); syncSlider(); };
    el('diffRow').appendChild(b);
  });
}

function syncSlider(){
  const pool = currentPool();
  const max = Math.max(pool.length, 1);
  el('countSlider').max = max;
  if(parseInt(el('countSlider').value) > max) el('countSlider').value = max;
  el('countDisplay').textContent = el('countSlider').value;
  el('startBtn').disabled = pool.length === 0;
  el('stockNote').textContent = pool.length === 0
    ? "No questions available for this combination yet — try a different chapter or difficulty."
    : `${pool.length} question${pool.length===1?'':'s'} in the pool for this filter.`;
}

el('subjectSelect').addEventListener('change', () => { populateChapterSelect(); renderDiffRow(); syncSlider(); });
el('chapterSelect').addEventListener('change', () => { renderDiffRow(); syncSlider(); });
el('countSlider').addEventListener('input', () => { el('countDisplay').textContent = el('countSlider').value; });

el('startBtn').addEventListener('click', () => {
  const pool = currentPool();
  const count = parseInt(el('countSlider').value);
  if(pool.length === 0) return;
  session = {
    questions: buildShuffledQuestionSet(pool, count),
    answers: [],
    idx: 0
  };
  showScreen('quiz');
  renderQuestion();
});

/* =============================================================================
   QUIZ SCREEN — reveals correct/incorrect the instant an option is picked
   ============================================================================= */
function renderQuestion(){
  const q = session.questions[session.idx];
  el('qCounter').textContent = `Question ${session.idx+1} / ${session.questions.length}`;
  el('progressFill').style.width = `${((session.idx)/session.questions.length)*100}%`;
  el('qDiffPill').textContent = q.difficulty;
  el('qDiffPill').className = 'diff-pill ' + q.difficulty;
  el('qText').textContent = q.question;

  const wrap = el('optionsWrap');
  wrap.innerHTML = "";
  const letters = ['A','B','C','D'];
  const answered = session.answers[session.idx] !== undefined;

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    let cls = 'opt-btn';
    let tag = '';
    if(answered){
      if(i === q.correct){ cls += ' correct'; tag = '<span class="reveal-tag">✓ Correct</span>'; }
      else if(i === session.answers[session.idx]){ cls += ' incorrect'; tag = '<span class="reveal-tag">✗ Your answer</span>'; }
      btn.disabled = true;
    }
    btn.className = cls;
    btn.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>${tag}`;
    if(!answered){
      btn.onclick = () => { session.answers[session.idx] = i; renderQuestion(); };
    }
    wrap.appendChild(btn);
  });

  el('prevBtn').disabled = session.idx === 0;
  el('nextBtn').textContent = session.idx === session.questions.length - 1 ? 'Finish →' : 'Next →';
}

el('prevBtn').addEventListener('click', () => { if(session.idx>0){ session.idx--; renderQuestion(); } });
el('nextBtn').addEventListener('click', () => {
  if(session.idx < session.questions.length - 1){
    session.idx++;
    renderQuestion();
  }else{
    showResults();
  }
});

/* =============================================================================
   RESULTS SCREEN
   ============================================================================= */
function showResults(){
  const total = session.questions.length;
  let correctCount = 0;
  const letters = ['A','B','C','D'];
  const reviewList = el('reviewList');
  reviewList.innerHTML = "";

  session.questions.forEach((q, i) => {
    const given = session.answers[i];
    const isCorrect = given === q.correct;
    if(isCorrect) correctCount++;

    const item = document.createElement('div');
    item.className = 'review-item';
    let optsHtml = "";
    q.options.forEach((opt, oi) => {
      let cls = '';
      if(oi === q.correct) cls = 'correct';
      else if(oi === given) cls = 'wrong';
      if(cls) optsHtml += `<div class="review-opt ${cls}">${letters[oi]}. ${opt}${oi===q.correct?' ✓':''}${oi===given && oi!==q.correct?' ✗ your answer':''}</div>`;
    });
    item.innerHTML = `<div class="review-q">${i+1}. ${q.question}</div>${optsHtml}`;
    reviewList.appendChild(item);
  });

  const pct = Math.round((correctCount/total)*100);
  el('scorePct').textContent = pct + '%';
  el('scoreSummary').textContent = `${correctCount} out of ${total} correct`;
  el('scoreBreakdown').textContent = pct >= 80 ? "Strong result — you've got a solid grip on this material." :
    pct >= 50 ? "Decent attempt — review the highlighted answers below." :
    "Worth a re-read of the material before your next attempt.";

  showScreen('results');
}

el('retryBtn').addEventListener('click', () => { showScreen('setup'); syncSlider(); });

/* =============================================================================
   SCREEN SWITCHING
   ============================================================================= */
function showScreen(name){
  ['setup','quiz','results'].forEach(s => {
    el(s+'Screen').classList.toggle('hidden', s !== name);
  });
  window.scrollTo({top:0, behavior:'smooth'});
}

/* =============================================================================
   INIT
   ============================================================================= */
populateSubjectSelect();
populateChapterSelect();
renderDiffRow();
syncSlider();
