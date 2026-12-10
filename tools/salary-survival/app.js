(() => {
  "use strict";

  const STORAGE_BEST_KEY = "taesik_salary_30d_best_v1";
  const STORAGE_SOUND_KEY = "taesik_salary_30d_sound_v1";
  const TOTAL_DAYS = 30;
  const WEEKDAYS = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];
  const SVG_NS = "http://www.w3.org/2000/svg";

  /* ------------------------------------------------------------------
   * 1. 세후 월급 프리셋 3종
   * ------------------------------------------------------------------ */
  const PRESETS = {
    rookie: {
      id: "rookie",
      name: "사회초년생",
      salaryLabel: "세후 220만",
      netSalary: 2200000,
      fixedCost: 700000,
      startCash: 1500000,
      dailyBase: 12000,
      spendScale: 0.9,
      annualBand: "총급여 약 3,000만 구간 (월세 17% · 연금 15% 세액공제)",
      fixedNote: "세후 220만 중 월세·통신 70만 선차감 · 일일 기본 식비·교통 -₩12,000",
    },
    standard: {
      id: "standard",
      name: "평균 직장인",
      salaryLabel: "세후 260만",
      netSalary: 2600000,
      fixedCost: 800000,
      startCash: 1800000,
      dailyBase: 15000,
      spendScale: 1.0,
      annualBand: "총급여 약 3,600만 구간 (월세 17% · 연금 15% 세액공제)",
      fixedNote: "세후 260만 중 월세·통신·구독 80만 선차감 · 일일 기본 식비·교통 -₩15,000",
    },
    manager: {
      id: "manager",
      name: "대리·과장",
      salaryLabel: "세후 350만",
      netSalary: 3500000,
      fixedCost: 1450000,
      startCash: 2050000,
      dailyBase: 18000,
      spendScale: 1.18,
      annualBand: "총급여 약 5,100만 구간 (5,500만 이하 공제율 경계선)",
      fixedNote: "세후 350만 중 주거·대출·차량 145만 선차감 · 일일 기본 생활비 -₩18,000",
    },
  };

  /* ------------------------------------------------------------------
   * 2. 돈 한입 라이브 계산기·퀴즈 퍼널 카탈로그 (전원 라이브 검증 URL)
   * ------------------------------------------------------------------ */
  const FUNNEL_TOOLS = {
    yearEnd: {
      id: "yearEnd",
      tag: "2026 연말정산 통합",
      title: "2026 연말정산 환급액 시뮬레이터",
      desc: "신용·체크 25% 기준과 표준세액공제 13만 원 자동 유리 비교까지 1원 오차 계산",
      url: "https://donhanip.kr/tools/year-end-tax-simulator/",
    },
    rent: {
      id: "rent",
      tag: "최대 187만 원 · 5년 경정",
      title: "월세 세액공제 · 5년 경정청구 계산기",
      desc: "집주인 동의 없이 돌려받는 월세 환급액과 2021년 귀속 마감(2027-03-10) 확인",
      url: "https://donhanip.kr/tools/monthly-rent-tax-credit-calculator/",
    },
    quiz: {
      id: "quiz",
      tag: "60초 실력 검증",
      title: "돈 한입 60초 절세 퀴즈 챌린지",
      desc: "2026 개정 함정 3종까지 10문항 콤보로 점검하고 1080×1080 성적표 저장",
      url: "https://donhanip.kr/tools/tax-quiz/",
    },
    irp: {
      id: "irp",
      tag: "연 900만 한도 · 12/31 마감",
      title: "IRP · 연금저축 세액공제 한도 계산기",
      desc: "총급여별 16.5% / 13.2% 환급액과 ISA 만기 60일 전환 추가공제 확인",
      url: "https://donhanip.kr/tools/irp-tax-calculator/",
    },
    car: {
      id: "car",
      tag: "1월 연납 실효 약 4.58%",
      title: "2027 자동차세 연납 할인 계산기",
      desc: "1월 정기 연납 공제 5%(334/365일) 절감액과 3% 납부지연가산세 주의 확인",
      url: "https://donhanip.kr/tools/car-tax-annual-calculator/",
    },
    checkup: {
      id: "checkup",
      tag: "고향사랑기부제 44% 신설",
      title: "30초 세금 놓친 공제 진단기",
      desc: "고향사랑기부 20만 원(공제 14.4만+답례품 6만) 등 놓치기 쉬운 공제 30초 점검",
      url: "https://donhanip.kr/tools/tax-checkup/",
    },
    freelancer: {
      id: "freelancer",
      tag: "3.3% 원천징수 역산",
      title: "프리랜서 3.3% 환급 계산기",
      desc: "부업·원고료 실수령액(÷0.967) 기준 5월 종소세 세전 수입과 예상 환급 점검",
      url: "https://donhanip.kr/tools/freelancer-33-refund-calculator/",
    },
  };

  /* ------------------------------------------------------------------
   * 3. 30종 현실 공감 + 2026 세법 정밀 시나리오 (중복 0건!)
   *    anchorDay 지정 시 해당 날짜 고정, 나머지는 매 판 셔플 배치
   * ------------------------------------------------------------------ */
  const SCENARIOS = [
    {
      id: "rent_docs",
      anchorDay: 1,
      category: "월세 · 2026 세법",
      isTax: true,
      icon: "home",
      toolKey: "rent",
      title: "월급날 첫 출금! 월세 서류 챙길까?",
      subtitle: "통장 스쳐간 월세, 연말정산에서 되찾을 기회",
      body: "월세가 깔끔하게 빠져나갔습니다. 임대차계약서·등본·이체내역 3종을 지금 폴더에 모아두면 내년 연말정산 월세 세액공제가 한 번에 끝납니다.",
      left: {
        label: "지금 10분 투자해 3종 서류 정리",
        hint: "지출 ₩0 · 절세력 대폭 상승",
        cash: 0,
        mental: -4,
        tax: 16,
        refundBonus: 180000,
        badge: "절세 선제 방어",
        outcome: "클라우드 폴더에 계약서·등본·이체내역을 딱 저장했습니다! 연말정산 스트레스 절반 삭제.",
        fact: "조특법 제95조의2: 무주택·총급여 8,000만 이하 연 1,000만 한도, 5,500만↓ 17%(지방세 포함 18.7%)·초과 15%(16.5%) 공제. 집주인 동의 불필요!",
        savedTaxTag: "rent",
      },
      right: {
        label: "귀찮은데 연말에 몰아서 하지 뭐",
        hint: "멘탈 소폭 회복 · 절세 기회 보류",
        cash: 0,
        mental: 4,
        tax: -6,
        refundBonus: 0,
        badge: "미루기 선택",
        outcome: "일단 퇴근 후 침대로 직행했습니다. 다만 1년 뒤 이체내역 찾느라 고생할 확률 급상승!",
        fact: "전입신고일 이후 실제 지급한 월세만 공제 대상이며, 계약서와 별도인 공용관리비는 제외됩니다.",
        missedTaxTag: "rent",
      },
    },
    {
      id: "wedding_invite",
      category: "경조사",
      isTax: false,
      icon: "envelope",
      toolKey: "yearEnd",
      title: "주말 친한 동기 청첩장 날아옴",
      subtitle: "요즘 식장 축의금 국룰, 10만 원의 무게",
      body: "평소 밥도 자주 먹던 입사 동기의 청첩장이 도착했습니다. 식장에 직접 가면 10만 원 + 왕복 교통비까지 깨집니다.",
      left: {
        label: "직접 참석 + 축의금 10만 원",
        hint: "잔고 -11.5만 · 인간관계·멘탈 방어",
        cash: -115000,
        mental: 9,
        tax: 0,
        refundBonus: 0,
        badge: "의리 수호",
        outcome: "뷔페에서 스테이크 두 접시로 본전을 노리며 동기의 앞날을 진심으로 축하했습니다.",
        fact: "결혼식 참석이 잦은 달엔 경조사 전용 비상금 통장을 따로 분리해야 생활비 붕괴를 막을 수 있습니다.",
      },
      right: {
        label: "계좌로 5만 원만 보내고 집콕",
        hint: "잔고 -5만 · 살짝 눈치 보임",
        cash: -50000,
        mental: -7,
        tax: 0,
        refundBonus: 0,
        badge: "지갑 방어",
        outcome: "6만 5천 원은 지켰지만 월요일 아침 사무실에서 동기와 눈 마주칠 때 살짝 어색합니다.",
        fact: "고정 경조사 예산은 월 세후 소득의 3~5% 한도로 정해두면 감정 소비와 빚을 줄일 수 있습니다.",
      },
    },
    {
      id: "overtime_taxi",
      category: "야근 위기",
      isTax: false,
      icon: "taxi",
      toolKey: "yearEnd",
      title: "밤 11시 40분 야근 종료, 막차 10분 전",
      subtitle: "심야 할증 택시 vs 환승 심야버스",
      body: "보고서 수정이 끝난 시각 밤 11시 40분. 비까지 내립니다. 택시 부르면 3만 2천 원, 심야버스 타면 55분 걸립니다.",
      left: {
        label: "심야버스 환승으로 3만 원 방어",
        hint: "잔고 -2,500원 · 체력·멘탈 타격",
        cash: -2500,
        mental: -12,
        tax: 2,
        refundBonus: 0,
        badge: "악바리 절약",
        outcome: "젖은 운동화로 버스를 갈아타고 새벽 1시에 도착했습니다. 통장은 웃고 내 무릎은 울었습니다.",
        fact: "대중교통 이용분은 신용카드 등 소득공제 추가 한도(전통시장·대중교통·문화비 합산) 혜택도 함께 챙길 수 있습니다.",
      },
      right: {
        label: "할증 택시 3만 2천 원 쿨결제",
        hint: "잔고 -3.2만 · 꿀잠·멘탈 회복",
        cash: -32000,
        mental: 11,
        tax: 0,
        refundBonus: 0,
        badge: "체력 우선",
        outcome: "20분 만에 따뜻한 이불 속으로 다이빙! 내일 출근할 멘탈을 돈으로 샀습니다.",
        fact: "야근 택시비 회사 정산 규정이 있는 경우 심야 영수증·법인카드 증빙 기한을 꼭 확인하세요.",
      },
    },
    {
      id: "boiler_freeze",
      category: "겨울 돌발",
      isTax: false,
      icon: "snow",
      toolKey: "rent",
      title: "영하 12도 한파 특보! 보일러 동파 경고",
      subtitle: "보온재 1만 8천 원 vs 설마 얼겠어?",
      body: "기상청 한파경보 문자가 울렸습니다. 집주인이 '외출 시 보일러 관리 주의' 공지를 보냈습니다.",
      left: {
        label: "배관 보온재 + 동파 점검(1만 8천 원)",
        hint: "소액 지출 · 동파 수리비 원천 차단",
        cash: -18000,
        mental: 5,
        tax: 0,
        refundBonus: 0,
        badge: "위기 예방 성공",
        outcome: "수도 계량기와 배관에 보온재를 꼼꼼히 감아 한파를 무사히 넘겼습니다! 수십만 원 방어 완료.",
        fact: "한파 시 보일러를 완전히 끄는 것보다 외출/최저온도 유지 + 약한 물방울 틀어두기가 동파 수리비보다 훨씬 저렴합니다.",
      },
      right: {
        label: "가스비 아끼려 보일러 완전 OFF",
        hint: "즉시 지출 ₩0 · 동파 폭탄 위험!",
        cash: -180000,
        mental: -16,
        tax: 0,
        refundBonus: 0,
        badge: "동파 대참사!",
        outcome: "퇴근 후 집에 오니 냉수만 콸콸! 긴급 출장 해빙·부품 교체비로 18만 원이 순식간에 증발했습니다.",
        fact: "임차인 부주의(전원 차단 등)로 인한 동파는 수리비 분쟁이 잦아 사전 예방이 최고의 절약입니다.",
      },
    },
    {
      id: "sub_audit",
      anchorDay: 10,
      category: "고정비 폭격",
      isTax: false,
      icon: "phone",
      toolKey: "checkup",
      title: "DAY 10 카드 알림! 안 쓰는 구독 4개 동시 결제",
      subtitle: "OTT·클라우드·멤버십 '숨은 고정비' 털기",
      body: "아침부터 문자 4통이 연속 울립니다. 두 달째 안 본 OTT와 통신사 부가서비스가 조용히 돈을 빼가고 있었습니다.",
      left: {
        label: "20분 투자해 구독 해지·알뜰요금 변경",
        hint: "잔고 +4.8만 방어 · 상쾌한 기분",
        cash: 48000,
        mental: 6,
        tax: 4,
        refundBonus: 0,
        badge: "누수 차단 성공",
        outcome: "불필요한 구독 3건 해지 + 통신비 다이어트 성공! 이번 달부터 매달 4만 8천 원이 굳습니다.",
        fact: "매월 4만 8천 원씩만 고정비를 줄여도 1년이면 57만 6,000원 — 세전 연 3% 예금 1,920만 원의 이자와 맞먹는 효과입니다.",
      },
      right: {
        label: "주말에 볼 수도 있으니 그냥 유지",
        hint: "잔고 -4.8만 · 귀찮음 회피",
        cash: -48000,
        mental: -2,
        tax: -4,
        refundBonus: 0,
        badge: "구독 누수 지속",
        outcome: "'언젠간 보겠지' 하며 넘겼지만 이번 달도 재생 시간은 0분. 조용히 4만 8천 원이 빠져나갔습니다.",
        fact: "분기마다 카드 명세서의 '정기결제' 항목만 5분 점검해도 연 30~60만 원 새는 돈을 막을 수 있습니다.",
      },
    },
    {
      id: "card_25pct",
      anchorDay: 15,
      category: "신용·체크 25% 전략",
      isTax: true,
      icon: "card",
      toolKey: "yearEnd",
      title: "카드 사용액 총급여 25% 문턱 돌파!",
      subtitle: "신용카드 15% vs 체크카드·현금영수증 30%",
      body: "연말정산 미리보기를 열어보니 올해 카드 소비가 딱 총급여의 25%를 넘겼습니다. 남은 달 결제 수단을 바꿀까요?",
      left: {
        label: "체크카드·현금영수증(30%)으로 즉시 전환",
        hint: "소비 절제 +3만 · 절세방어력 +18",
        cash: 30000,
        mental: 3,
        tax: 18,
        refundBonus: 140000,
        badge: "황금비율 적중",
        outcome: "체크카드로 갈아타자 공제율이 2배(30%)로 뛰었고, 통장 잔고가 바로 보여 충동결제도 줄었습니다!",
        fact: "조특법 제126조의2: 총급여 25% 초과분부터 신용 15%·체크/현금 30% 공제(국세청은 신용부터 25%에 우선 차감). 2026년 7,000만↓ 기본한도 300만(1자녀 350만·2자녀+ 400만).",
        savedTaxTag: "yearEnd",
      },
      right: {
        label: "마일리지 때문에 신용카드 계속 긁기",
        hint: "할부 유혹 -5.5만 · 절세력 하락",
        cash: -55000,
        mental: 4,
        tax: -8,
        refundBonus: 0,
        badge: "포인트의 덫",
        outcome: "1% 포인트 챙기려다 무이자 할부가 쌓였고, 체크카드 대비 소득공제율도 절반(15%)에 그쳤습니다.",
        fact: "총급여 25% 미만 구간은 혜택 좋은 신용카드로 채우고, 25% 초과분부터 체크카드·현금영수증(30%)을 쓰는 것이 정석입니다.",
        missedTaxTag: "yearEnd",
      },
    },
    {
      id: "irp_last_train",
      anchorDay: 20,
      category: "연금저축·IRP 막차",
      isTax: true,
      icon: "shield",
      toolKey: "irp",
      title: "12월 31일 마감 전 IRP·연금저축 막차!",
      subtitle: "연 900만 한도 · 최대 16.5% 세액공제",
      body: "연말 마감 전 연금저축·IRP 계좌에 25만 원을 추가 이체하면 내년 2월 연말정산 환급액이 확 늘어납니다. 현금 여력을 투입할까요?",
      left: {
        label: "IRP 계좌에 25만 원 과감히 이체!",
        hint: "잔고 -25만 · 절세력 +20 · 환급 UP",
        cash: -250000,
        mental: 6,
        tax: 20,
        refundBonus: 41250,
        badge: "13월의 월급 확보",
        outcome: "연금 계좌에 25만 원 입금 완료! 총급여 5,500만 이하 기준 16.5%(지방세 포함) 세액공제 방패를 장착했습니다.",
        fact: "소득세법 제59조의3: 연금저축 600만·IRP 합산 900만 한도(5,500만↓ 16.5%·초과 13.2%). 12/31 입금 완료 시 ETF 미매수 현금 상태도 인정(결정세액 한도 내).",
        savedTaxTag: "irp",
      },
      right: {
        label: "당장 현금이 급해 이번엔 패스",
        hint: "잔고 유지 · 연말 환급 기회 놓침",
        cash: 0,
        mental: -2,
        tax: -8,
        refundBonus: 0,
        badge: "유동성 방어",
        outcome: "생활비 통장은 지켰지만 내년 2월 동료가 환급금을 자랑할 때 조금 쓰릴 예정입니다.",
        fact: "단, 이미 결정세액이 0원(면세자)이라면 세액공제 환급이 없으며, 중도해지 시 16.5% 기타소득세가 부과되니 여유자금으로 납입하세요.",
        missedTaxTag: "irp",
      },
    },
    {
      id: "car_tax_annual",
      category: "자동차세 전략",
      isTax: true,
      icon: "car",
      toolKey: "car",
      title: "자동차세 12월 2기분 & 1월 연납 알림!",
      subtitle: "하루 연체 즉시 3% 가산세 · 1월 연납 약 4.58% 할인",
      body: "자동차세 고지서 마감이 코앞입니다. 오늘 납부하고 다가오는 1월 연납(1/16~2/1) 일정까지 캘린더에 등록해둘까요?",
      left: {
        label: "위택스 즉시 납부 + 1월 연납 알림 설정",
        hint: "잔고 -9.5만 · 가산세 차단·절세력 +14",
        cash: -95000,
        mental: 5,
        tax: 14,
        refundBonus: 18000,
        badge: "가산세 0원 방어",
        outcome: "기한 내 깔끔 납부 + 1월 연납(직접 납부 필수!) 캘린더 알람까지 등록 완료!",
        fact: "지방세기본법 제55조: 기한 하루 경과 시 즉시 3% 납부지연가산세. 2027년 1월 연납(1/16~2/1)은 2~12월분 5% 공제(실효 약 4.58%) · 자동이체 불가로 직접 납부 필수!",
        savedTaxTag: "car",
      },
      right: {
        label: "며칠 뒤 내지 뭐… 하다 기한 초과!",
        hint: "잔고 -9.8만(3% 가산세) · 멘탈 하락",
        cash: -98000,
        mental: -8,
        tax: -9,
        refundBonus: 0,
        badge: "3% 가산세 피격",
        outcome: "깜빡하고 하루 넘겼을 뿐인데 3% 납부지연가산세가 바로 붙어 생돈이 더 나갔습니다.",
        fact: "경차(본세 연 10만 원 이하)는 6월에 1년 치 전액 부과되지만 일반 승용차는 6월·12월 분납 또는 1월 연납이 유리합니다.",
        missedTaxTag: "car",
      },
    },
    {
      id: "winter_gear",
      category: "겨울 소비",
      isTax: false,
      icon: "snow",
      toolKey: "yearEnd",
      title: "칼바람 출근길! 방한템 가성비 vs 감성템",
      subtitle: "기능성 3만 8천 원 vs 브랜드 머플러 18만 5천 원",
      body: "영하권 칼바람에 귀와 손이 떨어질 것 같습니다. 가성비 방한 세트와 인스타에서 난리 난 브랜드 머플러 사이에서 고민 중!",
      left: {
        label: "기능성 가성비 장갑·목도리 (3만 8천 원)",
        hint: "잔고 -3.8만 · 실속·따뜻함 확보",
        cash: -38000,
        mental: 6,
        tax: 2,
        refundBonus: 0,
        badge: "현명한 가성비",
        outcome: "바람 완벽 차단! 14만 7천 원을 아끼면서도 출근길이 포근해졌습니다.",
        fact: "겨울 방한템은 겉모습보다 방풍 안감·터치 기능·세탁 편의성 3가지 기준만 챙겨도 만족도가 훨씬 높습니다.",
      },
      right: {
        label: "인스타 감성 브랜드 머플러 (18만 5천 원)",
        hint: "잔고 -18.5만 · 거울 볼 때 대만족",
        cash: -185000,
        mental: 14,
        tax: -3,
        refundBonus: 0,
        badge: "감성 플렉스",
        outcome: "목에 두른 순간 거울 속 내가 드라마 주인공! 다만 카드 승인 문자에 손이 살짝 떨립니다.",
        fact: "충동 구매 전 '이 물건 가격 = 내 시급 몇 시간치인가'를 10초만 계산하면 후회 소비가 절반으로 줄어듭니다.",
      },
    },
    {
      id: "health_checkup",
      category: "건강 · 예방",
      isTax: false,
      icon: "heart",
      toolKey: "yearEnd",
      title: "연말 마감! 무료 국가 건강검진 안내 문자",
      subtitle: "반차 쓰고 공짜 검진 vs 바빠서 내년으로 패스",
      body: "국민건강보험공단에서 올해 국가 건강검진 마감 알림이 왔습니다. 이번 주 금요일 오전 반차를 내면 무료로 받을 수 있습니다.",
      left: {
        label: "반차 내고 무료 건강검진 다녀오기",
        hint: "지출 ₩0 · 멘탈 +10 · 큰 병원비 예방",
        cash: 0,
        mental: 10,
        tax: 4,
        refundBonus: 0,
        badge: "건강·지갑 동시 수호",
        outcome: "비타민D 부족만 조기 발견! 무료 검진 덕분에 추후 수십만 원짜리 병원비를 예방하고 오후엔 푹 쉬었습니다.",
        fact: "직장가입자 일반건강검진은 본인부담 0원이며, 의료비 지출이 총급여 3%를 넘으면 연말정산 의료비 세액공제(15%) 대상이 됩니다.",
      },
      right: {
        label: "일이 너무 많아 패스… (피로 누적)",
        hint: "약값·병원비 -7.5만 · 멘탈 하락",
        cash: -75000,
        mental: -11,
        tax: -2,
        refundBonus: 0,
        badge: "피로 누적 주의",
        outcome: "무리해서 야근하다 몸살+위염이 겹쳐 주말 응급 진료비와 약값으로 7만 5천 원이 날아갔습니다.",
        fact: "몸이 아프면 지출과 업무 손실이 동시에 커집니다. 연 1회 무료 국가검진과 스케일링은 직장인 최고의 공짜 자산입니다.",
      },
    },
    {
      id: "friday_chimaek",
      category: "금요일 번개",
      isTax: false,
      icon: "gift",
      toolKey: "yearEnd",
      title: "금요일 밤 8시! 찐친 단톡방 '치맥 콜?'",
      subtitle: "스트레스 폭발 직전, 4만 5천 원의 행복",
      body: "일주일 내내 상사 눈치 보느라 멘탈이 너덜너덜합니다. 찐친들이 집 앞 호프집에서 치맥 번개를 열었습니다.",
      left: {
        label: "눈물 머금고 거절 → 집에서 라면",
        hint: "잔고 -3,000원 · 멘탈 -9",
        cash: -3000,
        mental: -9,
        tax: 0,
        refundBonus: 0,
        badge: "극강 절약 모드",
        outcome: "4만 2천 원을 지켰지만 단톡방에 올라오는 황금빛 치킨 사진을 보며 침만 삼켰습니다.",
        fact: "지나친 극단적 절약으로 멘탈이 0이 되면 결국 보복 소비나 번아웃으로 이어집니다. 적절한 힐링 예산이 필수!",
      },
      right: {
        label: "바로 합류! 치맥 + 폭풍 수다 (4만 5천 원)",
        hint: "잔고 -4.5만 · 멘탈 +16 대폭 회복!",
        cash: -45000,
        mental: 16,
        tax: 0,
        refundBonus: 0,
        badge: "멘탈 풀충전",
        outcome: "시원한 생맥주 한 모금에 한 주 스트레스가 증발! 멘탈 게이지가 확 살아났습니다.",
        fact: "월 예산 안에 '죄책감 없는 소확행 힐링비'를 5~10만 원 미리 배정해 두면 장기 생존율이 크게 높아집니다.",
      },
    },
    {
      id: "hometown_donate",
      category: "2026 고향사랑기부",
      isTax: true,
      icon: "gift",
      toolKey: "checkup",
      title: "2026 개정 고향사랑기부제 20만 원 찬스!",
      subtitle: "10~20만 구간 44% 신설 · 총 20만 4,000원 혜택",
      body: "2026년부터 근로소득자가 20만 원 기부 시 세액공제 14만 4,000원 + 6만 원 답례품(한우·쌀·생필품)을 받습니다! 참여할까요?",
      left: {
        label: "20만 원 기부 + 생필품 6만 원 답례품 수령!",
        hint: "장보기 -6만 절감(순 -14만) · 절세력 +16",
        cash: -140000,
        mental: 8,
        tax: 16,
        refundBonus: 144000,
        badge: "2026 신설 꿀팁 적중",
        outcome: "6만 원 상당 식재료 답례품으로 장보기 비용을 바로 아꼈고, 연말정산 14만 4,000원 세액공제까지 예약 완료!",
        fact: "조특법 제58조: 2026년 10~20만 구간 44%(국세40%+지방4%) 신설! 근로자 20만 기부 시 공제 14.4만+답례품 6만=20.4만 혜택(고향사랑e음 23:30 마감).",
        savedTaxTag: "checkup",
      },
      right: {
        label: "당장 20만 원 빠지는 게 부담돼서 패스",
        hint: "현금 흐름 유지 · 절세 보너스 패스",
        cash: 0,
        mental: 0,
        tax: -6,
        refundBonus: 0,
        badge: "현금 보수 운영",
        outcome: "이번 달 통장 잔고는 지켰지만, 근로소득자 전용 4,000원 플러스 수익 찬스는 다음 기회에!",
        fact: "주의: 근로소득 없는 개인사업자는 10만 원 초과분이 44% 세액공제가 아닌 필요경비 산입으로 처리됩니다.",
        missedTaxTag: "checkup",
      },
    },
    {
      id: "rent_5yr_claim",
      category: "5년 경정청구",
      isTax: true,
      icon: "home",
      toolKey: "rent",
      title: "작년·재작년 놓친 월세 세액공제 발견!",
      subtitle: "5년 경정청구 · 2021년 귀속 2027-03-10 마감 임박",
      body: "예전 자취방 살 때 월세 세액공제를 신청 안 했다는 사실을 깨달았습니다. 홈택스 5년 경정청구를 지금 넣어볼까요?",
      left: {
        label: "홈택스 5년 경정청구 신청! (+16만 환급)",
        hint: "잔고 +16만 입금 · 절세력 +15",
        cash: 160000,
        mental: 12,
        tax: 15,
        refundBonus: 160000,
        badge: "숨은 환급금 발굴!",
        outcome: "계약서·등본·이체내역 3종 첨부 끝! 며칠 뒤 통장에 16만 원이 들어오며 숨통이 확 트였습니다!",
        fact: "국세기본법 제45조의2: 근로소득 5년 내 경정청구 가능(2021년 귀속 2027-03-10 마감 임박! 2021년분은 총급여 7,000만↓·750만 한도 기준 적용).",
        savedTaxTag: "rent",
      },
      right: {
        label: "집주인한테 말하기 껄끄러워 포기",
        hint: "지출 ₩0 · 환급금 그대로 날림",
        cash: 0,
        mental: -4,
        tax: -10,
        refundBonus: 0,
        badge: "오해로 환급 포기",
        outcome: "집주인 동의가 필요한 줄 착각하고 덮어두었습니다. 아까운 내 세금이 국고에 남았습니다.",
        fact: "월세 세액공제와 5년 경정청구 모두 집주인 동의서나 확정일자가 필수 요건이 아닙니다!",
        missedTaxTag: "rent",
      },
    },
    {
      id: "lunch_inflation",
      category: "런치플레이션",
      isTax: false,
      icon: "coffee",
      toolKey: "yearEnd",
      title: "점심 한 끼 14,000원 + 커피 5,500원 시대",
      subtitle: "일주일 도시락·텀블러 챌린지 vs 맛집 투어",
      body: "이번 주 회사 근처 점심값이 또 올랐습니다. 일주일 동안 구내식당·도시락과 텀블러로 버텨볼까요?",
      left: {
        label: "일주일 도시락·텀블러 챌린지!",
        hint: "잔고 +4.5만 절감 · 살짝 피곤함",
        cash: 45000,
        mental: -5,
        tax: 2,
        refundBonus: 0,
        badge: "식비 다이어트",
        outcome: "아침에 조금 일찍 일어나느라 졸렸지만 일주일 식비 4만 5천 원을 완벽 방어했습니다!",
        fact: "급여명세서의 비과세 식대 한도는 월 20만 원(연 240만 원)입니다. 식대 비과세 적용 여부를 명세서에서 꼭 확인하세요.",
      },
      right: {
        label: "직장인 낙은 점심이지! 매일 맛집+아아",
        hint: "잔고 -6.5만 · 점심시간 행복 +10",
        cash: -65000,
        mental: 10,
        tax: 0,
        refundBonus: 0,
        badge: "미식 힐링",
        outcome: "돈까스·파스타·스페셜티 라떼까지 완벽한 일주일! 통장은 가벼워졌지만 오후 업무 효율은 최고였습니다.",
        fact: "점심 커피값 하루 5,000원 × 월 22일 = 연 132만 원. 주 2회만 텀블러로 바꿔도 연 50만 원이 남습니다.",
      },
    },
    {
      id: "phone_drop",
      category: "생활 위기",
      isTax: false,
      icon: "phone",
      toolKey: "yearEnd",
      title: "지하철 계단에서 스마트폰 아찔한 낙하 위기!",
      subtitle: "강화유리·범퍼케이스 1.9만 vs 생폰 감성 유지",
      body: "며칠 전부터 케이스가 헐거워졌습니다. 출근길 계단에서 폰을 놓칠 뻔해 심장이 철렁했습니다.",
      left: {
        label: "강화유리 + 튼튼한 범퍼케이스 교체 (1.9만)",
        hint: "잔고 -1.9만 · 수리비 24만 차단",
        cash: -19000,
        mental: 4,
        tax: 0,
        refundBonus: 0,
        badge: "액정 방어 성공",
        outcome: "사흘 뒤 진짜 폰을 떨어뜨렸는데 강화유리만 살짝 금 가고 액정은 멀쩡했습니다! 22만 원 세이브!",
        fact: "스마트폰 액정 파손 수리비는 평균 20~35만 원. 소액 예방 지출이 비상금 방어의 핵심입니다.",
      },
      right: {
        label: "생폰 디자인 포기 못 해! 그대로 쓰기",
        hint: "결국 액정 파손 · 수리비 -24만!",
        cash: -240000,
        mental: -15,
        tax: 0,
        refundBonus: 0,
        badge: "액정 와장창!",
        outcome: "금요일 퇴근길 보도블록에 액정 정면 착지… 서비스센터에서 24만 원을 결제하며 눈물을 흘렸습니다.",
        fact: "고가의 전자기기는 파손 위험이 높아 월 예산에 소액 예비비를 두거나 보호 장비를 먼저 챙기는 게 유리합니다.",
      },
    },
    {
      id: "coupon_trap",
      category: "소비 심리",
      isTax: false,
      icon: "cart",
      toolKey: "yearEnd",
      title: "밤 10시 마켓 앱 '5만 원 이상 5천 원 쿠폰'",
      subtitle: "필요한 식재료 1.8만 vs 할인 채우려 6.2만 담기",
      body: "계란과 우유만 사려고 앱을 켰는데 '3만 2천 원만 더 담으면 5천 원 할인!' 배너가 유혹합니다.",
      left: {
        label: "유혹 차단! 필요한 1만 8천 원만 결제",
        hint: "잔고 -1.8만 · 충동구매 방어",
        cash: -18000,
        mental: 4,
        tax: 3,
        refundBonus: 0,
        badge: "쿠폰 함정 회피",
        outcome: "5천 원 아끼려다 4만 4천 원 더 쓸 뻔한 함정을 가볍게 피했습니다. 냉장고도 깔끔!",
        fact: "마케팅의 '무료배송·쿠폰 최소금액'은 객단가를 높이는 대표 장치입니다. 필요 목록 외 결제는 할인이 아니라 지출입니다.",
      },
      right: {
        label: "쿠폰 아까워! 간식·밀키트 6만 2천 원 채우기",
        hint: "잔고 -5.7만(할인 후) · 택배 도파민",
        cash: -57000,
        mental: 6,
        tax: -2,
        refundBonus: 0,
        badge: "쿠폰의 노예",
        outcome: "5천 원 할인받았다고 뿌듯해했지만, 정작 유통기한 임박한 샐러드 두 팩을 버리게 생겼습니다.",
        fact: "야간 쇼핑 앱 알림만 꺼두어도 직장인 충동소비 빈도가 눈에 띄게 줄어듭니다.",
      },
    },
    {
      id: "glasses_receipt",
      category: "누락 영수증 · 의료비",
      isTax: true,
      icon: "shield",
      toolKey: "yearEnd",
      title: "국세청 간소화 누락 단골! 안경·렌즈 영수증",
      subtitle: "시력교정용 1인 연 50만 원 한도 의료비 공제",
      body: "올해 맞춘 안경과 콘택트렌즈 영수증이 간소화 서비스에 자동으로 안 잡힐 수 있다는 기사를 봤습니다.",
      left: {
        label: "안경원 연락해 시력교정 영수증 미리 확보",
        hint: "지출 ₩0 · 절세방어력 +12",
        cash: 0,
        mental: 3,
        tax: 12,
        refundBonus: 45000,
        badge: "누락 영수증 캐치",
        outcome: "안경원에서 사용자 성명·시력교정용 확인 영수증을 카톡으로 받았습니다! 의료비 공제 준비 끝!",
        fact: "시력교정용 안경·콘택트렌즈 구입비는 부양가족 포함 1인당 연 50만 원 한도로 의료비 세액공제 대상(총급여 3% 초과분 15%)입니다.",
        savedTaxTag: "yearEnd",
      },
      right: {
        label: "홈택스 자동 조회되는 것만 내자",
        hint: "편함 · 놓치는 공제 발생",
        cash: 0,
        mental: 2,
        tax: -5,
        refundBonus: 0,
        badge: "자동 조회 의존",
        outcome: "간편하게 넘겼지만 간소화 미제출 안경원·소규모 기부단체 영수증은 자동으로 빠집니다.",
        fact: "안경·교복·취학 전 학원비·일부 기부금은 연말정산 간소화에서 누락되기 쉬워 별도 영수증 확인이 필요합니다.",
        missedTaxTag: "yearEnd",
      },
    },
    {
      id: "secondhand_sell",
      category: "주말 부수입",
      isTax: false,
      icon: "coin",
      toolKey: "yearEnd",
      title: "옷장 속 안 입는 코트·소형가전 중고 정리",
      subtitle: "주말 2시간 정리(+9.5만) vs 침대 릴스 정주행",
      body: "옷장에 택도 안 뗀 겨울 니트와 안 쓰는 커피머신이 잠자고 있습니다. 주말에 사진 찍어 동네 중고거래에 올릴까요?",
      left: {
        label: "사진 찍어 중고거래 2건 직거래 완료!",
        hint: "잔고 +9.5만 입금! · 체력 소폭 소모",
        cash: 95000,
        mental: -3,
        tax: 3,
        refundBonus: 0,
        badge: "미니멀 현금화!",
        outcome: "'쿨거래 감사합니다~' 계좌에 9만 5천 원이 딱 꽂히고 방도 한결 넓어졌습니다!",
        fact: "비영리 목적의 개인 중고 물품 처분은 비과세이나, 반복적·영리 목적 재판매는 사업소득 과세 대상이 될 수 있습니다.",
      },
      right: {
        label: "주말엔 숨만 쉬자… 침대에서 릴스 5시간",
        hint: "지출 ₩0 · 멘탈 +8 충전",
        cash: 0,
        mental: 8,
        tax: 0,
        refundBonus: 0,
        badge: "완전 휴식",
        outcome: "돈은 못 벌었지만 멍하니 쉬면서 고갈됐던 직장인 멘탈을 넉넉하게 회복했습니다.",
        fact: "무조건 돈만 좇다 멘탈이 바닥나면 중도 파산합니다. 체력과 현금의 균형이 30일 생존의 열쇠입니다.",
      },
    },
    {
      id: "dental_scaling",
      category: "치과 · 건강보험",
      isTax: false,
      icon: "heart",
      toolKey: "yearEnd",
      title: "12월 31일 소멸! 연 1회 건보 스케일링",
      subtitle: "본인부담 약 1만 7천 원 vs 미루다 충치 22만 원",
      body: "올해 건강보험 적용 스케일링 1회권이 곧 초기화됩니다. 치과 특유의 드릴 소리가 무섭지만 지금 갈까요?",
      left: {
        label: "용기 내서 스케일링 받기 (1만 7천 원)",
        hint: "잔고 -1.7만 · 초기 충치 방어!",
        cash: -17000,
        mental: 5,
        tax: 3,
        refundBonus: 0,
        badge: "치아·지갑 수호",
        outcome: "15분 만에 개운하게 끝! 치석 제거로 추후 수십만 원짜리 신경치료 위험을 싹 잡았습니다.",
        fact: "만 19세 이상 건강보험 가입자는 매년 1월 1일~12월 31일 연 1회 치석 제거(스케일링) 보험 혜택을 받을 수 있습니다.",
      },
      right: {
        label: "치과 무서워… 내년으로 미루기",
        hint: "찬물 시림 악화 · 치료비 -19만",
        cash: -190000,
        mental: -13,
        tax: 0,
        refundBonus: 0,
        badge: "치과 청구서 폭탄",
        outcome: "일주일 뒤 어금니가 찌릿! 결국 인레이 치료까지 받으며 19만 원이 순식간에 빠져나갔습니다.",
        fact: "미사용 연 1회 건강보험 스케일링 혜택은 다음 해로 이월되지 않고 12월 31일 자정에 자동 소멸됩니다.",
      },
    },
    {
      id: "heating_bill",
      category: "난방비 방어",
      isTax: false,
      icon: "snow",
      toolKey: "rent",
      title: "겨울 도시가스 요금 폭탄 주의보!",
      subtitle: "창문 단열 뽁뽁이(1.5만) vs 반팔 26도 풀가동",
      body: "옆집 이웃이 '이번 달 가스비 14만 원 나왔다'며 절규 중입니다. 내 방 난방 전략을 정해야 합니다.",
      left: {
        label: "단열 에어캡·수면양말 + 실내 20도 유지",
        hint: "잔고 -1.5만 · 가스비 9만 원 절약",
        cash: -15000,
        mental: 3,
        tax: 2,
        refundBonus: 0,
        badge: "난방비 컷 성공",
        outcome: "창문 틈새 바람만 막았는데 방이 확 따뜻해졌습니다! 다음 달 가스비 공포에서 해방!",
        fact: "겨울철 실내 적정 난방 온도(18~20℃)에서 1℃만 낮춰도 난방 에너지를 약 7% 절약할 수 있습니다.",
      },
      right: {
        label: "집에서라도 따뜻하게! 반팔 26도 풀가동",
        hint: "가스비 폭탄 -12.5만 · 포근함 +7",
        cash: -125000,
        mental: 7,
        tax: 0,
        refundBonus: 0,
        badge: "가스비 폭탄 도착",
        outcome: "반팔에 아이스크림까지 먹는 천국이었지만, 고지서에 찍힌 12만 5천 원을 보고 정신이 번쩍 들었습니다.",
        fact: "외출 시 보일러를 껐다 켜는 것보다 2~3도 낮춘 상태를 유지하는 편이 재가열 연료 소모를 줄여줍니다.",
      },
    },
    {
      id: "revolving_trap",
      category: "금융 함정 경고",
      isTax: false,
      icon: "card",
      toolKey: "yearEnd",
      title: "카드사 팝업 '이번 달 10%만 결제하세요(리볼빙)'",
      subtitle: "연 15~19%대 고금리 이자 늪의 달콤한 유혹",
      body: "카드값 결제일이 다가오자 앱에 '일부결제금액이월약정(리볼빙)으로 부담을 줄이세요!' 버튼이 뜹니다.",
      left: {
        label: "절대 거절! 허리띠 졸라매고 전액 상환",
        hint: "신용점수·고금리 방어 · 절세·금융력 +10",
        cash: -20000,
        mental: -2,
        tax: 10,
        refundBonus: 0,
        badge: "고금리 늪 탈출",
        outcome: "리볼빙 팝업을 단호히 닫고 이번 달 소비를 조정했습니다! 수십만 원 이자 폭탄을 원천 차단!",
        fact: "카드 리볼빙은 평균 연 15~19%대 고금리가 적용되며 잔액이 눈덩이처럼 불어나 신용점수에도 악영향을 줍니다.",
      },
      right: {
        label: "당장 편해 보이는데? 리볼빙 클릭!",
        hint: "수수료·이자 누적 -14만 · 멘탈 하락",
        cash: -140000,
        mental: -10,
        tax: -10,
        refundBonus: 0,
        badge: "고금리 늪 피격",
        outcome: "잠시 편한 줄 알았더니 다음 달 이월 원금+고금리 이자가 한꺼번에 덮쳐 14만 원 이상 손실이 났습니다.",
        fact: "결제일 전 카드사 앱에서 리볼빙(일부결제금액이월약정)이 자신도 모르게 가입돼 있지 않은지 꼭 확인하세요.",
      },
    },
    {
      id: "isa_60day",
      category: "ISA · 연금 전환",
      isTax: true,
      icon: "shield",
      toolKey: "irp",
      title: "만기된 ISA 자금, 60일 골든타임 발견!",
      subtitle: "연금계좌 전환 시 전환액 10%(최대 300만) 추가 공제",
      body: "3년 채운 ISA 만기 안내 문자가 왔습니다. 만기일로부터 60일 안에 연금저축·IRP로 옮기면 추가 세액공제를 받습니다!",
      left: {
        label: "60일 내 연금계좌 전환 신청 완료!",
        hint: "지출 ₩0 · 절세방어력 +16 · 환급 UP",
        cash: 0,
        mental: 6,
        tax: 16,
        refundBonus: 132000,
        badge: "ISA 연계 마스터",
        outcome: "만기 ISA 자금을 연금계좌로 이체 예약! 기본 900만 한도와 별개로 최대 300만 원 추가 세액공제 길을 열었습니다.",
        fact: "소득세법 제59조의3 제3항: ISA 만기일로부터 60일 이내 연금계좌 전환 시 전환액의 10%(최대 300만 원) 추가 세액공제 적용!",
        savedTaxTag: "irp",
      },
      right: {
        label: "복잡하니까 그냥 일반 통장으로 해지",
        hint: "현금 확보 +4만(예시 이자) · 추가공제 상실",
        cash: 40000,
        mental: 2,
        tax: -7,
        refundBonus: 0,
        badge: "골든타임 종료",
        outcome: "당장 쓸 소액 이자는 들어왔지만, 60일이 지나면 ISA 연금전환 추가 세액공제 기회는 사라집니다.",
        fact: "ISA는 의무가입 3년 경과 후 비과세 한도(일반형 200만·서민형 400만)를 누리고 연금 전환까지 연계할 때 효율이 극대화됩니다.",
        missedTaxTag: "irp",
      },
    },
    {
      id: "office_event",
      category: "사내 경조사",
      isTax: false,
      icon: "envelope",
      toolKey: "yearEnd",
      title: "갑작스런 사내 경조사 알림 (부서 선배)",
      subtitle: "피할 수 없는 직장인 관계 비용",
      body: "평소 업무 도움을 많이 주던 같은 팀 선배의 가족 경조사 소식이 사내 메신저에 올라왔습니다.",
      left: {
        label: "성의껏 10만 원 봉투 챙기고 마음 전하기",
        hint: "잔고 -10만 · 팀 신뢰·멘탈 +6",
        cash: -100000,
        mental: 6,
        tax: 0,
        refundBonus: 0,
        badge: "관계 자산 수호",
        outcome: "선배가 진심으로 고마워하며 다음 주 업무 협업도 매끄럽게 풀렸습니다.",
        fact: "예측 불가능한 경조사 지출을 대비해 매달 소액(3~5만 원)을 비상금 파킹통장에 적립해 두면 월급 방어가 쉬워집니다.",
      },
      right: {
        label: "5만 원만 보내고 조용히 넘어가기",
        hint: "잔고 -5만 · 살짝 불편한 분위기",
        cash: -50000,
        mental: -6,
        tax: 0,
        refundBonus: 0,
        badge: "최소 방어",
        outcome: "5만 원은 아꼈지만 팀 분위기가 살짝 머쓱해져 며칠간 눈치를 봤습니다.",
        fact: "사내 경조사 기준(5만 vs 10만)을 본인만의 원칙으로 정해두면 매번 고민하는 감정 에너지를 아낄 수 있습니다.",
      },
    },
    {
      id: "weekend_date",
      category: "주말 약속",
      isTax: false,
      icon: "gift",
      toolKey: "yearEnd",
      title: "주말 데이트·모임! 겨울 야경 산책 vs 팝업 플렉스",
      subtitle: "무료 야경·붕어빵(2.8만) vs 백화점·오마카세(18만)",
      body: "오랜만의 주말 약속! 무료 겨울 빛축제 야경 산책 코스를 제안할지, 백화점 팝업+오마카세로 플렉스할지 결정하세요.",
      left: {
        label: "무료 빛축제 야경 + 따뜻한 붕어빵 (2.8만)",
        hint: "잔고 -2.8만 · 감성·멘탈 +11!",
        cash: -28000,
        mental: 11,
        tax: 2,
        refundBonus: 0,
        badge: "가성비 로맨틱",
        outcome: "반짝이는 겨울 야경 아래 인생샷도 건지고 15만 원 넘게 아끼며 최고의 주말을 보냈습니다!",
        fact: "전국 무료 겨울 축제·야경 명소만 잘 찾아도 큰 지출 없이 만족도 높은 주말을 보낼 수 있습니다.",
      },
      right: {
        label: "백화점 팝업 + 오마카세 풀코스 (18만)",
        hint: "잔고 -18만 · 럭셔리 멘탈 +14",
        cash: -180000,
        mental: 14,
        tax: -2,
        refundBonus: 0,
        badge: "주말 대탕진",
        outcome: "입에서 녹는 초밥에 행복 지수 폭발! 다만 귀갓길 잔고 알림을 보고 3초간 정적이 흘렀습니다.",
        fact: "고액 외식 전 월간 여가비 잔여 한도를 먼저 확인하는 습관만으로도 월말 파산 확률이 절반 이하로 떨어집니다.",
      },
    },
    {
      id: "payslip_2026",
      category: "2026 4대보험 점검",
      isTax: true,
      icon: "shield",
      toolKey: "yearEnd",
      title: "급여명세서 열어보니 2026 4대보험 요율 변동!",
      subtitle: "국민연금 4.75% · 건보 3.595% · 비과세 식대 확인",
      body: "인사팀에서 급여명세서 메일이 왔습니다. 2026년 4대보험 공제와 비과세 식대(월 20만)가 제대로 적용됐는지 3분 점검할까요?",
      left: {
        label: "명세서 꼼꼼 점검 + 비과세 식대 누락 수정 요청",
        hint: "월 세후 +2.4만 개선 · 절세력 +12",
        cash: 24000,
        mental: 4,
        tax: 12,
        refundBonus: 36000,
        badge: "명세서 매의 눈",
        outcome: "누락됐던 비과세 항목과 원천징수 비율(80%/100%/120%)을 점검해 불필요한 선납 세금을 바로잡았습니다!",
        fact: "2026 4대보험 근로자 부담: 국민연금 4.75%(7월 고시 상한 659만)·건보 3.595%·장기요양 건보의 13.14%·고용 0.9%. 모두 소득공제 대상!",
        savedTaxTag: "yearEnd",
      },
      right: {
        label: "어차피 회사가 알아서 하겠지… 안 열어봄",
        hint: "시간 절약 · 공제 점검 패스",
        cash: 0,
        mental: 1,
        tax: -5,
        refundBonus: 0,
        badge: "무관심 통과",
        outcome: "메일을 안 읽음 상태로 묻어두었습니다. 매달 나가는 4대보험과 기납부세액을 모른 채 지나갑니다.",
        fact: "연말정산 환급액은 '기납부세액(12개월 원천징수 소득세+지방세) - 결정세액'으로 결정됩니다.",
        missedTaxTag: "yearEnd",
      },
    },
    {
      id: "kpass_transit",
      category: "교통비 환급",
      isTax: false,
      icon: "taxi",
      toolKey: "yearEnd",
      title: "매일 타는 지하철·버스, K-패스 환급 등록!",
      subtitle: "월 15회 이상 이용 시 교통비 20~30% 환급",
      body: "출퇴근 교통비만 한 달에 8만 원! K-패스 카드 등록을 아직 안 해두었습니다. 5분 만에 등록하고 환급 챙길까요?",
      left: {
        label: "5분 만에 K-패스 카드 등록 완료!",
        hint: "교통비 환급 +2.6만 · 절세·생활력 +6",
        cash: 26000,
        mental: 5,
        tax: 6,
        refundBonus: 0,
        badge: "교통비 캐시백!",
        outcome: "출퇴근만 했는데 교통비 환급 2만 6천 원이 들어왔습니다! 고정비 방어에 효자 노릇 톡톡!",
        fact: "대중교통 환급 제도(K-패스·기후동행카드 등)는 본인 출퇴근 패턴에 맞춰 선택하면 연간 20~35만 원 이상 아낄 수 있습니다.",
      },
      right: {
        label: "카드 새로 등록하기 귀찮아… 일반 카드 유지",
        hint: "지출 ₩0 · 매달 환급금 놓침",
        cash: 0,
        mental: 0,
        tax: -3,
        refundBonus: 0,
        badge: "환급 패스",
        outcome: "익숙한 카드 그대로 찍고 다녔습니다. 옆자리 동료가 매달 2~3만 원 돌려받는 걸 보고 살짝 아쉽습니다.",
        fact: "출퇴근처럼 매일 반복되는 고정비는 단 한 번의 세팅으로 1년 내내 자동 절약 효과를 만듭니다.",
      },
    },
    {
      id: "delivery_detox",
      category: "배달비 쇼크",
      isTax: false,
      icon: "coffee",
      toolKey: "yearEnd",
      title: "배달앱 최근 3개월 결제 내역 열어본 밤",
      subtitle: "배달비만 한 달 6만 원… 야식 주문 vs 집밥 디톡스",
      body: "밤 10시 출출해서 배달앱을 켰더니 떡볶이+치킨 세트 2만 8천 원(배달팁 포함). 문득 지난달 배달 총액이 스쳐갑니다.",
      left: {
        label: "앱 닫고 집밥·포장 디톡스 선언!",
        hint: "이번 주 식비 +5.2만 방어 · 자존감 UP",
        cash: 52000,
        mental: -2,
        tax: 3,
        refundBonus: 0,
        badge: "배달비 탈출!",
        outcome: "냉장고 재료로 10분 계란볶음밥 완성! 일주일 배달비와 야식값 5만 2천 원을 꽉 잡았습니다.",
        fact: "배달 주문 1회당 배달팁+최소주문 맞추기 추가액이 평균 7,000~12,000원 발생합니다.",
      },
      right: {
        label: "'배달비는 시간 사는 거야' 야식 2.8만 주문",
        hint: "잔고 -2.8만 · 야식 행복 +8",
        cash: -28000,
        mental: 8,
        tax: 0,
        refundBonus: 0,
        badge: "야식 소확행",
        outcome: "뜨끈한 국물 떡볶이 한 입에 피로가 녹았습니다! 다만 다음 날 아침 부은 얼굴과 줄어든 잔고가 반깁니다.",
        fact: "배달앱은 월간 상한 횟수(예: 주 1회)만 정해두어도 스트레스 없이 식비를 크게 줄일 수 있습니다.",
      },
    },
    {
      id: "side_income_33",
      category: "부업 · 3.3% 세금",
      isTax: true,
      icon: "coin",
      toolKey: "freelancer",
      title: "주말 재능기부·원고료 입금 (+145,050원!)",
      subtitle: "3.3% 원천징수 후 실수령(96.7%) 정산 팁",
      body: "주말에 작업한 디자인·원고료가 3.3% 떼고 145,050원 입금됐습니다! 5월 종합소득세 대비 정산 기록을 남겨둘까요?",
      left: {
        label: "통장 입금 + 세전 역산(÷0.967) 메모 저장",
        hint: "잔고 +14.5만! · 절세력 +10",
        cash: 145050,
        mental: 9,
        tax: 10,
        refundBonus: 15000,
        badge: "부업 수익 + 세금 정리",
        outcome: "145,050원 입금 확인! 세전 150,000원(실수령÷0.967) 기록까지 남겨 5월 종소세 환급 준비 완료!",
        fact: "소득세법 제127조: 3.3% 원천징수 후 입금액은 세전 수입의 96.7%이므로 '실수령액 ÷ 0.967'로 역산해야 1원 오차 없이 세전 총수입이 나옵니다.",
        savedTaxTag: "freelancer",
      },
      right: {
        label: "공돈 생겼다! 기념 한턱 쏘기 (-6만)",
        hint: "순수입 +8.5만 · 멘탈 +10 · 세금 기록 패스",
        cash: 85050,
        mental: 10,
        tax: -4,
        refundBonus: 0,
        badge: "한턱 플렉스",
        outcome: "가족·친구에게 치킨 쏘고 남은 8만 5천 원은 통장에! 다만 5월 종합소득세 신고 때 원천징수 내역을 다시 찾아야 합니다.",
        fact: "근로소득 외 사업소득(3.3%)이 발생하면 다음 해 5월 종합소득세 합산 신고 대상이며, 경비·공제에 따라 원천징수 3.3% 일부를 환급받을 수 있습니다.",
        missedTaxTag: "freelancer",
      },
    },
    {
      id: "standard_130k",
      category: "표준세액공제 비교",
      isTax: true,
      icon: "shield",
      toolKey: "yearEnd",
      title: "연말정산 막판! 표준세액공제 13만 원 유리 비교",
      subtitle: "특별소득공제·월세 vs 표준세액공제 13만 자동 분기",
      body: "올해 보험료·월세 등 특별공제 항목이 많지 않은 편입니다. 표준세액공제 13만 원과 어느 쪽이 더 유리한지 시뮬레이션해볼까요?",
      left: {
        label: "시뮬레이터로 표준 13만 vs 특별공제 비교!",
        hint: "지출 ₩0 · 절세방어력 +14",
        cash: 0,
        mental: 5,
        tax: 14,
        refundBonus: 110000,
        badge: "최적 공제 선택",
        outcome: "내 급여 구간에서 결정세액이 더 낮아지는 쪽을 정확히 확인했습니다! 연말정산 고수 등극!",
        fact: "소득세법 제59조의4 제9항: 표준세액공제(연 13만 원)는 건강·고용보험료(특별소득공제) 및 월세 세액공제와 중복 불가이므로 두 모드를 비교해 유리한 쪽을 선택해야 합니다.",
        savedTaxTag: "yearEnd",
      },
      right: {
        label: "세법 용어 머리 아파… 그냥 넘기기",
        hint: "휴식 · 최적 조합 미확인",
        cash: 0,
        mental: 2,
        tax: -6,
        refundBonus: 0,
        badge: "공제 비교 패스",
        outcome: "머리를 식혔지만 본인에게 더 유리한 공제 모드를 놓칠 수 있습니다.",
        fact: "사회초년생·저연봉 구간은 특별소득공제보다 표준세액공제 13만 원 선택 시 결정세액이 10만 원 이상 줄어드는 사례도 많습니다.",
        missedTaxTag: "yearEnd",
      },
    },
    {
      id: "final_day_30",
      anchorDay: 30,
      category: "DAY 30 최종 결산",
      isTax: true,
      icon: "coin",
      toolKey: "yearEnd",
      title: "내일이면 월급날! 최후의 한정판 유혹",
      subtitle: "30일 생존의 마지막 관문 — 15만 원 지르기 vs 완주",
      body: "드디어 30일째 밤! 내일 아침이면 새 월급이 들어옵니다. '한 달 고생한 나에게 선물' 한정판 아이템(15만 원)이 눈앞에 아른거립니다.",
      left: {
        label: "끝까지 잔고 사수! 30일 완벽 피날레",
        hint: "지출 ₩0 · 절세방어력 +10 · 최종 등급 UP!",
        cash: 0,
        mental: 8,
        tax: 10,
        refundBonus: 50000,
        badge: "30일 완벽 완주!",
        outcome: "마지막 유혹마저 이겨내고 통장 잔고를 지켜냈습니다! 이제 2026 연말정산 환급까지 챙기러 갈 시간!",
        fact: "매달 월급날 전날 남은 잔고의 50%만 비상금·연금계좌로 자동 이체해도 1년 뒤 자산 그래프가 완전히 달라집니다.",
        savedTaxTag: "yearEnd",
      },
      right: {
        label: "고생한 나에게 15만 원 선물 질러!",
        hint: "잔고 -15만 (잔고 부족 시 막판 파산 주의!)",
        cash: -150000,
        mental: 15,
        tax: -4,
        refundBonus: 0,
        badge: "막판 플렉스!",
        outcome: "월급 전날 밤, 나를 위한 보상 결제 완료! 잔고가 버텨줬다면 행복한 엔딩, 아니면 아찔한 30일차 파산!",
        fact: "월말 보상 소비는 '남은 잉여 예산의 30% 이내' 원칙을 지키면 파산 없이 멘탈과 저축을 모두 잡을 수 있습니다.",
      },
    },
  ];

  /* ------------------------------------------------------------------
   * 4. Web Audio API 0원 사운드 엔진 (외부 오디오 파일 0건)
   * ------------------------------------------------------------------ */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = this._loadPref();
    }

    _loadPref() {
      try {
        const raw = window.localStorage.getItem(STORAGE_SOUND_KEY);
        return raw === null ? true : raw === "1";
      } catch {
        return true;
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      try {
        window.localStorage.setItem(STORAGE_SOUND_KEY, this.enabled ? "1" : "0");
      } catch {
        // 스토리지 제한 환경 무시
      }
    }

    _ensureCtx() {
      if (!this.enabled) return null;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch {
        return null;
      }
    }

    _tone(freqStart, freqEnd, durationSec, type = "sine", gainPeak = 0.08, delaySec = 0) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime + delaySec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
      } catch {
        // 오디오 출력 불가 환경 무시
      }
    }

    play(name) {
      if (!this.enabled) return;
      if (name === "tap") {
        this._tone(540, 340, 0.055, "triangle", 0.07);
      } else if (name === "cashOut") {
        this._tone(620, 480, 0.09, "triangle", 0.075, 0);
        this._tone(420, 290, 0.14, "sine", 0.07, 0.075);
      } else if (name === "cashIn") {
        this._tone(740, 880, 0.08, "sine", 0.075, 0);
        this._tone(1046, 1175, 0.14, "sine", 0.08, 0.07);
      } else if (name === "taxShield") {
        [523.25, 659.25, 783.99, 1046.5].forEach((hz, idx) => {
          this._tone(hz, hz * 1.01, 0.14, "triangle", 0.07, idx * 0.065);
        });
      } else if (name === "warning") {
        this._tone(240, 195, 0.12, "sawtooth", 0.055, 0);
        this._tone(240, 185, 0.14, "sawtooth", 0.055, 0.15);
      } else if (name === "bankrupt") {
        [330, 294, 262, 185].forEach((hz, idx) => {
          this._tone(hz, hz * 0.94, 0.22, "sawtooth", 0.065, idx * 0.16);
        });
      } else if (name === "victory") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((hz, idx) => {
          this._tone(hz, hz, 0.18, "triangle", 0.075, idx * 0.08);
        });
      }
    }
  }

  /* ------------------------------------------------------------------
   * 5. 순수 SVG DOM 아이콘 빌더 (createElementNS 전용)
   * ------------------------------------------------------------------ */
  function createSvgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  function buildEventIconSvg(kind) {
    const svg = createSvgEl("svg", { viewBox: "0 0 48 48", fill: "none" });
    const palette = {
      home: "#34f5c5",
      envelope: "#ff8aa0",
      taxi: "#ffd54a",
      snow: "#7dd3fc",
      phone: "#a78bfa",
      card: "#34f5c5",
      shield: "#ffd54a",
      car: "#56b4ff",
      heart: "#ff5c7a",
      gift: "#fbbf24",
      coffee: "#f59e0b",
      cart: "#60a5fa",
      coin: "#34f5c5",
    };
    const col = palette[kind] || "#34f5c5";

    if (kind === "home") {
      svg.appendChild(createSvgEl("path", { d: "M7 23L24 9l17 14", stroke: col, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("path", { d: "M12 21v17h24V21", stroke: col, "stroke-width": 3, "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("rect", { x: 20, y: 27, width: 8, height: 11, rx: 1.5, stroke: "#ffd54a", "stroke-width": 2.6 }));
    } else if (kind === "envelope") {
      svg.appendChild(createSvgEl("rect", { x: 6, y: 12, width: 36, height: 24, rx: 4, stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("path", { d: "M8 14l16 12 16-12", stroke: "#ffd54a", "stroke-width": 2.8, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (kind === "taxi" || kind === "car") {
      svg.appendChild(createSvgEl("path", { d: "M8 29l4-10h24l4 10v8H8v-8z", stroke: col, "stroke-width": 3, "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("circle", { cx: 15, cy: 37, r: 3.2, fill: "#ffd54a" }));
      svg.appendChild(createSvgEl("circle", { cx: 33, cy: 37, r: 3.2, fill: "#ffd54a" }));
      svg.appendChild(createSvgEl("rect", { x: 19, y: 12, width: 10, height: 5, rx: 1.5, fill: col }));
    } else if (kind === "snow") {
      svg.appendChild(createSvgEl("path", { d: "M24 7v34M7 24h34M12 12l24 24M36 12L12 36", stroke: col, "stroke-width": 3, "stroke-linecap": "round" }));
      svg.appendChild(createSvgEl("circle", { cx: 24, cy: 24, r: 5, fill: "#0b1528", stroke: "#ffd54a", "stroke-width": 2.6 }));
    } else if (kind === "phone") {
      svg.appendChild(createSvgEl("rect", { x: 14, y: 6, width: 20, height: 36, rx: 4, stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("line", { x1: 20, y1: 36, x2: 28, y2: 36, stroke: "#34f5c5", "stroke-width": 3, "stroke-linecap": "round" }));
      svg.appendChild(createSvgEl("circle", { cx: 24, cy: 21, r: 4, stroke: "#ffd54a", "stroke-width": 2.5 }));
    } else if (kind === "card") {
      svg.appendChild(createSvgEl("rect", { x: 6, y: 11, width: 36, height: 26, rx: 4, stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("line", { x1: 6, y1: 19, x2: 42, y2: 19, stroke: "#ffd54a", "stroke-width": 3 }));
      svg.appendChild(createSvgEl("rect", { x: 11, y: 25, width: 10, height: 6, rx: 1.5, fill: "#ffd54a" }));
    } else if (kind === "shield") {
      svg.appendChild(createSvgEl("path", { d: "M24 6l15 6v11c0 9.5-6.4 16-15 19-8.6-3-15-9.5-15-19V12l15-6z", stroke: col, "stroke-width": 3, "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("path", { d: "M17 24l5 5 10-10", stroke: "#34f5c5", "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (kind === "heart") {
      svg.appendChild(createSvgEl("path", { d: "M24 39S9 29.5 9 18.5C9 13.2 13 9.5 17.8 9.5c2.9 0 5.1 1.5 6.2 3.6 1.1-2.1 3.3-3.6 6.2-3.6 4.8 0 8.8 3.7 8.8 9 0 11-15 20.5-15 20.5z", stroke: col, "stroke-width": 3, "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("path", { d: "M17 22h4l2-4 3 8 2-4h3", stroke: "#34f5c5", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    } else if (kind === "coffee") {
      svg.appendChild(createSvgEl("path", { d: "M11 18h20v12a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9V18z", stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("path", { d: "M31 20h4a4 4 0 0 1 0 8h-4", stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("path", { d: "M17 12c0-2 2-3 2-5M24 12c0-2 2-3 2-5", stroke: "#34f5c5", "stroke-width": 2.5, "stroke-linecap": "round" }));
    } else if (kind === "cart") {
      svg.appendChild(createSvgEl("path", { d: "M7 11h6l4 18h18l4-12H15", stroke: col, "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("circle", { cx: 19, cy: 36, r: 3, fill: "#ffd54a" }));
      svg.appendChild(createSvgEl("circle", { cx: 33, cy: 36, r: 3, fill: "#ffd54a" }));
    } else {
      svg.appendChild(createSvgEl("circle", { cx: 24, cy: 24, r: 16, stroke: col, "stroke-width": 3 }));
      svg.appendChild(createSvgEl("path", { d: "M17 19l3.5 11L24 21l3.5 9L31 19", stroke: "#ffd54a", "stroke-width": 2.8, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      svg.appendChild(createSvgEl("line", { x1: 16, y1: 24, x2: 32, y2: 24, stroke: "#ffd54a", "stroke-width": 2.4, "stroke-linecap": "round" }));
    }
    return svg;
  }

  /* ------------------------------------------------------------------
   * 6. DOM 참조 & 앱 상태
   * ------------------------------------------------------------------ */
  const el = (id) => document.getElementById(id);

  const ui = {
    topBestGrade: el("top-best-grade"),
    btnSound: el("btn-sound"),
    soundIcon: el("sound-icon"),
    soundLabel: el("sound-label"),

    viewStart: el("view-start"),
    viewPlay: el("view-play"),
    viewResult: el("view-result"),

    presetGrid: el("preset-grid"),
    btnStartGame: el("btn-start-game"),

    hudDay: el("hud-day"),
    hudWeekday: el("hud-weekday"),
    hudPresetName: el("hud-preset-name"),
    btnAbortHome: el("btn-abort-home"),
    dayProgressFill: el("day-progress-fill"),
    balanceStage: el("balance-stage"),
    hudBalance: el("hud-balance"),
    hudBalanceSub: el("hud-balance-sub"),
    deltaCash: el("delta-cash"),
    deltaMental: el("delta-mental"),
    deltaTax: el("delta-tax"),

    gaugeBoxCash: el("gauge-box-cash"),
    gaugeBoxMental: el("gauge-box-mental"),
    gaugeBoxTax: el("gauge-box-tax"),
    gaugeValCash: el("gauge-val-cash"),
    gaugeValMental: el("gauge-val-mental"),
    gaugeValTax: el("gauge-val-tax"),
    gaugeFillCash: el("gauge-fill-cash"),
    gaugeFillMental: el("gauge-fill-mental"),
    gaugeFillTax: el("gauge-fill-tax"),

    cardStage: el("card-stage"),
    eventCard: el("event-card"),
    stampLeft: el("stamp-left"),
    stampRight: el("stamp-right"),
    eventCat: el("event-cat"),
    eventTaxBadge: el("event-tax-badge"),
    eventIconFrame: el("event-icon-frame"),
    eventTitle: el("event-title"),
    eventSubtitle: el("event-subtitle"),
    eventBody: el("event-body"),
    swipeHintBar: el("swipe-hint-bar"),

    choiceDock: el("choice-dock"),
    btnChoiceLeft: el("btn-choice-left"),
    btnChoiceRight: el("btn-choice-right"),
    choiceLeftLabel: el("choice-left-label"),
    choiceLeftHint: el("choice-left-hint"),
    choiceRightLabel: el("choice-right-label"),
    choiceRightHint: el("choice-right-hint"),

    receiptCard: el("receipt-card"),
    receiptKicker: el("receipt-kicker"),
    receiptBadge: el("receipt-badge"),
    receiptOutcome: el("receipt-outcome"),
    receiptChips: el("receipt-chips"),
    receiptTipBox: el("receipt-tip-box"),
    receiptTipText: el("receipt-tip-text"),
    btnNextDay: el("btn-next-day"),

    resGradeRing: el("res-grade-ring"),
    resGradeLetter: el("res-grade-letter"),
    resGradeKicker: el("res-grade-kicker"),
    resGradeTitle: el("res-grade-title"),
    resMemeLine: el("res-meme-line"),
    resDays: el("res-days"),
    resCash: el("res-cash"),
    resMental: el("res-mental"),
    resTax: el("res-tax"),
    resEstRefund: el("res-est-refund"),
    resTipsList: el("res-tips-list"),

    tabStory: el("tab-story"),
    tabFeed: el("tab-feed"),
    canvasStory: el("canvas-story"),
    canvasFeed: el("canvas-feed"),
    btnDownloadStory: el("btn-download-story"),
    btnDownloadFeed: el("btn-download-feed"),
    btnCopySummary: el("btn-copy-summary"),
    btnNativeShare: el("btn-native-share"),
    shareStatus: el("share-status"),

    funnelList: el("funnel-list"),
    btnRetrySame: el("btn-retry-same"),
    btnBackPresets: el("btn-back-presets"),
  };

  const sound = new SoundEngine();

  const state = {
    presetId: "standard",
    timeline: [],
    dayIndex: 0, // 0 ~ 29
    cash: 0,
    displayedCash: 0,
    cashAnimRaf: 0,
    mental: 75,
    taxShield: 20,
    estRefundBonus: 0,
    balanceHistory: [],
    savedTaxTags: new Set(),
    missedTaxTags: new Set(),
    encounteredTools: [],
    phase: "start", // "start" | "choice" | "receipt" | "result"
    bankruptReason: null, // null | "cash" | "mental"
    survivedDays: 0,
    lastResult: null,
    activeCardRatio: "story",
  };

  /* ------------------------------------------------------------------
   * 7. 유틸리티 & 저장소
   * ------------------------------------------------------------------ */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function formatWon(n) {
    const abs = Math.abs(Math.round(n));
    const sign = n < 0 ? "-" : "";
    return `${sign}₩${abs.toLocaleString("ko-KR")}`;
  }

  function formatWonSigned(n) {
    const r = Math.round(n);
    if (r > 0) return `+${r.toLocaleString("ko-KR")}원`;
    if (r < 0) return `-${Math.abs(r).toLocaleString("ko-KR")}원`;
    return "₩0";
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function buildTimeline() {
    const slots = new Array(TOTAL_DAYS).fill(null);
    const floating = [];
    for (const ev of SCENARIOS) {
      if (typeof ev.anchorDay === "number" && ev.anchorDay >= 1 && ev.anchorDay <= TOTAL_DAYS) {
        slots[ev.anchorDay - 1] = ev;
      } else {
        floating.push(ev);
      }
    }
    const shuffled = shuffleArray(floating);
    let ptr = 0;
    for (let i = 0; i < TOTAL_DAYS; i += 1) {
      if (!slots[i] && ptr < shuffled.length) {
        slots[i] = shuffled[ptr];
        ptr += 1;
      }
    }
    return slots;
  }

  function loadBestRecord() {
    try {
      const raw = window.localStorage.getItem(STORAGE_BEST_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveBestRecord(res) {
    const rankOrder = { S: 5, A: 4, B: 3, C: 2, F: 1 };
    const prev = loadBestRecord();
    const isBetter =
      !prev ||
      (rankOrder[res.grade] || 0) > (rankOrder[prev.grade] || 0) ||
      ((rankOrder[res.grade] || 0) === (rankOrder[prev.grade] || 0) && res.cash > (prev.cash || 0));
    if (isBetter) {
      try {
        window.localStorage.setItem(
          STORAGE_BEST_KEY,
          JSON.stringify({
            grade: res.grade,
            title: res.title,
            days: res.survivedDays,
            cash: res.cash,
          })
        );
      } catch {
        // 무시
      }
    }
    refreshBestBadge();
  }

  function refreshBestBadge() {
    const best = loadBestRecord();
    if (!best) {
      ui.topBestGrade.textContent = "도전 전";
      return;
    }
    ui.topBestGrade.textContent = `${best.grade}급 (${best.days}일)`;
  }

  function refreshSoundButton() {
    ui.btnSound.setAttribute("aria-pressed", String(sound.enabled));
    ui.soundIcon.textContent = sound.enabled ? "🔊" : "🔇";
    ui.soundLabel.textContent = sound.enabled ? "효과음 ON" : "음소거";
  }

  function showView(name) {
    ui.viewStart.hidden = name !== "start";
    ui.viewPlay.hidden = name !== "play";
    ui.viewResult.hidden = name !== "result";
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* ------------------------------------------------------------------
   * 8. 실시간 롤링 잔고 카운터 & 3대 게이지 갱신
   * ------------------------------------------------------------------ */
  function animateCashTo(targetCash) {
    if (state.cashAnimRaf) {
      window.cancelAnimationFrame(state.cashAnimRaf);
      state.cashAnimRaf = 0;
    }
    const startVal = state.displayedCash;
    const diff = targetCash - startVal;
    if (Math.abs(diff) < 10) {
      state.displayedCash = targetCash;
      ui.hudBalance.textContent = formatWon(targetCash);
      return;
    }
    const duration = 360;
    const startedAt = performance.now();

    const step = (now) => {
      const t = clamp((now - startedAt) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = Math.round(startVal + diff * eased);
      state.displayedCash = cur;
      ui.hudBalance.textContent = formatWon(cur);
      if (t < 1) {
        state.cashAnimRaf = window.requestAnimationFrame(step);
      } else {
        state.displayedCash = targetCash;
        ui.hudBalance.textContent = formatWon(targetCash);
        state.cashAnimRaf = 0;
      }
    };
    state.cashAnimRaf = window.requestAnimationFrame(step);
  }

  function updateHud(deltas = null) {
    const preset = PRESETS[state.presetId];
    const dayNum = state.dayIndex + 1;

    ui.hudDay.textContent = `DAY ${String(dayNum).padStart(2, "0")} / ${TOTAL_DAYS}`;
    ui.hudWeekday.textContent = WEEKDAYS[state.dayIndex % 7];
    ui.hudPresetName.textContent = `${preset.name} (${preset.salaryLabel})`;
    ui.hudBalanceSub.textContent = preset.fixedNote;

    const dayPct = Math.round((dayNum / TOTAL_DAYS) * 100);
    ui.dayProgressFill.style.width = `${dayPct}%`;

    animateCashTo(state.cash);

    const cashPct = clamp(Math.round((state.cash / preset.startCash) * 100), 0, 100);
    ui.gaugeValCash.textContent = `${cashPct}%`;
    ui.gaugeFillCash.style.width = `${cashPct}%`;

    ui.gaugeValMental.textContent = `${state.mental}`;
    ui.gaugeFillMental.style.width = `${state.mental}%`;

    ui.gaugeValTax.textContent = `${state.taxShield}`;
    ui.gaugeFillTax.style.width = `${state.taxShield}%`;

    const cashDanger = cashPct <= 22;
    const mentalDanger = state.mental <= 25;
    ui.balanceStage.classList.toggle("is-danger", cashDanger);
    ui.gaugeBoxCash.classList.toggle("is-danger", cashDanger);
    ui.gaugeBoxMental.classList.toggle("is-danger", mentalDanger);

    if (deltas) {
      ui.deltaCash.textContent = deltas.cash !== 0 ? formatWonSigned(deltas.cash) : "변동 없음";
      ui.deltaCash.className = `delta-pop ${deltas.cash > 0 ? "is-plus" : deltas.cash < 0 ? "is-minus" : ""}`;

      ui.deltaMental.textContent = deltas.mental !== 0 ? `${deltas.mental > 0 ? "+" : ""}${deltas.mental}` : "";
      ui.deltaMental.className = `mini-delta ${deltas.mental > 0 ? "is-plus" : "is-minus"}`;

      ui.deltaTax.textContent = deltas.tax !== 0 ? `${deltas.tax > 0 ? "+" : ""}${deltas.tax}` : "";
      ui.deltaTax.className = `mini-delta ${deltas.tax > 0 ? "is-plus" : "is-minus"}`;
    } else {
      ui.deltaCash.textContent = "";
      ui.deltaCash.className = "delta-pop";
      ui.deltaMental.textContent = "";
      ui.deltaTax.textContent = "";
    }
  }

  /* ------------------------------------------------------------------
   * 9. 게임 시작 & 일일 이벤트 렌더링
   * ------------------------------------------------------------------ */
  function startNewGame() {
    const preset = PRESETS[state.presetId];
    state.timeline = buildTimeline();
    state.dayIndex = 0;
    state.cash = preset.startCash;
    state.displayedCash = preset.startCash;
    state.mental = 75;
    state.taxShield = 20;
    state.estRefundBonus = 0;
    state.balanceHistory = [preset.startCash];
    state.savedTaxTags = new Set();
    state.missedTaxTags = new Set();
    state.encounteredTools = [];
    state.bankruptReason = null;
    state.survivedDays = 0;
    state.lastResult = null;
    state.phase = "choice";

    sound.play("tap");
    showView("play");
    ui.hudBalance.textContent = formatWon(state.cash);
    renderCurrentDay();
  }

  function renderCurrentDay() {
    const ev = state.timeline[state.dayIndex];
    state.phase = "choice";
    resetCardTransform();

    ui.eventCard.classList.toggle("is-tax-event", Boolean(ev.isTax));
    ui.eventCat.textContent = ev.category;
    ui.eventTaxBadge.hidden = !ev.isTax;
    ui.eventIconFrame.replaceChildren(buildEventIconSvg(ev.icon));
    ui.eventTitle.textContent = ev.title;
    ui.eventSubtitle.textContent = ev.subtitle;
    ui.eventBody.textContent = ev.body;

    ui.choiceLeftLabel.textContent = ev.left.label;
    ui.choiceLeftHint.textContent = ev.left.hint;
    ui.choiceRightLabel.textContent = ev.right.label;
    ui.choiceRightHint.textContent = ev.right.hint;

    ui.cardStage.hidden = false;
    ui.choiceDock.hidden = false;
    ui.receiptCard.hidden = true;
    ui.swipeHintBar.hidden = false;

    updateHud(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function applyChoice(side) {
    if (state.phase !== "choice") return;
    const ev = state.timeline[state.dayIndex];
    const preset = PRESETS[state.presetId];
    const opt = side === "left" ? ev.left : ev.right;

    state.phase = "receipt";
    const scaledEventCash =
      opt.cash < 0 ? Math.round((opt.cash * preset.spendScale) / 100) * 100 : opt.cash;
    const totalCashDelta = scaledEventCash - preset.dailyBase;

    state.cash = Math.round(state.cash + totalCashDelta);
    state.mental = clamp(state.mental + opt.mental, 0, 100);
    state.taxShield = clamp(state.taxShield + opt.tax, 0, 100);
    state.estRefundBonus += opt.refundBonus || 0;
    state.balanceHistory.push(Math.max(0, state.cash));

    if (opt.savedTaxTag) state.savedTaxTags.add(opt.savedTaxTag);
    if (opt.missedTaxTag) state.missedTaxTags.add(opt.missedTaxTag);
    if (ev.toolKey && !state.encounteredTools.includes(ev.toolKey)) {
      state.encounteredTools.push(ev.toolKey);
    }

    const isCashBankrupt = state.cash <= 0;
    const isMentalBankrupt = state.mental <= 0;

    if (isCashBankrupt || isMentalBankrupt) {
      state.bankruptReason = isCashBankrupt ? "cash" : "mental";
      state.survivedDays = state.dayIndex + 1;
      sound.play("bankrupt");
    } else if (opt.tax >= 10) {
      sound.play("taxShield");
    } else if (totalCashDelta >= 0) {
      sound.play("cashIn");
    } else if (state.cash <= preset.startCash * 0.22 || state.mental <= 25) {
      sound.play("warning");
    } else {
      sound.play("cashOut");
    }

    updateHud({
      cash: totalCashDelta,
      mental: opt.mental,
      tax: opt.tax,
    });

    // 영수증 피드백 렌더
    const dayNum = state.dayIndex + 1;
    const isBadOutcome = isCashBankrupt || isMentalBankrupt || scaledEventCash <= -120000 || opt.mental <= -10;
    ui.receiptCard.classList.toggle("is-bad", isBadOutcome);
    ui.receiptKicker.textContent = `DAY ${String(dayNum).padStart(2, "0")} 결산 영수증 (일일 기본생활비 ${formatWonSigned(-preset.dailyBase)} 포함)`;
    ui.receiptBadge.textContent = isCashBankrupt
      ? "잔고 바닥 · 파산 경보!"
      : isMentalBankrupt
        ? "멘탈 0 · 번아웃!"
        : opt.badge;
    ui.receiptOutcome.textContent = isCashBankrupt
      ? `${opt.outcome} 결국 DAY ${dayNum}에 통장 잔고가 0원 이하로 떨어졌습니다!`
      : isMentalBankrupt
        ? `${opt.outcome} 결국 DAY ${dayNum}에 직장인 멘탈이 한계에 도달해 번아웃되었습니다!`
        : opt.outcome;

    const chips = [];
    const mkChip = (label, cls) => {
      const sp = document.createElement("span");
      sp.className = `r-chip ${cls}`;
      sp.textContent = label;
      return sp;
    };
    chips.push(mkChip(`잔고 ${formatWonSigned(totalCashDelta)}`, totalCashDelta >= 0 ? "plus" : "minus"));
    if (opt.mental !== 0) {
      chips.push(mkChip(`멘탈 ${opt.mental > 0 ? "+" : ""}${opt.mental}`, opt.mental > 0 ? "plus" : "minus"));
    }
    if (opt.tax !== 0) {
      chips.push(mkChip(`절세력 ${opt.tax > 0 ? "+" : ""}${opt.tax}`, opt.tax > 0 ? "gold" : "minus"));
    }
    if (opt.refundBonus > 0) {
      chips.push(mkChip(`연말 절세 효과 +${opt.refundBonus.toLocaleString("ko-KR")}원`, "gold"));
    }
    ui.receiptChips.replaceChildren(...chips);

    if (opt.fact) {
      ui.receiptTipBox.hidden = false;
      ui.receiptTipText.textContent = opt.fact;
    } else {
      ui.receiptTipBox.hidden = true;
    }

    const isEnding = isCashBankrupt || isMentalBankrupt || state.dayIndex >= TOTAL_DAYS - 1;
    const btnSpan = ui.btnNextDay.querySelector("span");
    if (btnSpan) {
      if (isCashBankrupt || isMentalBankrupt) {
        btnSpan.textContent = `DAY ${dayNum} 파산 성적표 · 공유 카드 보기`;
      } else if (state.dayIndex >= TOTAL_DAYS - 1) {
        btnSpan.textContent = "30일 생존 완주! 최종 등급·카드 확인";
      } else {
        btnSpan.textContent = `DAY ${String(dayNum + 1).padStart(2, "0")} 출근하기 (Enter)`;
      }
    }

    ui.choiceDock.hidden = true;
    ui.swipeHintBar.hidden = true;
    ui.receiptCard.hidden = false;
    if (isEnding) {
      state.survivedDays = dayNum;
    }
    try {
      ui.btnNextDay.focus({ preventScroll: true });
    } catch {
      ui.btnNextDay.focus();
    }
  }

  function advanceDay() {
    if (state.phase !== "receipt") return;
    if (state.bankruptReason || state.dayIndex >= TOTAL_DAYS - 1) {
      finishGame();
      return;
    }
    sound.play("tap");
    state.dayIndex += 1;
    renderCurrentDay();
  }

  /* ------------------------------------------------------------------
   * 10. 최종 등급 산출 · 맞춤 절세 팁 · 퍼널 추천
   * ------------------------------------------------------------------ */
  function evaluateFinalResult() {
    const preset = PRESETS[state.presetId];
    const cashSafe = Math.max(0, state.cash);
    const cashRatio = clamp(cashSafe / preset.startCash, 0, 1.5);
    const cashScore = clamp(Math.round(cashRatio * 135), 0, 100);
    const composite = Math.round(cashScore * 0.45 + state.mental * 0.25 + state.taxShield * 0.3);

    let grade = "B";
    let title = "간당간당 생존";
    let kicker = "30일 생존 완주";
    let meme = "월급날 전날 밤 잔고 보고 안도의 한숨! 절세 한 스푼만 더하면 바로 A급입니다.";
    let accent = "#56b4ff";
    let badgeBg = "#1d4ed8";

    if (state.bankruptReason) {
      grade = "F";
      const d = state.survivedDays;
      title = `${d}일차 파산`;
      kicker = state.bankruptReason === "cash" ? "통장 잔고 0원 도달" : "멘탈 0 번아웃";
      meme =
        state.bankruptReason === "cash"
          ? `${d}일 만에 통장이 텅장이 됐습니다… 남은 ${TOTAL_DAYS - d}일은 비상금과 라면으로 버텨야 합니다!`
          : `돈 아끼다 ${d}일 차에 멘탈이 먼저 파산했습니다! 소확행 힐링 예산도 꼭 챙기세요!`;
      accent = "#ff5c7a";
      badgeBg = "#be123c";
    } else if ((composite >= 80 && cashRatio >= 0.35 && state.taxShield >= 60) || composite >= 86) {
      grade = "S";
      title = "절약의 신";
      kicker = "상위 1% 완벽 생존 완주";
      meme = "청첩장·한파·야근 폭격을 다 막아내고 2026 절세 방패까지 풀강화한 전설의 월급 마스터!";
      accent = "#34f5c5";
      badgeBg = "#0d9488";
    } else if (composite >= 65) {
      grade = "A";
      title = "월급 지킴이";
      kicker = "30일 안정 생존 완주";
      meme = "잔고·멘탈·절세 균형이 아주 탄탄합니다! 13월의 월급 환급까지 예약 완료!";
      accent = "#34f5c5";
      badgeBg = "#0f766e";
    } else if (composite >= 45) {
      grade = "B";
      title = "간당간당 생존";
      kicker = "30일 아슬아슬 완주";
      meme = "살아남긴 했는데 월말에 심장이 쫄깃했습니다! 고정비·체크카드 25% 전략만 챙겨도 대역전!";
      accent = "#ffd54a";
      badgeBg = "#b45309";
    } else {
      grade = "C";
      title = "텅장 직전";
      kicker = "30일 간신히 완주";
      meme = "월급날까지 딱 숨만 붙어 도착했습니다! 지금 당장 놓친 세액공제부터 찾아 환급받으세요!";
      accent = "#fb923c";
      badgeBg = "#c2410c";
    }

    const tips = buildCustomTips();
    return {
      grade,
      title,
      kicker,
      meme,
      accent,
      badgeBg,
      composite,
      survivedDays: state.bankruptReason ? state.survivedDays : TOTAL_DAYS,
      cash: cashSafe,
      startCash: preset.startCash,
      mental: state.mental,
      taxShield: state.taxShield,
      estRefundBonus: state.estRefundBonus,
      presetName: preset.name,
      salaryLabel: preset.salaryLabel,
      bankruptReason: state.bankruptReason,
      balanceHistory: state.balanceHistory.slice(),
      tips,
    };
  }

  function buildCustomTips() {
    const tips = [];
    if (state.missedTaxTags.has("rent")) {
      tips.push("월세 세액공제: 총급여 8,000만↓ 무주택 연 1,000만 한도(최대 18.7%)! 집주인 동의 없이 5년 경정청구 가능.");
    } else if (state.savedTaxTags.has("rent")) {
      tips.push("월세 방어 성공! 계약서·등본·이체내역 3종으로 연말정산·5년 경정청구(2021년분 2027-03-10 마감) 꼭 챙기세요.");
    }

    if (state.missedTaxTags.has("irp")) {
      tips.push("연금저축·IRP: 12월 31일 마감 전 입금 시 연 900만 한도(16.5%/13.2%)! ISA 만기 60일 내 전환 시 +300만 추가.");
    } else if (state.savedTaxTags.has("irp")) {
      tips.push("IRP 막차 탑승 훌륭합니다! 단, 결정세액 0원(면세자)이면 환급이 없으니 시뮬레이터로 한도를 먼저 확인하세요.");
    }

    if (state.missedTaxTags.has("yearEnd")) {
      tips.push("카드 25% 공식: 총급여 25% 초과분부터 체크·현금영수증(30%)으로 전환하고, 표준세액공제 13만 원 유리 여부를 비교하세요.");
    }

    if (state.missedTaxTags.has("car")) {
      tips.push("자동차세: 기한 하루 초과 시 즉시 3% 가산세! 1월 정기 연납(1/16~2/1) 직접 납부로 실효 약 4.58% 아끼세요.");
    }

    if (state.missedTaxTags.has("checkup")) {
      tips.push("2026 고향사랑기부제: 근로자 20만 원 기부 시 10~20만 구간 44% 공제(총 14.4만)+답례품 6만 = 20.4만 혜택!");
    }

    if (tips.length < 2) {
      tips.push("2026 신용카드 공제: 총급여 25% 초과분부터 체크카드(30%) 유리 · 7,000만↓ 기본 한도 300만(1자녀 350만·2자녀+ 400만).");
    }
    if (tips.length < 3) {
      tips.push("연말정산 환급액은 기납부세액 한도 내 돌려받으므로 2026 연말정산 통합 시뮬레이터로 미리 체크하세요.");
    }
    return tips.slice(0, 3);
  }

  function selectFunnelTools() {
    const order = [];
    const pushUnique = (key) => {
      if (FUNNEL_TOOLS[key] && !order.includes(key)) order.push(key);
    };

    // 놓친 절세 태그 우선 연결
    for (const tag of state.missedTaxTags) pushUnique(tag);
    // 핵심 3대 필수 퍼널 보장
    pushUnique("yearEnd");
    pushUnique("rent");
    pushUnique("quiz");
    // 플레이 중 마주친 세법 도구 보충
    for (const tag of state.savedTaxTags) pushUnique(tag);
    for (const tag of state.encounteredTools) pushUnique(tag);

    return order.slice(0, 4).map((k) => FUNNEL_TOOLS[k]);
  }

  function renderFunnelCards() {
    const tools = selectFunnelTools();
    const cards = tools.map((tool) => {
      const a = document.createElement("a");
      a.className = "funnel-card";
      a.href = tool.url;
      a.target = "_blank";
      a.rel = "noopener";

      const body = document.createElement("div");
      body.className = "funnel-card-body";

      const tag = document.createElement("span");
      tag.className = "funnel-tag";
      tag.textContent = tool.tag;

      const title = document.createElement("strong");
      title.className = "funnel-title";
      title.textContent = tool.title;

      const desc = document.createElement("p");
      desc.className = "funnel-desc";
      desc.textContent = tool.desc;

      body.appendChild(tag);
      body.appendChild(title);
      body.appendChild(desc);

      const go = document.createElement("span");
      go.className = "funnel-go";
      go.textContent = "무료 계산 →";

      a.appendChild(body);
      a.appendChild(go);
      return a;
    });
    ui.funnelList.replaceChildren(...cards);
  }

  function finishGame() {
    state.phase = "result";
    const res = evaluateFinalResult();
    state.lastResult = res;
    saveBestRecord(res);

    if (!res.bankruptReason) {
      sound.play("victory");
    }

    ui.resGradeRing.classList.toggle("grade-f", res.grade === "F");
    ui.resGradeLetter.textContent = `${res.grade}급`;
    ui.resGradeLetter.style.color = res.accent;
    ui.resGradeKicker.textContent = `${res.presetName} (${res.salaryLabel}) · ${res.kicker}`;
    ui.resGradeTitle.textContent = `${res.grade}급 · ${res.title}`;
    ui.resMemeLine.textContent = res.meme;

    ui.resDays.textContent = `${res.survivedDays} / ${TOTAL_DAYS}일`;
    ui.resCash.textContent = formatWon(res.cash);
    ui.resMental.textContent = `${res.mental} / 100`;
    ui.resTax.textContent = `${res.taxShield} / 100`;
    ui.resEstRefund.textContent = `확보한 연말 절세 포인트 +${res.estRefundBonus.toLocaleString("ko-KR")}원`;

    const tipNodes = res.tips.map((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      return li;
    });
    ui.resTipsList.replaceChildren(...tipNodes);

    renderFunnelCards();
    drawStoryCard(res);
    drawFeedCard(res);
    setCardPreviewRatio("story");

    ui.shareStatus.textContent = "";
    ui.btnNativeShare.hidden = typeof navigator.share !== "function";

    showView("result");
  }

  /* ------------------------------------------------------------------
   * 11. 순수 Canvas API 바이럴 공유 카드 2종 (1080×1920 & 1080×1080)
   * ------------------------------------------------------------------ */
  const CANVAS_FONT = '"Pretendard","SUIT","Noto Sans KR","Malgun Gothic",sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    let truncated = false;

    for (let i = 0; i < words.length; i += 1) {
      const word = words[i];
      const candidate = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW) {
        cur = candidate;
        continue;
      }
      if (cur) {
        lines.push(cur);
        if (lines.length >= maxLines) {
          truncated = true;
          cur = "";
          break;
        }
        cur = "";
      }
      if (ctx.measureText(word).width <= maxW) {
        cur = word;
      } else {
        // 단일 어절이 maxW보다 긴 경우만 문자 단위 분할
        let chunk = "";
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width > maxW && chunk) {
            lines.push(chunk);
            if (lines.length >= maxLines) {
              truncated = true;
              chunk = "";
              break;
            }
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        if (truncated) break;
        cur = chunk;
      }
    }

    if (!truncated && cur) {
      if (lines.length < maxLines) {
        lines.push(cur);
      } else {
        truncated = true;
      }
    }

    if (truncated && lines.length > 0) {
      let last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) {
        last = last.slice(0, -1);
      }
      lines[lines.length - 1] = `${last}…`;
    }
    return lines;
  }

  function drawSparkline(ctx, history, x, y, w, h, maxVal, accentColor, isBankrupt) {
    roundRectPath(ctx, x, y, w, h, 24);
    ctx.fillStyle = "rgba(8, 15, 29, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 가로 보조선 3줄
    ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 3; i += 1) {
      const gy = y + 54 + ((h - 84) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x + 28, gy);
      ctx.lineTo(x + w - 28, gy);
      ctx.stroke();
    }

    ctx.fillStyle = "#94a3b8";
    ctx.font = `700 22px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("30일 통장 잔고 생존 곡선", x + 32, y + 40);

    ctx.fillStyle = accentColor;
    ctx.textAlign = "right";
    ctx.fillText(
      `시작 ${formatWon(history[0] || maxVal)} → 최종 ${formatWon(history[history.length - 1] || 0)}`,
      x + w - 32,
      y + 40
    );

    const padX = 36;
    const padTop = 68;
    const padBot = 30;
    const plotW = w - padX * 2;
    const plotH = h - padTop - padBot;
    const topMax = Math.max(maxVal * 1.12, ...history, 100000);
    const pts = history.map((val, idx) => {
      const px = x + padX + (plotW * idx) / TOTAL_DAYS;
      const py = y + padTop + plotH * (1 - clamp(val / topMax, 0, 1));
      return { px, py };
    });

    if (pts.length >= 2) {
      // 영역 그라데이션
      const areaGrad = ctx.createLinearGradient(0, y + padTop, 0, y + h - padBot);
      areaGrad.addColorStop(0, isBankrupt ? "rgba(255, 92, 122, 0.34)" : "rgba(52, 245, 197, 0.34)");
      areaGrad.addColorStop(1, "rgba(8, 15, 29, 0.02)");

      ctx.beginPath();
      ctx.moveTo(pts[0].px, y + h - padBot);
      pts.forEach((p) => ctx.lineTo(p.px, p.py));
      ctx.lineTo(pts[pts.length - 1].px, y + h - padBot);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // 꺾은선
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.px, p.py);
        else ctx.lineTo(p.px, p.py);
      });
      ctx.strokeStyle = isBankrupt ? "#ff5c7a" : "#34f5c5";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      // 마지막 점 강조
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(last.px, last.py, 11, 0, Math.PI * 2);
      ctx.fillStyle = isBankrupt ? "#ff5c7a" : "#ffd54a";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#080f1d";
      ctx.stroke();
    }
    ctx.textAlign = "left";
  }

  function drawStoryCard(res) {
    const canvas = ui.canvasStory;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1920;

    // 배경 그라데이션 + 네온 글로우
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#071020");
    bg.addColorStop(0.5, "#0d1c36");
    bg.addColorStop(1, "#060b16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const orbA = ctx.createRadialGradient(180, 320, 20, 180, 320, 420);
    orbA.addColorStop(0, res.grade === "F" ? "rgba(255,92,122,0.28)" : "rgba(52,245,197,0.24)");
    orbA.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = orbA;
    ctx.fillRect(0, 0, W, H);

    const orbB = ctx.createRadialGradient(900, 1480, 20, 900, 1480, 440);
    orbB.addColorStop(0, "rgba(255,213,74,0.18)");
    orbB.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = orbB;
    ctx.fillRect(0, 0, W, H);

    // Safe Zone 상단 여백(180px) 고려 헤더
    roundRectPath(ctx, 72, 168, 430, 58, 29);
    ctx.fillStyle = "rgba(52, 245, 197, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(52, 245, 197, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#34f5c5";
    ctx.font = `800 26px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("AI태식이네 · donhanip.kr", 104, 206);

    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 26px ${CANVAS_FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(`${res.presetName} · ${res.salaryLabel}`, W - 72, 206);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 32px ${CANVAS_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("《내 월급의 마지막 30일》 생존 성적표", W / 2, 292);

    // 대형 등급 엠블럼
    ctx.beginPath();
    ctx.arc(W / 2, 466, 118, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 29, 56, 0.92)";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = res.accent;
    ctx.stroke();

    ctx.fillStyle = res.accent;
    ctx.font = `900 108px ${CANVAS_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(`${res.grade}급`, W / 2, 504);

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 66px ${CANVAS_FONT}`;
    ctx.fillText(res.title, W / 2, 668);

    ctx.font = `600 30px ${CANVAS_FONT}`;
    ctx.fillStyle = "#cbd5e1";
    const memeLines = wrapLines(ctx, res.meme, 900, 2);
    memeLines.forEach((ln, idx) => {
      ctx.fillText(ln, W / 2, 728 + idx * 44);
    });

    // 4대 핵심 지표 2x2 그리드
    const metrics = [
      { label: "생존 일수", val: `${res.survivedDays} / ${TOTAL_DAYS}일`, color: "#ffffff" },
      { label: "최종 통장 잔고", val: formatWon(res.cash), color: res.cash > 0 ? "#34f5c5" : "#ff5c7a" },
      { label: "최종 멘탈 지수", val: `${res.mental} / 100`, color: "#ff8aa0" },
      { label: "2026 절세방어력", val: `${res.taxShield} / 100`, color: "#ffd54a" },
    ];
    metrics.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 72 + col * 482;
      const by = 824 + row * 164;
      roundRectPath(ctx, bx, by, 454, 142, 22);
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = `700 24px ${CANVAS_FONT}`;
      ctx.textAlign = "left";
      ctx.fillText(m.label, bx + 30, by + 48);

      ctx.fillStyle = m.color;
      ctx.font = `900 44px ${CANVAS_FONT}`;
      ctx.fillText(m.val, bx + 30, by + 110, 394);
    });

    // 30일 잔고 스파크라인
    drawSparkline(ctx, res.balanceHistory, 72, 1170, 936, 250, res.startCash, res.accent, res.grade === "F");

    // 맞춤 2026 절세 팁 박스
    roundRectPath(ctx, 72, 1442, 936, 236, 24);
    ctx.fillStyle = "rgba(255, 213, 74, 0.1)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 213, 74, 0.42)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 26px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("🛡️ 내 플레이 맞춤 2026 절세 처방", 104, 1490);

    ctx.font = `600 23px ${CANVAS_FONT}`;
    ctx.fillStyle = "#f1f5f9";
    const tip1 = wrapLines(ctx, `• ${res.tips[0] || ""}`, 868, 2);
    tip1.forEach((ln, idx) => ctx.fillText(ln, 104, 1532 + idx * 32));
    const tip2StartY = 1532 + tip1.length * 32 + 12;
    const tip2 = wrapLines(ctx, `• ${res.tips[1] || ""}`, 868, 2);
    tip2.forEach((ln, idx) => ctx.fillText(ln, 104, tip2StartY + idx * 32));

    // Safe Zone 하단 워터마크
    ctx.fillStyle = "#34f5c5";
    ctx.font = `900 32px ${CANVAS_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("친구야, 넌 월급으로 며칠 버틸 수 있어?", W / 2, 1742);

    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 28px ${CANVAS_FONT}`;
    ctx.fillText("AI태식이네 · donhanip.kr/tools/salary-survival/", W / 2, 1790);

    ctx.fillStyle = "rgba(203, 213, 225, 0.7)";
    ctx.font = `600 21px ${CANVAS_FONT}`;
    ctx.fillText("무료 플레이 · 로그인/개인정보 0건 · 2026 현행 법령 참고용", W / 2, 1834);
  }

  function drawFeedCard(res) {
    const canvas = ui.canvasFeed;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1080;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#071020");
    bg.addColorStop(0.55, "#0f203d");
    bg.addColorStop(1, "#070c17");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(900, 160, 20, 900, 160, 420);
    glow.addColorStop(0, res.grade === "F" ? "rgba(255,92,122,0.28)" : "rgba(52,245,197,0.25)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 상단 브랜드 바
    roundRectPath(ctx, 56, 52, 412, 52, 26);
    ctx.fillStyle = "rgba(52, 245, 197, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(52, 245, 197, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#34f5c5";
    ctx.font = `800 24px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("AI태식이네 · donhanip.kr", 84, 87);

    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 24px ${CANVAS_FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(`내 월급의 마지막 30일 · ${res.salaryLabel}`, W - 56, 87);

    // 등급 배지 + 타이틀 행
    roundRectPath(ctx, 56, 134, 176, 140, 26);
    ctx.fillStyle = "rgba(15, 29, 56, 0.95)";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = res.accent;
    ctx.stroke();

    ctx.fillStyle = res.accent;
    ctx.font = `900 72px ${CANVAS_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(`${res.grade}급`, 144, 228);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 54px ${CANVAS_FONT}`;
    ctx.fillText(res.title, 258, 194, 760);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = `600 25px ${CANVAS_FONT}`;
    const memeLines = wrapLines(ctx, res.meme, 760, 2);
    memeLines.forEach((ln, idx) => ctx.fillText(ln, 258, 240 + idx * 34));

    // 4대 지표 한 줄 카드
    const stats = [
      { k: "생존 일수", v: `${res.survivedDays}/${TOTAL_DAYS}일`, c: "#ffffff" },
      { k: "최종 잔고", v: formatWon(res.cash), c: res.cash > 0 ? "#34f5c5" : "#ff5c7a" },
      { k: "멘탈", v: `${res.mental}/100`, c: "#ff8aa0" },
      { k: "절세력", v: `${res.taxShield}/100`, c: "#ffd54a" },
    ];
    stats.forEach((st, idx) => {
      const bx = 56 + idx * 246;
      roundRectPath(ctx, bx, 306, 230, 114, 18);
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = `700 20px ${CANVAS_FONT}`;
      ctx.fillText(st.k, bx + 20, 344);

      ctx.fillStyle = st.c;
      ctx.font = `900 32px ${CANVAS_FONT}`;
      ctx.fillText(st.v, bx + 20, 394, 194);
    });

    // 스파크라인
    drawSparkline(ctx, res.balanceHistory, 56, 444, 968, 240, res.startCash, res.accent, res.grade === "F");

    // 절세 팁 박스
    roundRectPath(ctx, 56, 704, 968, 234, 22);
    ctx.fillStyle = "rgba(255, 213, 74, 0.1)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 213, 74, 0.38)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 24px ${CANVAS_FONT}`;
    ctx.fillText("🛡️ 2026 맞춤 절세 팁", 86, 748);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = `600 22px ${CANVAS_FONT}`;
    const ft1 = wrapLines(ctx, `• ${res.tips[0] || ""}`, 904, 2);
    ft1.forEach((ln, idx) => ctx.fillText(ln, 86, 790 + idx * 32));
    const ft2StartY = 790 + ft1.length * 32 + 12;
    const ft2 = wrapLines(ctx, `• ${res.tips[1] || ""}`, 904, 2);
    ft2.forEach((ln, idx) => ctx.fillText(ln, 86, ft2StartY + idx * 32));

    // 하단 워터마크
    ctx.fillStyle = "#ffd54a";
    ctx.font = `800 26px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("AI태식이네 · donhanip.kr/tools/salary-survival/", 56, 996);

    ctx.fillStyle = "#34f5c5";
    ctx.font = `800 24px ${CANVAS_FONT}`;
    ctx.textAlign = "right";
    ctx.fillText("넌 며칠까지 버틸 수 있어?", W - 56, 996);

    ctx.fillStyle = "rgba(203, 213, 225, 0.68)";
    ctx.font = `600 19px ${CANVAS_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("무료 웹게임 · 로그인/개인정보 0건 · 2026 현행 법령 참고용", 56, 1034);
  }

  function setCardPreviewRatio(ratio) {
    state.activeCardRatio = ratio;
    const isStory = ratio === "story";
    ui.canvasStory.hidden = !isStory;
    ui.canvasFeed.hidden = isStory;
    ui.tabStory.classList.toggle("is-active", isStory);
    ui.tabStory.setAttribute("aria-selected", String(isStory));
    ui.tabFeed.classList.toggle("is-active", !isStory);
    ui.tabFeed.setAttribute("aria-selected", String(!isStory));
  }

  function downloadCanvasPng(canvas, filename, label) {
    const fallbackDataUrl = () => {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        ui.shareStatus.textContent = `${label} PNG 저장 완료!`;
      } catch {
        ui.shareStatus.textContent = "이미지 저장 중 브라우저 제한이 발생했습니다.";
      }
    };

    if (typeof canvas.toBlob !== "function") {
      fallbackDataUrl();
      return;
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        fallbackDataUrl();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1800);
      ui.shareStatus.textContent = `${label} PNG 저장 완료! (${canvas.width}×${canvas.height})`;
    }, "image/png");
  }

  /* ------------------------------------------------------------------
   * 12. 스와이프 제스처(터치·마우스 드래그) + 키보드 이벤트 바인딩
   * ------------------------------------------------------------------ */
  let dragActive = false;
  let dragStartX = 0;
  let dragDeltaX = 0;

  function resetCardTransform() {
    dragActive = false;
    dragDeltaX = 0;
    ui.eventCard.classList.remove("is-dragging", "tilt-left", "tilt-right");
    ui.eventCard.style.transform = "";
    ui.stampLeft.style.opacity = "0";
    ui.stampRight.style.opacity = "0";
  }

  function bindSwipeGestures() {
    const card = ui.eventCard;
    card.addEventListener("pointerdown", (e) => {
      if (state.phase !== "choice") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragActive = true;
      dragStartX = e.clientX;
      dragDeltaX = 0;
      card.classList.add("is-dragging");
      if (card.setPointerCapture) {
        try {
          card.setPointerCapture(e.pointerId);
        } catch {
          // 무시
        }
      }
    });

    card.addEventListener("pointermove", (e) => {
      if (!dragActive || state.phase !== "choice") return;
      dragDeltaX = e.clientX - dragStartX;
      const rot = clamp(dragDeltaX * 0.055, -14, 14);
      card.style.transform = `translateX(${dragDeltaX}px) rotate(${rot}deg)`;

      const progress = clamp(Math.abs(dragDeltaX) / 80, 0, 1);
      if (dragDeltaX < -12) {
        card.classList.add("tilt-left");
        card.classList.remove("tilt-right");
        ui.stampLeft.style.opacity = String(progress);
        ui.stampRight.style.opacity = "0";
      } else if (dragDeltaX > 12) {
        card.classList.add("tilt-right");
        card.classList.remove("tilt-left");
        ui.stampRight.style.opacity = String(progress);
        ui.stampLeft.style.opacity = "0";
      } else {
        card.classList.remove("tilt-left", "tilt-right");
        ui.stampLeft.style.opacity = "0";
        ui.stampRight.style.opacity = "0";
      }
    });

    const endDrag = () => {
      if (!dragActive) return;
      const finalDx = dragDeltaX;
      resetCardTransform();
      if (state.phase !== "choice") return;
      if (finalDx <= -72) {
        applyChoice("left");
      } else if (finalDx >= 72) {
        applyChoice("right");
      }
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);
  }

  function bindEvents() {
    ui.btnSound.addEventListener("click", () => {
      sound.setEnabled(!sound.enabled);
      refreshSoundButton();
      if (sound.enabled) sound.play("tap");
    });

    ui.presetGrid.querySelectorAll(".preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.preset;
        if (!pid || !PRESETS[pid]) return;
        state.presetId = pid;
        ui.presetGrid.querySelectorAll(".preset-card").forEach((other) => {
          const active = other === btn;
          other.classList.toggle("is-selected", active);
          other.setAttribute("aria-pressed", String(active));
        });
        sound.play("tap");
      });
    });

    ui.btnStartGame.addEventListener("click", startNewGame);

    ui.btnAbortHome.addEventListener("click", () => {
      sound.play("tap");
      state.phase = "start";
      showView("start");
    });

    ui.btnChoiceLeft.addEventListener("click", () => applyChoice("left"));
    ui.btnChoiceRight.addEventListener("click", () => applyChoice("right"));
    ui.btnNextDay.addEventListener("click", advanceDay);

    ui.tabStory.addEventListener("click", () => {
      sound.play("tap");
      setCardPreviewRatio("story");
    });
    ui.tabFeed.addEventListener("click", () => {
      sound.play("tap");
      setCardPreviewRatio("feed");
    });

    ui.btnDownloadStory.addEventListener("click", () => {
      sound.play("tap");
      const g = state.lastResult?.grade || "S";
      downloadCanvasPng(
        ui.canvasStory,
        `ai-taesik-salary-survival-story-${g}-1080x1920.png`,
        "9:16 인스타 스토리 카드"
      );
    });

    ui.btnDownloadFeed.addEventListener("click", () => {
      sound.play("tap");
      const g = state.lastResult?.grade || "S";
      downloadCanvasPng(
        ui.canvasFeed,
        `ai-taesik-salary-survival-feed-${g}-1080x1080.png`,
        "1:1 피드 공유 카드"
      );
    });

    ui.btnCopySummary.addEventListener("click", async () => {
      const res = state.lastResult;
      if (!res) return;
      sound.play("tap");
      const summary = [
        `[AI태식이네 · 내 월급의 마지막 30일]`,
        `캐릭터: ${res.presetName} (${res.salaryLabel})`,
        `결과: ${res.grade}급 · ${res.title} (${res.survivedDays}/${TOTAL_DAYS}일 생존)`,
        `최종 잔고 ${formatWon(res.cash)} | 멘탈 ${res.mental}/100 | 절세방어력 ${res.taxShield}/100`,
        `도전하기 👉 https://donhanip.kr/tools/salary-survival/`,
      ].join("\n");
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(summary);
          ui.shareStatus.textContent = "텍스트 결과를 클립보드에 복사했습니다! 카톡·스레드에 바로 붙여넣으세요.";
        } else {
          ui.shareStatus.textContent = "브라우저 클립보드 복사 미지원 환경입니다. PNG 카드를 저장해 공유해 주세요.";
        }
      } catch {
        ui.shareStatus.textContent = "클립보드 복사가 제한되었습니다. PNG 카드 저장을 이용해 주세요.";
      }
    });

    ui.btnNativeShare.addEventListener("click", () => {
      const res = state.lastResult;
      if (!res || typeof navigator.share !== "function") return;
      const targetCanvas = state.activeCardRatio === "story" ? ui.canvasStory : ui.canvasFeed;
      targetCanvas.toBlob(async (blob) => {
        if (!blob) return;
        const title = `내 월급의 마지막 30일 결과: ${res.grade}급 ${res.title} (${res.survivedDays}일 생존)`;
        try {
          const file = new File([blob], "ai-taesik-salary-survival.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title,
              url: "https://donhanip.kr/tools/salary-survival/",
              files: [file],
            });
          } else {
            await navigator.share({ title, url: "https://donhanip.kr/tools/salary-survival/" });
          }
          ui.shareStatus.textContent = "공유 시트를 열었습니다!";
        } catch {
          ui.shareStatus.textContent = "공유가 취소되었습니다.";
        }
      }, "image/png");
    });

    ui.btnRetrySame.addEventListener("click", startNewGame);
    ui.btnBackPresets.addEventListener("click", () => {
      sound.play("tap");
      state.phase = "start";
      showView("start");
    });

    document.addEventListener("keydown", (evt) => {
      if (state.phase === "choice") {
        if (evt.key === "ArrowLeft" || evt.key === "a" || evt.key === "A" || evt.key === "1") {
          evt.preventDefault();
          applyChoice("left");
        } else if (evt.key === "ArrowRight" || evt.key === "d" || evt.key === "D" || evt.key === "2") {
          evt.preventDefault();
          applyChoice("right");
        }
      } else if (state.phase === "receipt") {
        if (evt.key === "Enter" || evt.key === " ") {
          evt.preventDefault();
          advanceDay();
        }
      }
    });

    bindSwipeGestures();
  }

  function init() {
    refreshSoundButton();
    refreshBestBadge();
    bindEvents();
    showView("start");
  }

  init();
})();
