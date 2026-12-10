import {
  shuffleRound,
  scoreAnswer,
  computeFinalResult,
  checkMonetizationPolicy,
  buildWrongNoteEntry,
} from "./core/quiz_engine.js";

const STORAGE_BEST_KEY = "taesik_tax_quiz_best_v1";
const STORAGE_WRONG_KEY = "taesik_tax_quiz_wrong_v1";

const el = (id) => document.getElementById(id);

const ui = {
  bestScore: el("best-score"),
  wrongCount: el("wrong-count"),
  wrongBtnCount: el("wrong-btn-count"),
  policyBadge: el("policy-badge"),
  viewStart: el("view-start"),
  viewQuiz: el("view-quiz"),
  viewResult: el("view-result"),
  btnStartChallenge: el("btn-start-challenge"),
  btnStartWrong: el("btn-start-wrong"),
  catChips: el("cat-chips"),
  hudStep: el("hud-step"),
  hudCat: el("hud-cat"),
  hudKiller: el("hud-killer"),
  hudCombo: el("hud-combo"),
  hudScore: el("hud-score"),
  hudTimer: el("hud-timer"),
  pbarFill: el("pbar-fill"),
  quizPrompt: el("quiz-prompt"),
  choicesBox: el("choices-box"),
  feedbackBox: el("feedback-box"),
  fbVerdict: el("fb-verdict"),
  fbPoints: el("fb-points"),
  fbExp: el("fb-exp"),
  fbStatute: el("fb-statute"),
  fbTool: el("fb-tool"),
  btnNext: el("btn-next"),
  resGradeBadge: el("res-grade-badge"),
  resGradeTitle: el("res-grade-title"),
  resSummary: el("res-summary"),
  resScore: el("res-score"),
  resCorrect: el("res-correct"),
  resStreak: el("res-streak"),
  resTimeBonus: el("res-time-bonus"),
  resCtaDesc: el("res-cta-desc"),
  resCtaLink: el("res-cta-link"),
  shareCanvas: el("share-canvas"),
  btnDownloadCard: el("btn-download-card"),
  btnNativeShare: el("btn-native-share"),
  shareStatus: el("share-status"),
  resWrongSection: el("res-wrong-section"),
  resWrongList: el("res-wrong-list"),
  btnRetry: el("btn-retry"),
  btnHome: el("btn-home"),
};

const state = {
  bank: null,
  policy: null,
  mode: "challenge", // "challenge" | "category" | "wrong"
  categoryFilter: null,
  roundQuestions: [],
  idx: 0,
  streak: 0,
  score: 0,
  answers: [],
  timeLeft: 60,
  timerId: null,
  answeredCurrent: false,
  lastResult: null,
};

function safeReadStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간 제한 시 조용히 무시
  }
}

function loadWrongNotes() {
  const list = safeReadStorage(STORAGE_WRONG_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveWrongNote(question) {
  const notes = loadWrongNotes().filter((n) => n.id !== question.id);
  notes.unshift(buildWrongNoteEntry(question));
  safeWriteStorage(STORAGE_WRONG_KEY, notes.slice(0, 30));
  refreshTopStats();
}

function removeWrongNote(questionId) {
  const notes = loadWrongNotes().filter((n) => n.id !== questionId);
  safeWriteStorage(STORAGE_WRONG_KEY, notes);
  refreshTopStats();
}

function loadBestScore() {
  const n = Number(safeReadStorage(STORAGE_BEST_KEY, 0));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function updateBestScoreIfHigher(score) {
  const cur = loadBestScore();
  if (score > cur) {
    safeWriteStorage(STORAGE_BEST_KEY, score);
  }
  refreshTopStats();
}

function refreshTopStats() {
  const best = loadBestScore();
  const wrongLen = loadWrongNotes().length;
  ui.bestScore.textContent = `${best.toLocaleString("ko-KR")}점`;
  ui.wrongCount.textContent = `${wrongLen}건`;
  ui.wrongBtnCount.textContent = String(wrongLen);
  ui.btnStartWrong.disabled = wrongLen === 0;
}

function showView(name) {
  ui.viewStart.hidden = name !== "start";
  ui.viewQuiz.hidden = name !== "quiz";
  ui.viewResult.hidden = name !== "result";
}

function stopTimer() {
  if (state.timerId !== null) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  ui.hudTimer.hidden = false;
  ui.hudTimer.classList.remove("warn");
  ui.hudTimer.textContent = `${state.timeLeft}초`;
  state.timerId = window.setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 10) {
      ui.hudTimer.classList.add("warn");
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      ui.hudTimer.textContent = "0초";
      stopTimer();
      handleTimeExpired();
      return;
    }
    ui.hudTimer.textContent = `${state.timeLeft}초`;
  }, 1000);
}

