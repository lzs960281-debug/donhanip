/**
 * AI태식이네 첫 상용 웹·앱 미니게임 코어 엔진 (DOM 비의존 순수 로직)
 * 규격: game-seed-01-tax-quiz-spec.md · Fable v4.0 studio/core 규격
 */

export const GRADE_TABLE = Object.freeze([
  {
    grade: "S",
    minCorrect: 10,
    title: "절세 마스터",
    ctaLabel: "계산기 허브 열기 (9종)",
    ctaUrl: "https://donhanip.kr/tools/",
    badgeColor: "#14532d",
    summary: "2026~2027 개정 법령과 함정 3종까지 완벽히 꿰뚫으셨어요!",
  },
  {
    grade: "A",
    minCorrect: 8,
    title: "13월의 월급 수호자",
    ctaLabel: "30초 놓친 공제 진단하기",
    ctaUrl: "https://donhanip.kr/tools/tax-checkup/",
    badgeColor: "#1f5a96",
    summary: "핵심 공제는 꽉 잡으셨어요. 남은 세목 1~2개만 진단기로 점검해 보세요.",
  },
  {
    grade: "B",
    minCorrect: 6,
    title: "환급금 100만 주의보",
    ctaLabel: "월세·5년 경정청구 계산기 열기",
    ctaUrl: "https://donhanip.kr/tools/monthly-rent-tax-credit-calculator/",
    badgeColor: "#7a2f5e",
    summary: "헷갈리기 쉬운 개정 경계에서 환급금이 새고 있을 가능성이 큽니다.",
  },
  {
    grade: "C",
    minCorrect: 4,
    title: "세금 기부천사",
    ctaLabel: "연금·IRP 세액공제 계산하기",
    ctaUrl: "https://donhanip.kr/tools/irp-tax-calculator/",
    badgeColor: "#8a4a14",
    summary: "놓친 공제가 여럿 보여요. 연말 마감 전 계산기로 바로 확인해 보세요.",
  },
  {
    grade: "D",
    minCorrect: 0,
    title: "지금 30초 진단 필수",
    ctaLabel: "무료 체크북·진단 보기",
    ctaUrl: "https://donhanip.kr/ebook/",
    badgeColor: "#9c3b24",
    summary: "세법 개정 포인트를 몰라 세금을 더 내기 쉬운 상태예요. 기초부터 챙겨요!",
  },
]);

/**
 * Fisher-Yates 기반 라운드 문제 추출.
 * 전체 모드(all)에서 10문항 추출 시 킬러 문항이 최소 1개 이상 포함되도록 보장 가능.
 */
export function shuffleRound(questions, count = 10, rng = Math.random, ensureKiller = true) {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const pool = [...questions];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const targetSize = Math.min(Math.max(1, Number(count) || 10), pool.length);
  const picked = pool.slice(0, targetSize);

  if (ensureKiller && !picked.some((q) => q.is_killer)) {
    const standbyKiller = pool.slice(targetSize).find((q) => q.is_killer);
    if (standbyKiller && picked.length > 0) {
      picked[picked.length - 1] = standbyKiller;
    }
  }
  return picked;
}

/**
 * 문항별 득점 규칙:
 * - 정답: 기본 100점 + 연속 콤보 보너스 (2연속부터 +20 × (streak - 1))
 * - 오답/시간초과: 0점, 콤보 0 초기화
 */
export function scoreAnswer({ currentStreak = 0, isCorrect = false, isTimeout = false } = {}) {
  if (!isCorrect || isTimeout) {
    return {
      points: 0,
      basePoints: 0,
      comboBonus: 0,
      nextStreak: 0,
    };
  }
  const nextStreak = Math.max(0, Number(currentStreak) || 0) + 1;
  const basePoints = 100;
  const comboBonus = nextStreak >= 2 ? 20 * (nextStreak - 1) : 0;
  return {
    points: basePoints + comboBonus,
    basePoints,
    comboBonus,
    nextStreak,
  };
}

/**
 * 10문항 기준 S~D 등급 산정. (부분 라운드/주제별 연습은 10문항 환산 비율 적용)
 */
export function getGrade(correctCount, totalCount = 10) {
  const safeTotal = Math.max(1, Number(totalCount) || 10);
  const normalized10 =
    safeTotal === 10 ? correctCount : Math.floor((correctCount / safeTotal) * 10);
  for (const row of GRADE_TABLE) {
    if (normalized10 >= row.minCorrect) {
      return row;
    }
  }
  return GRADE_TABLE[GRADE_TABLE.length - 1];
}

/**
 * 라운드 최종 결과 집계 (시간 보너스 = 남은 초 * 5점, 단 모든 문항 응답/완료 시 적용)
 */