function handleTimeExpired() {
  if (!state.answeredCurrent && state.idx < state.roundQuestions.length) {
    for (let i = state.idx; i < state.roundQuestions.length; i += 1) {
      const q = state.roundQuestions[i];
      state.answers.push({ question: q, isCorrect: false, points: 0, chosenIdx: -1 });
      saveWrongNote(q);
    }
  } else {
    for (let i = state.idx + 1; i < state.roundQuestions.length; i += 1) {
      const q = state.roundQuestions[i];
      state.answers.push({ question: q, isCorrect: false, points: 0, chosenIdx: -1 });
      saveWrongNote(q);
    }
  }
  finishRound(true);
}

function startGame(mode, categoryFilter = null) {
  if (!state.bank || !Array.isArray(state.bank.questions)) return;
  stopTimer();
  state.mode = mode;
  state.categoryFilter = categoryFilter;
  state.idx = 0;
  state.streak = 0;
  state.score = 0;
  state.answers = [];
  state.answeredCurrent = false;
  state.timeLeft = Number(state.bank.time_limit_sec) || 60;

  if (mode === "challenge") {
    state.roundQuestions = shuffleRound(
      state.bank.questions,
      Number(state.bank.round_size) || 10,
      Math.random,
      true
    );
    startTimer();
  } else if (mode === "category" && categoryFilter) {
    const filtered = state.bank.questions.filter((q) => q.category === categoryFilter);
    state.roundQuestions = shuffleRound(filtered, filtered.length, Math.random, false);
    ui.hudTimer.hidden = true;
  } else if (mode === "wrong") {
    const wrongIds = new Set(loadWrongNotes().map((n) => n.id));
    const filtered = state.bank.questions.filter((q) => wrongIds.has(q.id));
    state.roundQuestions = shuffleRound(filtered, filtered.length, Math.random, false);
    ui.hudTimer.hidden = true;
  }

  if (state.roundQuestions.length === 0) {
    showView("start");
    return;
  }

  showView("quiz");
  renderQuestion();
}

function renderQuestion() {
  const total = state.roundQuestions.length;
  const q = state.roundQuestions[state.idx];
  state.answeredCurrent = false;

  ui.hudStep.textContent = `${state.idx + 1} / ${total}`;
  ui.hudCat.textContent = q.category;
  ui.hudKiller.hidden = !q.is_killer;
  ui.hudScore.textContent = `${state.score.toLocaleString("ko-KR")}점`;
  if (state.streak >= 2) {
    ui.hudCombo.hidden = false;
    ui.hudCombo.textContent = `${state.streak}연속 콤보`;
  } else {
    ui.hudCombo.hidden = true;
  }

  const pct = Math.round(((state.idx + 1) / total) * 100);
  ui.pbarFill.style.width = `${pct}%`;
  ui.quizPrompt.textContent = q.prompt;

  ui.feedbackBox.hidden = true;
  ui.feedbackBox.classList.remove("is-wrong");

  const buttons = q.choices.map((label, cIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.dataset.idx = String(cIdx);

    const badge = document.createElement("span");
    badge.className = "idx";
    badge.textContent = String(cIdx + 1);

    const text = document.createElement("span");
    text.textContent = label;

    btn.appendChild(badge);
    btn.appendChild(text);
    btn.addEventListener("click", () => handleChoice(cIdx));
    return btn;
  });

  ui.choicesBox.replaceChildren(...buttons);
}

function handleChoice(chosenIdx) {
  if (state.answeredCurrent) return;
  state.answeredCurrent = true;
  const q = state.roundQuestions[state.idx];
  const isCorrect = chosenIdx === q.answer_idx;
  const scored = scoreAnswer({
    currentStreak: state.streak,
    isCorrect,
    isTimeout: false,
  });

  state.streak = scored.nextStreak;
  state.score += scored.points;
  state.answers.push({
    question: q,
    isCorrect,
    points: scored.points,
    chosenIdx,
  });

  if (isCorrect) {
    removeWrongNote(q.id);
  } else {
    saveWrongNote(q);
  }

  ui.hudScore.textContent = `${state.score.toLocaleString("ko-KR")}점`;
  if (state.streak >= 2) {
    ui.hudCombo.hidden = false;
    ui.hudCombo.textContent = `${state.streak}연속 콤보`;
  } else {
    ui.hudCombo.hidden = true;
  }

  const choiceButtons = ui.choicesBox.querySelectorAll("button.choice-btn");
  choiceButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answer_idx) {
      btn.classList.add("correct");
    } else if (idx === chosenIdx && !isCorrect) {
      btn.classList.add("wrong");
    }
  });

  ui.feedbackBox.hidden = false;
  if (isCorrect) {
    ui.feedbackBox.classList.remove("is-wrong");
    ui.fbVerdict.textContent =
      scored.comboBonus > 0 ? `정답! (${state.streak}연속 콤보)` : "정답입니다!";
    ui.fbPoints.textContent = `+${scored.points}점`;
  } else {
    ui.feedbackBox.classList.add("is-wrong");
    ui.fbVerdict.textContent = `아쉬워요 · 정답: ${q.choices[q.answer_idx]}`;
    ui.fbPoints.textContent = "+0점 (콤보 초기화)";
  }

  ui.fbExp.textContent = q.explanation;
  ui.fbStatute.textContent = `근거: ${q.statute}`;
  ui.fbTool.textContent = `${q.tool_label} 열기 →`;
  ui.fbTool.href = q.tool_url;

  const isLast = state.idx >= state.roundQuestions.length - 1;
  ui.btnNext.textContent = isLast ? "결과 및 성적표 카드 보기 →" : "다음 문제 →";
  ui.btnNext.focus();
}

function advanceRound() {
  if (state.idx >= state.roundQuestions.length - 1) {
    finishRound(false);
    return;
  }
  state.idx += 1;
  renderQuestion();
}

function finishRound(timedOut) {
  stopTimer();
  const isChallenge = state.mode === "challenge";
  const result = computeFinalResult({
    answers: state.answers,
    timeLeftSec: isChallenge && !timedOut ? state.timeLeft : 0,
    applyTimeBonus: isChallenge && !timedOut,
  });
  state.lastResult = result;
  if (isChallenge) {
    updateBestScoreIfHigher(result.totalScore);
  }

  const g = result.gradeInfo;
  ui.resGradeBadge.textContent = `${g.grade}등급`;
  ui.resGradeBadge.style.background = g.badgeColor;
  ui.resGradeTitle.textContent = g.title;
  ui.resSummary.textContent = timedOut
    ? `제한시간 종료! ${g.summary}`
    : g.summary;

  ui.resScore.textContent = `${result.totalScore.toLocaleString("ko-KR")}점`;
  ui.resCorrect.textContent = `${result.correctCount} / ${result.totalCount}`;
  ui.resStreak.textContent = `${result.maxStreak}연속`;
  ui.resTimeBonus.textContent = `+${result.timeBonus}점`;

  ui.resCtaDesc.textContent = `${g.grade}등급 추천: ${g.ctaLabel}`;
  ui.resCtaLink.textContent = g.ctaLabel;
  ui.resCtaLink.href = g.ctaUrl;

  if (result.wrongItems.length > 0) {
    ui.resWrongSection.hidden = false;
    const nodes = result.wrongItems.map((q) => {
      const li = document.createElement("li");
      li.className = "wrong-item";

      const top = document.createElement("div");
      top.className = "wrong-item-top";
      const catSpan = document.createElement("strong");
      catSpan.textContent = `[${q.category}] ${q.statute}`;
      const link = document.createElement("a");
      link.className = "fb-tool";
      link.href = q.tool_url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = `${q.tool_label} →`;
      top.appendChild(catSpan);
      top.appendChild(link);

      const qDiv = document.createElement("div");
      qDiv.className = "wrong-item-q";
      qDiv.textContent = q.prompt;

      const aDiv = document.createElement("div");
      aDiv.className = "wrong-item-a";
      aDiv.textContent = `정답: ${q.choices[q.answer_idx]} — ${q.explanation}`;

      li.appendChild(top);
      li.appendChild(qDiv);
      li.appendChild(aDiv);
      return li;
    });
    ui.resWrongList.replaceChildren(...nodes);
  } else {
    ui.resWrongSection.hidden = true;
    ui.resWrongList.replaceChildren();
  }

  ui.shareStatus.textContent = "";
  ui.btnNativeShare.hidden = typeof navigator.share !== "function";
  drawShareCard(result);
  showView("result");
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const chars = Array.from(String(text || ""));
  const lines = [];
  let current = "";
  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current.trim());
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = next;
    }
  }
  if (lines.length < maxLines && current.trim()) {
    lines.push(current.trim());
  } else if (lines.length === maxLines && current.trim()) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + "…";
  }
  return lines;
}