export function computeFinalResult({
  answers = [],
  timeLeftSec = 0,
  applyTimeBonus = true,
} = {}) {
  const totalCount = answers.length;
  let answerScore = 0;
  let correctCount = 0;
  let maxStreak = 0;
  let streak = 0;
  const wrongItems = [];

  for (const ans of answers) {
    if (ans.isCorrect) {
      correctCount += 1;
      streak += 1;
      if (streak > maxStreak) maxStreak = streak;
    } else {
      streak = 0;
      if (ans.question) wrongItems.push(ans.question);
    }
    answerScore += Number(ans.points) || 0;
  }

  const clampedTimeLeft = Math.max(0, Math.floor(Number(timeLeftSec) || 0));
  const timeBonus = applyTimeBonus && totalCount > 0 && correctCount > 0 ? clampedTimeLeft * 5 : 0;
  const totalScore = answerScore + timeBonus;
  const gradeInfo = getGrade(correctCount, Math.max(1, totalCount));
  const topMissed = pickTopMissedQuestion(wrongItems);

  return {
    totalCount,
    correctCount,
    wrongCount: totalCount - correctCount,
    answerScore,
    timeBonus,
    timeLeftSec: clampedTimeLeft,
    totalScore,
    maxStreak,
    gradeInfo,
    wrongItems,
    topMissed,
  };
}

/**
 * 공유 카드에 담을 "내가 놓칠 뻔한 절세 항목 TOP 1" 선정 (킬러 문항 우선).
 */
export function pickTopMissedQuestion(wrongItems = []) {
  if (!Array.isArray(wrongItems) || wrongItems.length === 0) {
    return null;
  }
  const killer = wrongItems.find((q) => q && q.is_killer);
  return killer || wrongItems[0];
}

/**
 * Fable v4.0 수익화 정책 검증: 앱 웹뷰 내 애드센스 차단, 자체 클릭 유도 차단, 외부 결제 차단.
 */
export function checkMonetizationPolicy(platform, policy) {
  if (!policy || typeof policy !== "object") {
    return { allowed: false, reason: "POLICY_MISSING" };
  }
  const p = policy[platform];
  const allRule = policy.all || {};
  if (!p) {
    return { allowed: false, reason: `UNKNOWN_PLATFORM:${platform}` };
  }
  if (!allRule.no_self_click_prompt || allRule.digital_goods_external_payment !== false) {
    return { allowed: false, reason: "UNSAFE_GLOBAL_POLICY" };
  }
  if ((platform === "android" || platform === "ios") && p.ads === "adsense") {
    return { allowed: false, reason: "ADSENSE_IN_APP_WEBVIEW_FORBIDDEN" };
  }
  if (platform === "ios" && !p.att_prompt_required) {
    return { allowed: false, reason: "IOS_ATT_REQUIRED" };
  }
  if (platform === "android" && p.ads === "admob" && p.rewarded_only_on_user_tap !== true) {
    return { allowed: false, reason: "REWARDED_MUST_REQUIRE_TAP" };
  }
  return {
    allowed: true,
    ads: p.ads,
    iap: p.iap,
    minAge: Number(allRule.min_age) || 14,
  };
}

/**
 * 퀴즈 뱅크 JSON 구조 및 URL 안전성 검증.
 */
export function validateQuestionBank(bank) {
  const errors = [];
  if (!bank || bank.schema !== "taesik.tax_quiz.v1") {
    errors.push("INVALID_SCHEMA");
  }
  if (!Array.isArray(bank?.questions) || bank.questions.length < 20) {
    errors.push("QUESTIONS_UNDER_20");
    return errors;
  }
  const seenIds = new Set();
  for (const q of bank.questions) {
    if (!q.id || seenIds.has(q.id)) errors.push(`DUPLICATE_OR_MISSING_ID:${q?.id}`);
    seenIds.add(q.id);
    if (!q.prompt || !q.explanation || !q.statute) errors.push(`EMPTY_TEXT:${q?.id}`);
    if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 3) {
      errors.push(`INVALID_CHOICES:${q?.id}`);
    } else if (
      typeof q.answer_idx !== "number" ||
      q.answer_idx < 0 ||
      q.answer_idx >= q.choices.length
    ) {
      errors.push(`INVALID_ANSWER_IDX:${q?.id}`);
    }
    if (typeof q.tool_url !== "string" || !q.tool_url.startsWith("https://donhanip.kr/tools/")) {
      errors.push(`INVALID_TOOL_URL:${q?.id}`);
    }
  }
  return errors;
}

export function buildWrongNoteEntry(question, timestampIso = new Date().toISOString()) {
  return {
    id: question.id,
    category: question.category,
    prompt: question.prompt,
    answerText: question.choices[question.answer_idx],
    explanation: question.explanation,
    statute: question.statute,
    tool_label: question.tool_label,
    tool_url: question.tool_url,
    saved_at: timestampIso,
  };
}