function drawShareCard(result) {
  const canvas = ui.shareCanvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const fontFam = '"Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
  const text = (str, x, y, fontSpec, color, align = "left", maxW = undefined) => {
    ctx.fillStyle = color;
    ctx.font = `${fontSpec} ${fontFam}`;
    ctx.textAlign = align;
    if (maxW) ctx.fillText(str, x, y, maxW);
    else ctx.fillText(str, x, y);
  };

  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
  bgGrad.addColorStop(0, "#0e2438");
  bgGrad.addColorStop(0.55, "#143752");
  bgGrad.addColorStop(1, "#0b1d2e");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1080);

  drawRoundedRect(ctx, 64, 62, 420, 54, 27);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.fill();
  text("돈 한입 · AI태식이네 절세 퀴즈", 92, 98, "700 24px", "#ffd54a");
  text("2026~2027 현행 법령", 1016, 98, "600 22px", "rgba(255,255,255,.78)", "right");

  const g = result.gradeInfo;
  drawRoundedRect(ctx, 64, 152, 420, 62, 31);
  ctx.fillStyle = g.badgeColor;
  ctx.fill();
  text(`${g.grade}등급 · ${g.title}`, 274, 193, "800 28px", "#ffffff", "center", 390);

  text(`${result.totalScore.toLocaleString("ko-KR")}점`, 64, 314, "800 94px", "#6ef2d6");
  text(
    `정답 ${result.correctCount}/${result.totalCount} · 최대 ${result.maxStreak}연속 콤보 · 보너스 +${result.timeBonus}점`,
    64,
    366,
    "600 26px",
    "rgba(255,255,255,.88)",
    "left",
    952
  );

  drawRoundedRect(ctx, 64, 412, 952, 468, 28);
  ctx.fillStyle = "rgba(255,255,255,.97)";
  ctx.fill();

  if (result.topMissed) {
    const q = result.topMissed;
    text("내가 놓칠 뻔한 절세 항목 TOP 1", 108, 474, "800 26px", "#7a2f5e");
    text(q.statute, 972, 474, "700 22px", "#52606d", "right", 360);

    ctx.font = `700 30px ${fontFam}`;
    const qLines = wrapTextLines(ctx, q.prompt, 860, 3);
    qLines.forEach((ln, idx) => {
      text(ln, 108, 530 + idx * 42, "700 30px", "#1d2330");
    });

    drawRoundedRect(ctx, 104, 658, 872, 184, 18);
    ctx.fillStyle = "#eef5fb";
    ctx.fill();
    text(`핵심 정답: ${q.choices[q.answer_idx]}`, 132, 704, "800 24px", "#0b6b6b", "left", 816);
    ctx.font = `500 23px ${fontFam}`;
    const eLines = wrapTextLines(ctx, q.explanation, 816, 3);
    eLines.forEach((ln, idx) => {
      text(ln, 132, 746 + idx * 34, "500 23px", "#1d2330");
    });
  } else {
    text("2026~2027 개정 함정까지 완벽 방어!", 108, 484, "800 32px", "#14532d");
    text(
      "이제 돈 한입 무료 계산기 9종으로 내 실제 환급액을 1원 오차 없이 확인하세요.",
      108,
      542,
      "600 25px",
      "#334155",
      "left",
      860
    );
    const items = [
      ["연금저축·IRP 세액공제", "연 900만 한도 · 최대 148만 5,000원"],
      ["월세 세액공제·5년 경정", "2026 확대 1,000만 · 지방세 포함 187만"],
      ["2027 자동차세 1월 연납", "공제 5% (334일/365일) · 실효 약 4.58%"],
    ];
    items.forEach(([k, v], idx) => {
      const y = 610 + idx * 82;
      drawRoundedRect(ctx, 108, y - 34, 864, 64, 14);
      ctx.fillStyle = "#eef5fb";
      ctx.fill();
      text(k, 132, y + 6, "700 24px", "#14284b");
      text(v, 948, y + 6, "600 22px", "#0b6b6b", "right");
    });
  }

  text("donhanip.kr/tools/", 64, 954, "700 26px", "#ffd54a");
  text(
    "무료 플레이 · 로그인/개인정보 수집 0건 · 단순 참고용",
    64,
    996,
    "500 21px",
    "rgba(255,255,255,.72)"
  );
}

function setupCategoryChips(questions) {
  const counts = new Map();
  for (const q of questions) {
    counts.set(q.category, (counts.get(q.category) || 0) + 1);
  }
  const chips = Array.from(counts.entries()).map(([cat, cnt]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = `${cat} (${cnt})`;
    btn.addEventListener("click", () => startGame("category", cat));
    return btn;
  });
  ui.catChips.replaceChildren(...chips);
}

function bindEvents() {
  ui.btnStartChallenge.addEventListener("click", () => startGame("challenge"));
  ui.btnStartWrong.addEventListener("click", () => startGame("wrong"));
  ui.btnNext.addEventListener("click", advanceRound);
  ui.btnRetry.addEventListener("click", () => startGame(state.mode, state.categoryFilter));
  ui.btnHome.addEventListener("click", () => {
    stopTimer();
    refreshTopStats();
    showView("start");
  });

  ui.btnDownloadCard.addEventListener("click", () => {
    ui.shareCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `donhanip-tax-quiz-${state.lastResult?.gradeInfo?.grade || "S"}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      ui.shareStatus.textContent = "1080×1080 성적표 카드를 저장했어요!";
    }, "image/png");
  });

  ui.btnNativeShare.addEventListener("click", () => {
    ui.shareCanvas.toBlob(async (blob) => {
      if (!blob || !navigator.share) return;
      const g = state.lastResult?.gradeInfo;
      const title = `돈 한입 절세 퀴즈 결과: ${g?.grade || ""}등급 (${state.lastResult?.totalScore || 0}점)`;
      try {
        const file = new File([blob], "donhanip-tax-quiz-result.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, url: "https://donhanip.kr/tools/", files: [file] });
        } else {
          await navigator.share({ title, url: "https://donhanip.kr/tools/" });
        }
        ui.shareStatus.textContent = "공유창을 열었습니다.";
      } catch {
        ui.shareStatus.textContent = "공유가 취소되었습니다.";
      }
    }, "image/png");
  });

  document.addEventListener("keydown", (evt) => {
    if (ui.viewQuiz.hidden) return;
    if (!state.answeredCurrent && ["1", "2", "3"].includes(evt.key)) {
      const idx = Number(evt.key) - 1;
      const q = state.roundQuestions[state.idx];
      if (q && idx >= 0 && idx < q.choices.length) {
        handleChoice(idx);
      }
    } else if (state.answeredCurrent && (evt.key === "Enter" || evt.key === " ")) {
      evt.preventDefault();
      advanceRound();
    }
  });
}

async function init() {
  bindEvents();
  refreshTopStats();

  const [bankRes, policyRes] = await Promise.all([
    fetch("./data/questions_2026.json"),
    fetch("./data/monetization.json"),
  ]);
  state.bank = await bankRes.json();
  state.policy = await policyRes.json();

  const policyCheck = checkMonetizationPolicy("web", state.policy);
  if (policyCheck.allowed) {
    ui.policyBadge.textContent = `무료 · 오프라인 100% · 만 ${policyCheck.minAge}세+`;
  }

  setupCategoryChips(state.bank.questions);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // 로컬 file:// 등 비지원 환경 무시
    });
  }
}

init().catch((err) => {
  ui.quizPrompt.textContent = `퀴즈 데이터를 불러오지 못했습니다: ${String(err?.message || err)}`;
});
