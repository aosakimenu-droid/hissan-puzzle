function normalizeBackgroundQuest(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    progress: Math.max(0, Math.min(49, Number(source.progress || 0))),
    unlockedStage: Math.max(1, Math.min(90, Number(source.unlockedStage || 1))),
    selected: Math.max(1, Math.min(30, Number(source.selected || 1))),
  };
}

// An unreadable store must never be overwritten with the in-memory defaults.
let progressStorageFailed = false;

function warnAboutStorage() {
  progressStorageFailed = true;
  const notice = document.querySelector("#storageNotice");
  if (notice) {
    notice.textContent = "この端末に記録を保存できません。今の画面で練習は続けられますが、閉じると今回の記録は残りません。";
    notice.hidden = false;
  }
}

function readProgress(key) {
  if (progressStorageFailed) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    warnAboutStorage();
    return null;
  }
}

const startingDay = todayKey();
const state = {
  trialMode: false,
  kukuTable: 0,
  kukuDeck: [],
  sessionRemaining: 0,
  sessionCoins: 0,
  mode: "auto",
  level: 1,
  course: "autoAdventure",
  problem: null,
  steps: [],
  stepIndex: 0,
  customProblem: null,
  reviewMode: false,
  hintLevel: 0,
  problemMistakes: 0,
  answerShown: false,
  streak: Number(readProgress("hp_streak") || 0),
  stars: Number(readProgress("hp_stars") || 0),
  coins: Number(readProgress("hp_coins") || 0),
  solvedDay: startingDay,
  solvedToday: Number(readProgress(startingDay) || 0),
  settings: loadJson("hp_settings", { dailyGoal: 3, focus: "all", sound: false }),
  history: loadJson("hp_history", []),
  weak: loadJson("hp_weak", {}),
  reviewProblems: loadJson("hp_review_problems", {}),
  rewards: loadJson("hp_rewards", []),
  stickers: loadJson("hp_stickers", {}),
  gachaCollection: loadJson("hp_gacha_collection", {}),
  gachaFragments: Number(readProgress("hp_gacha_fragments") || 0),
  selectedCompanion: readProgress("hp_selected_companion") || "main",
  rewardFilter: readProgress("hp_reward_filter") || "all",
  treasureProgress: Number(readProgress("hp_treasure_progress") || 0),
  autoProgress: loadJson("hp_auto_progress", { stage: 0, clears: 0, noMiss: 0, misses: 0 }),
  backgroundQuest: normalizeBackgroundQuest(loadJson("hp_background_quest", null)),
  lastGachaPrize: null,
  gachaRolling: false,
  lastPraise: "",
};

// Earlier builds counted completed 九九 problems under a key the album never displayed.
if (state.stickers.fill > 0 && state.stickers.spark == null) {
  state.stickers.spark = Number(state.stickers.fill);
}

const viewHistory = [];

function setText(selector, text) {
  const element = document.querySelector(selector);
  if (element) element.textContent = text;
}

function setAllText(selector, text) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = text;
  });
}

function applyJapaneseLabels() {
  setText(".daily-card.soft .eyebrow", "いまのコイン");
  setText(".daily-card.reward-preview .eyebrow", "コレクション");
  setText(".daily-card.reward-preview h2", "まだこれから");
  setText(".daily-card.reward-preview p:not(.eyebrow)", "ガチャでキャラ景品を集めよう。");
  setText(".daily-card.reward-preview button", "ごほうびを見る");
  setText(".journey-card .eyebrow", "九九とどけもの");
  setText(".journey-card button", "九九あなうめへ");
  setText(".home-secondary-actions [data-nav='review']", "ふくしゅう");
  setText(".home-secondary-actions [data-nav='parent']", "親モード");

  setAllText("[data-nav='home']", "ホームにもどる");
  setAllText("[data-nav='challenge']", "問題を解く");
  setAllText("[data-nav='rewards']", "コレクションを見る");
  setText(".gacha-copy .eyebrow", "キャラガチャ");
  setText(".gacha-copy h2", "どの子が出るかな？");
  setText(".gacha-copy .large-copy", "問題をといてためたコインで、キャラをおむかえ。どの子が出るかは、お楽しみ！");
  setText("#gachaButton", "ガチャをまわす");

  setText(".course-select-hero .eyebrow", "コース選択");
  setText(".course-select-hero .view-title", "どの練習をする？");
  setText(".course-select-hero p:not(.eyebrow)", "迷ったらレベルアップチャレンジ。自分で選ぶ時は、かけ算・わり算・九九あなうめから選べます。");
  const courseLabels = {
    autoAdventure: ["レベルアップチャレンジ", "今のステージから進んで、かけ算もわり算もレベルアップ"],
    starter: ["ひとけたスタート", "1けた×1けたから筆算に慣れる"],
    multiplyFill: ["九九あなうめ", "かくれた数を見つけてコインをためる"],
    multiplyForest: ["くり上がりの森", "2けた×1けた、くり上がり"],
    multiplyMountain: ["二けた橋", "2けた×2けたに挑戦"],
    multiplyCastle: ["かけ算マスター城", "3けた×3けたを攻略"],
    divideRiver: ["わり算スタート", "あまりなしの基本"],
    divideCave: ["あまりの池", "あまりまで考える"],
    divideSky: ["わり算マスター城", "大きい数のわり算に挑戦"],
    mixAdventure: ["ミックスチャレンジ", "かけ算とわり算がいろいろ出る"],
  };
  Object.entries(courseLabels).forEach(([key, [title, text]]) => {
    setText(`.course-card[data-course="${key}"] strong`, title);
    setText(`.course-card[data-course="${key}"] span`, text);
  });

  setText(".challenge-view .page-nav [data-nav='home']", "ホームにもどる");
  setText(".challenge-view .top-bar .eyebrow", "計算チャレンジ");
  setText(".challenge-view .top-bar .view-title", "オレンジのマスだけ、順番にうめよう");
  setText(".score-board div:nth-child(1) .score-label", "ノーミス");
  setText(".score-board div:nth-child(2) .score-label", "コイン");
  setText(".score-board div:nth-child(3) .score-label", "ランク");
  setText("#rankTitle", "見習い");
  setText(".course-head .eyebrow", "いまのコース");
  setText("#activeCourseTitle", "レベルアップチャレンジ");
  setText("#toggleCourses", "コース変更");
  setText(".mission-panel h2", "コインのきろく");
  setText(".combo-panel .eyebrow", "ノーミスボーナス");
  setText("#coachMessage", "オレンジのマスだけ見れば大丈夫。ゆっくり進もう。");
  setText("#problemType", "かけ算");
  setText("#problemTitle", "問題を作っています");
  setText("#hintButton", "ヒント");
  setText(".stage-status-main span", "いま");
  setText(".stage-status-item:nth-child(2) span", "宝箱まで");
  setText(".stage-status-item:nth-child(3) span", "ガチャまで");
  setText(".play-reward-panel .eyebrow", "ガチャまで");
  setText("#checkButton", "このマスを確認");
  setText("#showAnswerButton", "答えを見る");
  setText("[data-action='back']", "消す");
  setText("[data-action='hint']", "ヒント");

  setText(".rewards-view .section-head .eyebrow", "コレクション");
  setText(".rewards-view .section-head h2", "キャラコレクションと練習シール");
  setText("#nextRewardText", "問題を解いてコインをためると、ガチャでキャラ景品が増えていきます。");
  setText(".review-view .section-head .eyebrow", "ふくしゅう部屋");
  setText(".review-view .section-head h2", "苦手ステージに挑戦");
  setText("#weakPointText", "まだ苦手記録はありません。");
  setText("#reviewButton", "復習をはじめる");
  setText(".parent-view .section-head .eyebrow", "親モード");
  setText(".parent-view .section-head h2", "今日の学習レポート");
  setText("#parentReviewButton", "復習へ");

  setText("#stageUpOverlay .eyebrow", "ステージアップ");
  setText("#stageUpTitle", "新しいステージへ！");
  setText("#stageUpText", "ここから少しだけレベルアップします。");
  setText("#stageUpBonus", "+50コイン");
  setText("#rewardToast .eyebrow", "コインをゲット");
  setText("#rewardToastTitle", "コインをもらえたよ");
  setText("#rewardToastText", "ガチャまで近づきました。");
}

const CHARACTER_IMAGES = {
  main: "assets/characters/character-main.webp",
  happy: "assets/characters/character-happy.webp",
  thinking: "assets/characters/character-thinking.webp",
  cheer: "assets/characters/character-cheer.webp",
};

const GACHA_COST = 100;
const RARITY_ORDER = ["N", "R", "SR", "UR"];
const RARITY_CONFIG = {
  N: { label: "ノーマル", rate: 55, duplicateFragments: 1, exchangeCost: 3 },
  R: { label: "レア", rate: 30, duplicateFragments: 2, exchangeCost: 8 },
  SR: { label: "スーパーレア", rate: 12, duplicateFragments: 5, exchangeCost: 18 },
  UR: { label: "ウルトラレア", rate: 3, duplicateFragments: 10, exchangeCost: 40 },
};
const TREASURE_INTERVAL = 3;
const BACKGROUND_QUEST_STEP = 50;
const STAGE_UP_BONUS = 50;
const NEXT_PROBLEM_DELAY = 900;
const REWARD_PROBLEM_DELAY = 1500;
const STAGE_UP_PROBLEM_DELAY = 2700;

const BACKGROUND_NAMES = [
  "ひみつの森",
  "すうじの川",
  "くり上がり山",
  "クリスタルどうくつ",
  "ほしぞらキャンプ",
  "おかしの町",
  "まほう図書館",
  "うみべの学校",
  "にじの空島",
  "スターライトロード",
  "にじの花畑",
  "こおりのお城",
  "ふんすい広場",
  "時計塔の町",
  "気球の丘",
  "宝さがしビーチ",
  "花火の夜空",
  "ゆめの駅",
  "ほたるの湖",
  "のうじょうの道",
  "月夜の庭園",
  "夕やけオアシス",
  "宝石の橋",
  "さくら並木",
  "ひまわり畑",
  "オーロラ雪原",
  "まほうの研究室",
  "銀河の花道",
  "にじのゲート",
  "お祝いキャッスル",
];

const BACKGROUND_FRAMES = [
  { level: 1, name: "ノーマル", className: "frame-normal" },
  { level: 2, name: "キラキラ", className: "frame-sparkle" },
  { level: 3, name: "ゴールド", className: "frame-gold" },
];

const BACKGROUND_REWARDS = BACKGROUND_NAMES.map((name, index) => ({
  id: index + 1,
  name,
  image: `assets/backgrounds/quest-v1-16x9/background${String(index + 1).padStart(3, "0")}.webp`,
}));

const els = {
  heroPanel: document.querySelector(".forest"),
  modeButtons: document.querySelectorAll(".mode-button"),
  courseButtons: document.querySelectorAll(".course-card"),
  courseControls: document.querySelector(".course-controls"),
  toggleCourses: document.querySelector("#toggleCourses"),
  level: document.querySelector("#level"),
  hintButton: document.querySelector("#hintButton"),
  checkButton: document.querySelector("#checkButton"),
  showAnswerButton: document.querySelector("#showAnswerButton"),
  problemArea: document.querySelector("#problemArea"),
  problemType: document.querySelector("#problemType"),
  problemTitle: document.querySelector("#problemTitle"),
  feedback: document.querySelector("#feedback"),
  mapView: document.querySelector(".map-view"),
  streak: document.querySelector("#streak"),
  stars: document.querySelector("#stars"),
  rankTitle: document.querySelector("#rankTitle"),
  missionProgress: document.querySelector("#missionProgress"),
  badgeList: document.querySelector("#badgeList"),
  comboText: document.querySelector("#comboText"),
  comboProgress: document.querySelector("#comboProgress"),
  comboPanel: document.querySelector(".combo-panel"),
  homeCoinText: document.querySelector("#homeCoinText"),
  homeGachaText: document.querySelector("#homeGachaText"),
  homeStageName: document.querySelector("#homeStageName"),
  homeStageText: document.querySelector("#homeStageText"),
  homeNextReward: document.querySelector("#homeNextReward"),
  homeRewardText: document.querySelector("#homeRewardText"),
  homeJourneyTitle: document.querySelector("#homeJourneyTitle"),
  homeJourneyText: document.querySelector("#homeJourneyText"),
  homeJourneyProgress: document.querySelector("#homeJourneyProgress"),
  celebration: document.querySelector("#celebration"),
  stageUpOverlay: document.querySelector("#stageUpOverlay"),
  stageUpTitle: document.querySelector("#stageUpTitle"),
  stageUpText: document.querySelector("#stageUpText"),
  stageUpBonus: document.querySelector("#stageUpBonus"),
  rewardToast: document.querySelector("#rewardToast"),
  rewardToastTitle: document.querySelector("#rewardToastTitle"),
  rewardToastText: document.querySelector("#rewardToastText"),
  rewardToastPrize: document.querySelector("#rewardToastPrize"),
  rewardToastRoad: document.querySelector("#rewardToastRoad"),
  playRewardTitle: document.querySelector("#playRewardTitle"),
  playRewardText: document.querySelector("#playRewardText"),
  playRewardProgress: document.querySelector("#playRewardProgress"),
  activeCourseTitle: document.querySelector("#activeCourseTitle"),
  currentStageName: document.querySelector("#currentStageName"),
  treasureGoalText: document.querySelector("#treasureGoalText"),
  stageCoinGoalText: document.querySelector("#stageCoinGoalText"),
  gachaCoinText: document.querySelector("#gachaCoinText"),
  gachaTicketText: document.querySelector("#gachaTicketText"),
  gachaNeedText: document.querySelector("#gachaNeedText"),
  gachaProgressText: document.querySelector("#gachaProgressText"),
  gachaProgress: document.querySelector("#gachaProgress"),
  gachaButton: document.querySelector("#gachaButton"),
  gachaResultIcon: document.querySelector("#gachaResultIcon"),
  gachaResultRarity: document.querySelector("#gachaResultRarity"),
  gachaResultTitle: document.querySelector("#gachaResultTitle"),
  gachaResultText: document.querySelector("#gachaResultText"),
  gachaParty: document.querySelector("#gachaParty"),
  gachaPrizePreview: document.querySelector("#gachaPrizePreview"),
  mapTitle: document.querySelector("#mapTitle"),
  mapStageNote: document.querySelector("#mapStageNote"),
  mapCurrentPlace: document.querySelector("#mapCurrentPlace"),
  mapCurrentText: document.querySelector("#mapCurrentText"),
  mapNextPlace: document.querySelector("#mapNextPlace"),
  mapNextText: document.querySelector("#mapNextText"),
  mapRewardName: document.querySelector("#mapRewardName"),
  mapRewardText: document.querySelector("#mapRewardText"),
  mapJourneyText: document.querySelector("#mapJourneyText"),
  mapJourneyProgress: document.querySelector("#mapJourneyProgress"),
  mapStages: document.querySelector("#mapStages"),
  mapTrail: document.querySelector("#mapTrail"),
  nextRewardText: document.querySelector("#nextRewardText"),
  rewardShelf: document.querySelector("#rewardShelf"),
  coachMessage: document.querySelector("#coachMessage"),
  customForm: document.querySelector("#customForm"),
  customExpression: document.querySelector("#customExpression"),
  reviewButton: document.querySelector("#reviewButton"),
  weakPointText: document.querySelector("#weakPointText"),
  parentWeakPointText: document.querySelector("#parentWeakPointText"),
  parentSolvedToday: document.querySelector("#parentSolvedToday"),
  parentGoalText: document.querySelector("#parentGoalText"),
  parentTotalSolved: document.querySelector("#parentTotalSolved"),
  parentStreak: document.querySelector("#parentStreak"),
  parentFocusText: document.querySelector("#parentFocusText"),
  parentWeakList: document.querySelector("#parentWeakList"),
  parentReviewButton: document.querySelector("#parentReviewButton"),
  dailyGoal: document.querySelector("#dailyGoal"),
  practiceFocus: document.querySelector("#practiceFocus"),
  soundToggle: document.querySelector("#soundToggle"),
  resetCoinsButton: document.querySelector("#resetCoinsButton"),
  resetGachaButton: document.querySelector("#resetGachaButton"),
  resetRewardButton: document.querySelector("#resetRewardButton"),
  resetAllButton: document.querySelector("#resetAllButton"),
  parentResetMessage: document.querySelector("#parentResetMessage"),
  historyList: document.querySelector("#historyList"),
  numpad: document.querySelector(".numpad"),
};

function setCharacterMood(mood = "main", duration = 0) {
  const selectedPrize = GACHA_PRIZES.find((prize) => prize.key === state.selectedCompanion);
  const baseSrc = selectedPrize?.image || CHARACTER_IMAGES.main;
  const src = mood === "main" ? baseSrc : CHARACTER_IMAGES[mood] || baseSrc;
  document.querySelectorAll(".character-avatar").forEach((image) => {
    if (image.classList.contains("stage-up-character")) return;
    image.src = src;
    image.dataset.mood = mood;
  });
  window.clearTimeout(setCharacterMood.timer);
  if (duration > 0 && mood !== "main") {
    setCharacterMood.timer = window.setTimeout(() => setCharacterMood("main"), duration);
  }
}

window.setCharacterMood = setCharacterMood;

const WORLDS = [
  { name: "ひみつの森", text: "まずは筆算の順番に慣れよう。", target: 0, icon: "森", image: "assets/stages/stage-forest.webp" },
  { name: "すうじの川", text: "くり上がりを小さいマスに残しながら進もう。", target: 5, icon: "川", image: "assets/stages/stage-river.webp" },
  { name: "くり上がり山", text: "少し長い計算も、1マスずつなら大丈夫。", target: 10, icon: "山", image: "assets/stages/stage-mountain.webp" },
  { name: "わり算どうくつ", text: "商、かける、ひく、おろすを順番に攻略しよう。", target: 15, icon: "洞", image: "assets/stages/stage-cave.webp" },
  { name: "100の位キャッスル", text: "3けたのかけ算に挑戦しよう。", target: 25, icon: "城", image: "assets/stages/stage-castle.webp" },
  { name: "わり算マスター城", text: "大きな数のわり算を攻略しよう。", target: 40, icon: "星", image: "assets/stages/stage-starland.webp" },
];
const REWARDS = [
  { at: 3, name: "森のバッジ", note: "3問クリア", icon: "森" },
  { at: 6, name: "星のシール", note: "6問クリア", icon: "星" },
  { at: 10, name: "宝石ペン", note: "10問クリア", icon: "宝" },
  { at: 15, name: "月のメダル", note: "15問クリア", icon: "月" },
  { at: 25, name: "筆算王冠", note: "25問クリア", icon: "冠" },
];
const STICKERS = [
  ["clear", "まるシール", "1問クリア", "○"],
  ["multiply", "かけ算シール", "かけ算クリア", "×"],
  ["divide", "わり算シール", "わり算クリア", "÷"],
  ["noHint", "ノーヒントシール", "ヒントなしでクリア", "光"],
  ["combo", "3れんぞくシール", "ノーミス3問ごと", "3"],
  ["challenge", "チャレンジシール", "大きな数の筆算", "!"],
  ["streak5", "5れんぞくシール", "ノーミス5問ごと", "5"],
  ["streak10", "10れんぞくシール", "ノーミス10問ごと", "10"],
  ["carry", "くり上がりシール", "小さいマスを使う筆算", "↑"],
  ["borrow", "くり下がりシール", "わり算でくり下がり", "↓"],
  ["spark", "ひらめきシール", "九九あなうめ", "灯"],
  ["focus", "しゅうちゅうシール", "3問ミッション達成", "筆"],
  ["effort", "がんばりシール", "ヒントややり直しでクリア", "旗"],
  ["treasure", "たからばこシール", "宝箱を開ける", "宝"],
  ["coin", "コインシール", "ガチャ1回分をためる", "コ"],
  ["gacha", "ガチャシール", "ガチャをまわす", "玉"],
  ["morning", "あさべんシール", "朝の練習（5〜11時台）", "朝"],
  ["night", "よるべんシール", "夕方の練習（17〜20時台）", "夜"],
  ["review", "ふくしゅうシール", "復習の問題をクリア", "復"],
  ["master", "マスターシール", "合計50問ごと", "冠"],
  ["forest", "もりシール", "くり上がりの森", "森"],
  ["river", "かわシール", "わり算スタート", "川"],
  ["cave", "どうくつシール", "あまりの池", "晶"],
  ["starland", "スターランドシール", "わり算マスター城", "星"],
].map(([key, name, note, icon], index) => ({
  key,
  name,
  note,
  icon,
  image: `assets/rewards/stickers/sticker${String(index + 1).padStart(3, "0")}.webp`,
}));
const TITLE_BADGES = [
  ["firstStep", "はじめの一歩", "1問クリア", "足", ({ solvedTotal }) => solvedTotal >= 1],
  ["rookie", "筆算見習い", "3問クリア", "筆", ({ solvedTotal }) => solvedTotal >= 3],
  ["multiply", "かけ算チャレンジャー", "かけ算を5問クリア", "×", () => solvedKindCount("multiply") >= 5],
  ["divide", "わり算チャレンジャー", "わり算を5問クリア", "÷", () => solvedKindCount("divide") >= 5],
  ["carry", "くり上がり名人", "10問クリア", "↑", ({ solvedTotal }) => solvedTotal >= 10],
  ["cave", "わり算どうくつ探検家", "わり算を10問クリア", "洞", () => solvedKindCount("divide") >= 10],
  ["noMiss", "ノーミススター", "5れんぞく", "星", () => state.streak >= 5],
  ["combo", "連続チャレンジャー", "10れんぞく", "連", () => state.streak >= 10],
  ["coin", "コインコレクター", "500コイン集める", "コ", () => state.coins >= 500],
  ["gacha", "ガチャマスター", "キャラを10体集める", "玉", () => ownedPrizeCount() >= 10],
  ["summer", "夏休みの達人", "30問クリア", "夏", ({ solvedTotal }) => solvedTotal >= 30],
  ["master", "筆算マスター", "50問クリア", "冠", ({ solvedTotal }) => solvedTotal >= 50],
].map(([key, name, note, icon, unlocked], index) => ({
  key,
  name,
  note,
  icon,
  unlocked,
  image: `assets/rewards/titles/title${String(index + 1).padStart(3, "0")}.webp`,
}));
const GACHA_PRIZES = [
  ["main", "おすましニャン", "N", "顔"],
  ["cheer", "おうえんニャン", "N", "応"],
  ["thinking", "ひらめきニャン", "N", "考"],
  ["happy", "ばんざいニャン", "N", "喜"],
  ["char005", "もりのニャン", "N", "森"],
  ["char006", "みずたまニャン", "N", "水"],
  ["char007", "そよかぜニャン", "N", "風"],
  ["char008", "はっぱニャン", "N", "葉"],
  ["char009", "えんぴつニャン", "N", "筆"],
  ["char010", "ほんよみニャン", "N", "本"],
  ["char011", "まるつけニャン", "N", "丸"],
  ["char012", "すうじニャン", "N", "算"],
  ["char013", "ほしぞらニャン", "N", "星"],
  ["char014", "おつきみニャン", "N", "月"],
  ["char015", "しずくニャン", "N", "滴"],
  ["char016", "しましまニャン", "N", "縞"],
  ["char017", "ふうせんニャン", "N", "空"],
  ["char018", "キャンディニャン", "N", "飴"],
  ["char019", "おはなニャン", "N", "花"],
  ["char020", "ひまわりニャン", "N", "向"],
  ["char021", "たんけんニャン", "R", "探"],
  ["char022", "まほうニャン", "R", "魔"],
  ["char023", "はかせニャン", "R", "博"],
  ["char024", "パズルニャン", "R", "P"],
  ["char025", "うちゅうニャン", "R", "宙"],
  ["char026", "うみべニャン", "R", "海"],
  ["char027", "こおりニャン", "R", "氷"],
  ["char028", "クローバーニャン", "R", "緑"],
  ["char029", "さくらニャン", "R", "桜"],
  ["char030", "ひかりニャン", "R", "光"],
  ["char031", "おんぷニャン", "R", "音"],
  ["char032", "はやぶさニャン", "R", "速"],
  ["char033", "ダンスニャン", "R", "踊"],
  ["char034", "おしのびニャン", "R", "忍"],
  ["char035", "ラッキーニャン", "R", "幸"],
  ["char036", "スターライトニャン", "SR", "星"],
  ["char037", "クラウンニャン", "SR", "冠"],
  ["char038", "にじいろニャン", "SR", "虹"],
  ["char039", "ゴールドニャン", "SR", "金"],
  ["char040", "クリスタルニャン", "SR", "晶"],
  ["char041", "ほのおニャン", "SR", "炎"],
  ["char042", "シルバーニャン", "SR", "銀"],
  ["char043", "ドラゴンニャン", "SR", "竜"],
  ["char044", "オーロラニャン", "SR", "光"],
  ["char045", "キングニャン", "SR", "王"],
  ["char046", "レジェンドニャン", "UR", "伝"],
  ["char047", "ミラクルニャン", "UR", "奇"],
  ["char048", "きらめきニャン", "UR", "輝"],
  ["char049", "ゆめみるニャン", "UR", "夢"],
  ["char050", "ロイヤルニャン", "UR", "冠"],
].map(([key, name, rarity, icon], index) => ({
  key,
  name,
  kind: "キャラ",
  rarity,
  icon,
  image: `assets/rewards/characters/char${String(index + 1).padStart(3, "0")}.webp`,
  note: `${name}が仲間になりました。`,
}));
state.gachaCollection.main = Math.max(1, Number(state.gachaCollection.main || 0));
if (!ownedPrize(GACHA_PRIZES.find((prize) => prize.key === state.selectedCompanion))) {
  state.selectedCompanion = "main";
}

const RANKS = [
  { at: 0, name: "見習い" },
  { at: 3, name: "森の探検家" },
  { at: 6, name: "計算ナイト" },
  { at: 10, name: "筆算レンジャー" },
  { at: 15, name: "わり算ガイド" },
  { at: 25, name: "筆算スター" },
];

function rankFor(count) {
  return RANKS.reduce((current, rank) => (count >= rank.at ? rank : current), RANKS[0]);
}

const COURSES = {
  autoAdventure: { mode: "auto", level: 1 },
  starter: { mode: "multiply", level: 1 },
  multiplyFill: { mode: "multiplyFill", level: 1 },
  multiplyForest: { mode: "multiply", level: 1 },
  multiplyMountain: { mode: "multiply", level: 2 },
  multiplyCastle: { mode: "multiply", level: 4 },
  divideRiver: { mode: "divide", level: 1 },
  divideCave: { mode: "divide", level: 3 },
  divideSky: { mode: "divide", level: 4 },
  mixAdventure: { mode: "mix", level: 3 },
};

function backgroundStageInfo(stageNumber) {
  const stage = Math.max(1, Math.min(90, Number(stageNumber || 1)));
  const zero = stage - 1;
  const frameLevel = Math.floor(zero / BACKGROUND_REWARDS.length) + 1;
  const background = BACKGROUND_REWARDS[zero % BACKGROUND_REWARDS.length];
  const frame = BACKGROUND_FRAMES.find((item) => item.level === frameLevel) || BACKGROUND_FRAMES[0];
  return { stage, background, frame };
}

function unlockedFrameLevelForBackground(backgroundId) {
  let level = 0;
  for (let stage = 1; stage <= state.backgroundQuest.unlockedStage; stage += 1) {
    const info = backgroundStageInfo(stage);
    if (info.background.id === backgroundId) level = Math.max(level, info.frame.level);
  }
  return level;
}

function selectedBackgroundInfo() {
  const selected = BACKGROUND_REWARDS.find((item) => item.id === state.backgroundQuest.selected) || BACKGROUND_REWARDS[0];
  const frameLevel = Math.max(1, unlockedFrameLevelForBackground(selected.id));
  const frame = BACKGROUND_FRAMES.find((item) => item.level === frameLevel) || BACKGROUND_FRAMES[0];
  return { background: selected, frame };
}

function nextBackgroundQuestInfo() {
  if (state.backgroundQuest.unlockedStage >= BACKGROUND_REWARDS.length * BACKGROUND_FRAMES.length) {
    return { complete: true, left: 0, progress: 100, next: backgroundStageInfo(state.backgroundQuest.unlockedStage) };
  }
  const left = BACKGROUND_QUEST_STEP - state.backgroundQuest.progress;
  return {
    complete: false,
    left,
    progress: (state.backgroundQuest.progress / BACKGROUND_QUEST_STEP) * 100,
    next: backgroundStageInfo(state.backgroundQuest.unlockedStage + 1),
  };
}

function advanceBackgroundQuest() {
  if (state.problem?.kind !== "multiplyFill" || state.answerShown) return null;
  if (state.backgroundQuest.unlockedStage >= BACKGROUND_REWARDS.length * BACKGROUND_FRAMES.length) return null;
  state.backgroundQuest.progress += 1;
  if (state.backgroundQuest.progress < BACKGROUND_QUEST_STEP) return null;
  state.backgroundQuest.progress = 0;
  state.backgroundQuest.unlockedStage = Math.min(
    BACKGROUND_REWARDS.length * BACKGROUND_FRAMES.length,
    state.backgroundQuest.unlockedStage + 1,
  );
  const unlocked = backgroundStageInfo(state.backgroundQuest.unlockedStage);
  state.backgroundQuest.selected = unlocked.background.id;
  return unlocked;
}

function selectHomeBackground(backgroundId) {
  const id = Number(backgroundId);
  if (!BACKGROUND_REWARDS.some((item) => item.id === id)) return;
  if (unlockedFrameLevelForBackground(id) <= 0) return;
  state.backgroundQuest.selected = id;
  saveProgress();
  updateProgress();
}

const AUTO_STAGES = [
  { name: "ひとけたスタート", target: 5, noMissTarget: 3, difficulty: "easy" },
  { name: "くり上がりの森", target: 5, noMissTarget: 3, difficulty: "easy" },
  { name: "百の位タワー", target: 6, noMissTarget: 4, difficulty: "normal" },
  { name: "二けた橋", target: 6, noMissTarget: 4, difficulty: "normal" },
  { name: "わり算スター", target: 6, noMissTarget: 4, difficulty: "normal" },
  { name: "あまりの池", target: 8, noMissTarget: 5, difficulty: "hard" },
  { name: "大きな筆算城", target: 8, noMissTarget: 5, difficulty: "hard" },
  { name: "二けたボス", target: 8, noMissTarget: 5, difficulty: "hard" },
  { name: "マスターチャレンジ", target: 10, noMissTarget: 6, difficulty: "master" },
];

function showView(name, options = {}) {
  const currentView = document.querySelector(".view.active")?.dataset.view || "home";
  if (name === currentView) return;
  if (currentView === "challenge" && name !== "courseSelect") {
    window.clearTimeout(scheduleNextProblem.timer);
    state.trialMode = false;
    state.sessionRemaining = 0;
    state.sessionCoins = 0;
  }
  if (name === "courseSelect") {
    const back = currentView === "challenge" ? "問題にもどる" : currentView === "review" ? "ふくしゅうにもどる" : "ホームにもどる";
    setText("#courseBack", back);
  }
  if (name === "home") {
    viewHistory.length = 0;
    updateProgress();
    if (location.hash.startsWith("#problem=") || new URLSearchParams(location.search).has("practice")) {
      const url = new URL(location.href);
      for (const key of ["practice", "table", "example", "from"]) url.searchParams.delete(key);
      url.hash = "";
      history.replaceState(null, "", url);
    }
  }
  if (options.push !== false && name === "courseSelect") {
    viewHistory.splice(0, viewHistory.length, currentView);
  }
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("active", view.dataset.view === name);
  });
  if (name === "parent") { refreshPracticeDay(); renderParentDashboard(); }
  if (name === "gacha") renderGachaUi();
  if (name === "courseSelect") window.clearTimeout(scheduleNextProblem.timer);
  if (name === "challenge" && currentView === "courseSelect" && state.completed && !document.querySelector(".challenge-view.session-finished")) renderProblem();
  if (name === "rewards") updateCompanion();
  if (name === "challenge" && typeof state.steps[state.stepIndex]?.focus === "function") {
    state.steps[state.stepIndex].focus();
  }
  if (options.scroll !== false) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
  }
}

window.showView = showView;

function goBackView() {
  const previousView = viewHistory.pop() || "home";
  showView(previousView, { push: false });
}

function loadJson(key, fallback) {
  try {
    const value = JSON.parse(readProgress(key));
    return value && typeof value === "object" && Array.isArray(value) === Array.isArray(fallback) ? value : fallback;
  } catch {
    return fallback;
  }
}

function todayKey() {
  // Use the same Tokyo calendar day as the learning event counter.
  return "hp_solved_" + new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function refreshPracticeDay() {
  const key = todayKey();
  if (key === state.solvedDay) return false;
  state.solvedDay = key;
  state.solvedToday = Number(readProgress(key) || 0);
  return true;
}

function refreshDailyProgress() {
  if (refreshPracticeDay()) updateProgress();
}

window.addEventListener("pageshow", refreshDailyProgress);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshDailyProgress();
});

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sample(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function coinProgress() {
  const ready = Math.floor(state.coins / GACHA_COST);
  const rest = state.coins % GACHA_COST;
  return {
    ready,
    rest,
    need: rest === 0 && ready > 0 ? 0 : GACHA_COST - rest,
    percent: Math.min(100, (rest / GACHA_COST) * 100),
  };
}

function treasureProgressInfo() {
  const progress = Math.max(0, Math.min(TREASURE_INTERVAL - 1, Number(state.treasureProgress || 0)));
  const left = TREASURE_INTERVAL - progress;
  return {
    progress,
    left,
    percent: Math.max(8, (progress / TREASURE_INTERVAL) * 100),
  };
}

function updateTreasureProgress() {
  const progress = Number(state.treasureProgress || 0) + 1;
  if (progress < TREASURE_INTERVAL) {
    state.treasureProgress = progress;
    return { opened: false, bonus: 0 };
  }

  const bonusPool = [10, 15, 20, 30];
  const bonus = sample(bonusPool);
  state.treasureProgress = 0;
  return { opened: true, bonus };
}

function isChallengeProblem(problem = state.problem) {
  if (!problem) return false;
  if (problem.kind === "multiplyFill") return false;
  if (problem.kind === "divide") return problem.dividend >= 1000 || problem.divisor >= 10;
  return problem.top >= 100 || problem.bottom >= 10;
}

function coinsForCompletedProblem(comboHit = false) {
  let coins = 20;
  if (state.hintLevel === 0) coins += 5;
  if (state.problemMistakes === 0 && !state.answerShown) coins += 5;
  if (comboHit && state.problemMistakes === 0 && !state.answerShown) coins += 15;
  if (isChallengeProblem()) coins += 10;
  if (state.answerShown) coins = Math.max(8, Math.floor(coins / 2));
  return coins;
}

function rarityLabel(rarity) {
  return RARITY_CONFIG[rarity]?.label || rarity;
}

function duplicateFragmentsFor(prize) {
  return RARITY_CONFIG[prize?.rarity]?.duplicateFragments || 1;
}

function exchangeCostFor(prize) {
  return RARITY_CONFIG[prize?.rarity]?.exchangeCost || 3;
}

function ownedPrize(prize) {
  return Boolean(prize && state.gachaCollection[prize.key] > 0);
}

function solvedKindCount(kind) {
  const stickerCount = kind === "multiply" ? state.stickers.multiply || 0 : kind === "divide" ? state.stickers.divide || 0 : 0;
  return Math.max(stickerCount, state.history.filter((entry) => entry.kind === kind).length);
}

function pickGachaRarity() {
  const total = Object.values(RARITY_CONFIG).reduce((sum, item) => sum + item.rate, 0);
  let roll = randomInt(1, total);
  for (const [rarity, config] of Object.entries(RARITY_CONFIG)) {
    roll -= config.rate;
    if (roll <= 0) return rarity;
  }
  return "N";
}

function pickGachaPrize() {
  const rarity = pickGachaRarity();
  // Keep the rarity draw unchanged. The first roll always finds a new friend.
  const starterOnly = state.gachaCollection.main > 0 && ownedPrizeCount() === 1;
  return sample(GACHA_PRIZES.filter((prize) =>
    prize.rarity === rarity && (!starterOnly || prize.key !== "main")));
}

function prizeVisualHtml(prize, locked = false) {
  if (locked || !prize) return '<span class="prize-mark">?</span>';
  if (prize.image) {
    return `<img src="${escapeHtml(prize.image)}" alt="" /><span class="prize-mark">${escapeHtml(prize.icon)}</span>`;
  }
  return `<span class="prize-mark">${escapeHtml(prize.icon)}</span>`;
}

function stickerVisualHtml(sticker, locked = false) {
  if (locked || !sticker?.image) return escapeHtml(sticker?.icon || "?");
  return `<img src="${escapeHtml(sticker.image)}" alt="" />`;
}

function titleBadgeStatus() {
  const solvedTotal = Math.floor(state.stars / 3);
  return TITLE_BADGES.map((badge) => ({
    ...badge,
    isUnlocked: Boolean(badge.unlocked({ solvedTotal })),
  }));
}

function titleBadgeCount() {
  return titleBadgeStatus().filter((badge) => badge.isUnlocked).length;
}

function titleBadgeVisualHtml(badge) {
  if (!badge?.isUnlocked) return escapeHtml(badge?.icon || "?");
  return `<img src="${escapeHtml(badge.image)}" alt="" />`;
}

function ownedPrizeCount() {
  return GACHA_PRIZES.filter((prize) => state.gachaCollection[prize.key] > 0).length;
}

function gachaProblemEstimate(coin = coinProgress()) {
  if (coin.ready > 0) return "いまガチャチャンス";
  if (!state.stars) return "あと1問";
  return `あと約${Math.max(1, Math.ceil(coin.need / 25))}問`;
}

function raritySummaryHtml() {
  return RARITY_ORDER.map((rarity) => {
    const total = GACHA_PRIZES.filter((prize) => prize.rarity === rarity).length;
    const owned = GACHA_PRIZES.filter((prize) => prize.rarity === rarity && ownedPrize(prize)).length;
    return `
      <span class="rarity-chip rarity-${rarity}">
        <b>${rarity}</b>${owned}/${total}
      </span>
    `;
  }).join("");
}

function exchangeTargets() {
  return GACHA_PRIZES
    .filter((prize) => !ownedPrize(prize))
    .map((prize) => ({ ...prize, cost: exchangeCostFor(prize), canExchange: state.gachaFragments >= exchangeCostFor(prize) }))
    .sort((a, b) => {
      if (a.canExchange !== b.canExchange) return a.canExchange ? -1 : 1;
      if (a.cost !== b.cost) return a.cost - b.cost;
      return RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity);
    });
}

function selectCompanion(key) {
  const prize = GACHA_PRIZES.find((item) => item.key === key);
  if (!prize || !ownedPrize(prize)) return;
  state.selectedCompanion = key;
  saveProgress();
  setCharacterMood("main");
  updateCompanion();
}

function exchangePrize(key) {
  const prize = GACHA_PRIZES.find((item) => item.key === key);
  if (!prize || ownedPrize(prize)) return;
  const cost = exchangeCostFor(prize);
  if (state.gachaFragments < cost) return;
  state.gachaFragments -= cost;
  state.gachaCollection[prize.key] = 1;
  state.lastGachaPrize = { ...prize, exchanged: true };
  saveProgress();
  setCharacterMood("happy", 1600);
  celebrate();
  updateProgress();
}

function courseDisplayName() {
  if (state.course === "multiplyFill" && state.kukuTable) return state.kukuTable + "の段";
  if (state.problem?.autoName) return state.problem.autoName;
  const activeCourse = document.querySelector(".course-card.active strong")?.textContent?.trim();
  if (activeCourse) return activeCourse;
  if (state.problem?.kind === "divide") return "わり算チャレンジ";
  return "かけ算チャレンジ";
}

function selectedCourseName() {
  return document.querySelector(`.course-card[data-course="${state.course}"] strong`)?.textContent?.trim() || courseDisplayName();
}

function currentAutoStageInfo() {
  const stageIndex = Math.max(0, Math.min(Number(state.autoProgress?.stage || 0), AUTO_STAGES.length - 1));
  return { index: stageIndex, ...AUTO_STAGES[stageIndex] };
}

function autoStageProgressText() {
  const stage = currentAutoStageInfo();
  const clears = Number(state.autoProgress?.clears || 0);
  const noMiss = Number(state.autoProgress?.noMiss || 0);
  const clearLeft = Math.max(stage.target - clears, 0);
  const noMissLeft = Math.max(stage.noMissTarget - noMiss, 0);
  if (stage.index >= AUTO_STAGES.length - 1 && clearLeft === 0 && noMissLeft === 0) return "マスター練習中";
  if (clearLeft === 0 && noMissLeft > 0) return `ノーミスあと${noMissLeft}回`;
  return `次まであと${clearLeft}問`;
}

function updateAutoStageProgress(cleanClear) {
  if (state.course !== "autoAdventure" && state.mode !== "auto") return null;
  const progress = state.autoProgress || { stage: 0, clears: 0, noMiss: 0, misses: 0 };
  const stage = currentAutoStageInfo();
  progress.clears = Number(progress.clears || 0) + 1;
  if (cleanClear) {
    progress.noMiss = Number(progress.noMiss || 0) + 1;
  } else {
    progress.misses = Number(progress.misses || 0) + 1;
  }

  const canAdvance = progress.clears >= stage.target && progress.noMiss >= stage.noMissTarget;
  if (canAdvance && progress.stage < AUTO_STAGES.length - 1) {
    progress.stage += 1;
    progress.clears = 0;
    progress.noMiss = 0;
    progress.misses = 0;
    state.autoProgress = progress;
    return AUTO_STAGES[autoStage()];
  }

  state.autoProgress = progress;
  return null;
}

function buildMultiplyProblem(top, bottom) {
  const bottomDigits = String(bottom).split("").reverse().map(Number);
  const partials = bottomDigits.map((digit, index) => top * digit * 10 ** index);
  const rawPartials = bottomDigits.map((digit) => top * digit);
  const answer = top * bottom;
  const width = Math.max(String(answer).length, String(top).length, String(bottom).length + 1);
  return { kind: "multiply", top, bottom, partials, rawPartials, answer, width };
}

function buildMultiplyFillProblem(left, right, missingSide = sample(["left", "right"])) {
  const product = left * right;
  const missing = missingSide === "left" ? left : right;
  const shown = missingSide === "left" ? right : left;
  return { kind: "multiplyFill", left, right, shown, missing, missingSide, product };
}

function buildDivideProblem(divisor, quotient, remainder = 0) {
  const dividend = divisor * quotient + remainder;
  const product = divisor * quotient;
  return { kind: "divide", divisor, dividend, quotient, product, remainder };
}

function makeByRange(topRange, bottomRange) {
  return {
    top: randomInt(topRange[0], topRange[1]),
    bottom: randomInt(bottomRange[0], bottomRange[1]),
  };
}

function makeDivisionByRange(divisorRange, quotientRange, remainderMode = "none", minDividend = 0) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const divisor = randomInt(divisorRange[0], divisorRange[1]);
    const quotient = randomInt(quotientRange[0], quotientRange[1]);
    const remainder =
      remainderMode === "some" ? randomInt(1, divisor - 1) : remainderMode === "mixed" ? randomInt(0, divisor - 1) : 0;
    const dividend = divisor * quotient + remainder;
    if (dividend >= minDividend) return { divisor, quotient, remainder };
  }

  const divisor = divisorRange[1];
  const quotient = Math.max(quotientRange[0], Math.ceil(minDividend / divisor));
  const remainder = remainderMode === "some" ? 1 : 0;
  return { divisor, quotient, remainder };
}

function isDivisionWeakness(label) {
  return ["商", "かける", "ひく", "おろす", "わり算"].some((part) => label.includes(part));
}

function autoStage() {
  const savedStage = currentAutoStageInfo().index;
  const focus = state.settings.focus;
  if (focus === "multiply") return [0, 1, 2, 3, 3, 3, 6, 6, 8][savedStage];
  if (focus === "divide") return [4, 4, 4, 4, 4, 5, 5, 7, 8][savedStage];
  return savedStage;
}

function makeAutoProblem() {
  const stage = autoStage();
  let problem;
  let autoName;
  if (stage === 0) {
    const base = makeByRange([2, 9], [2, 9]);
    problem = buildMultiplyProblem(base.top, base.bottom);
    autoName = "ひとけたスタート";
  } else if (stage === 1) {
    const base = makeByRange([12, 49], [2, 9]);
    problem = buildMultiplyProblem(base.top, base.bottom);
    autoName = "くり上がりの森";
  } else if (stage === 2) {
    const base = makeByRange([120, 499], [2, 9]);
    problem = buildMultiplyProblem(base.top, base.bottom);
    autoName = "百の位タワー";
  } else if (stage === 3) {
    const base = makeByRange([12, 89], [12, 49]);
    problem = buildMultiplyProblem(base.top, base.bottom);
    autoName = "二けた橋";
  } else if (stage === 4) {
    const base = makeDivisionByRange([2, 9], [4, 24], "none");
    problem = buildDivideProblem(base.divisor, base.quotient, base.remainder);
    autoName = "わり算スタート";
  } else if (stage === 5) {
    const base = makeDivisionByRange([3, 9], [14, 92], "some");
    problem = buildDivideProblem(base.divisor, base.quotient, base.remainder);
    autoName = "あまりの池";
  } else if (stage === 6) {
    const base = makeByRange([120, 999], [12, 89]);
    problem = buildMultiplyProblem(base.top, base.bottom);
    autoName = "大きな筆算城";
  } else if (stage === 7) {
    const base = makeDivisionByRange([12, 49], [12, 98], "mixed");
    problem = buildDivideProblem(base.divisor, base.quotient, base.remainder);
    autoName = "二けたボス";
  } else {
    const divide = state.settings.focus === "divide" ||
      (state.settings.focus !== "multiply" && sample([true, false]));
    const base = divide ? makeDivisionByRange([12, 89], [120, 999], "mixed") : makeByRange([120, 999], [120, 999]);
    problem = base.top ? buildMultiplyProblem(base.top, base.bottom) : buildDivideProblem(base.divisor, base.quotient, base.remainder);
    autoName = "マスターチャレンジ";
  }
  problem.autoName = autoName;
  problem.autoStage = stage;
  return problem;
}
function padLeft(value, length) {
  return String(value).padStart(length, " ");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function placeNameFromRight(index) {
  return ["一の位", "十の位", "百の位", "千の位"][index] || `${index + 1}けた目`;
}

function digitCells(value, width) {
  return padLeft(value, width)
    .split("")
    .map((digit) => `<span class="digit-cell">${digit === " " ? "" : digit}</span>`)
    .join("");
}

function makeInputCell(name, digit, position, meta = {}, extraClass = "") {
  if (digit === " ") return '<span class="digit-cell"></span>';

  const attrs = [
    `class="digit-input ${extraClass}"`,
    `inputmode="none" autocomplete="off"`,
    `aria-label="${escapeHtml(`${name} ${position + 1}けた目`)}"`,
    `data-answer="${digit}"`,
    `data-label="${escapeHtml(meta.label || "")}"`,
    `data-step="${escapeHtml(meta.step || "")}"`,
    `data-carry="${escapeHtml(meta.carry || "")}"`,
    `data-multiply-memo="${escapeHtml(meta.multiplyMemo || "")}"`,
    `data-seq="${meta.seq ?? ""}"`,
  ];

  return `<span class="digit-cell">
    <input ${attrs.join(" ")} disabled />
  </span>`;
}

function digitInputCells(name, answer, width, metas = {}, extraClass = "") {
  return padLeft(answer, width)
    .split("")
    .map((digit, index) => makeInputCell(name, digit, index, metas[index], extraClass))
    .join("");
}

function shiftedDigitInputCells(name, answer, width, shift, metas = {}) {
  const digits = padLeft(answer, width - shift).split("");
  const cells = digits.map((digit, index) =>
    makeInputCell(name, digit, index, metas[index], ""),
  );
  for (let index = 0; index < shift; index += 1) {
    cells.push('<span class="digit-cell"></span>');
  }
  return cells.join("");
}

function carryInputCells(name, width, metas = {}) {
  return Array.from({ length: width }, (_, index) => {
    const meta = metas[index];
    if (!meta) return '<span class="digit-cell"></span>';
    return makeInputCell(name, String(meta.answer), index, meta, "carry-input");
  }).join("");
}

function digitLine(value, width, className = "") {
  return `<div class="calc-row digit-line ${className}" style="--cols: ${width}">${digitCells(value, width)}</div>`;
}

function inputDigitLine(name, answer, width, metas = {}, className = "") {
  return `<div class="calc-row digit-line ${className}" style="--cols: ${width}">${digitInputCells(
    name,
    answer,
    width,
    metas,
  )}</div>`;
}

function shiftedInputDigitLine(name, answer, width, shift, metas = {}, className = "") {
  return `<div class="calc-row digit-line ${className}" style="--cols: ${width}">${shiftedDigitInputCells(
    name,
    answer,
    width,
    shift,
    metas,
  )}</div>`;
}

function carryLine(name, width, metas = {}) {
  return `<div class="calc-row digit-line carry-line" style="--cols: ${width}">${carryInputCells(
    name,
    width,
    metas,
  )}</div>`;
}

function guideForInput(input) {
  if (state.trialMode) {
    return state.stepIndex === 0
      ? { text: "まずは右のマス。1の位の「2」と「3」をかけよう。", carry: "2 × 3 はいくつ？ 下の数字ボタンで入れてみよう。" }
      : { text: "つぎは左のマス。10の位の「1」と「3」をかけよう。", carry: "1 × 3 はいくつ？ 右に書いた数字は、そのままで大丈夫。" };
  }
  if (input.classList.contains("carry-input")) {
    return {
      text: "くり上がりを小さいマスに入れます。",
      carry: "次の位の計算で、この小さい数を足します。",
    };
  }
  if (input.closest(".quotient-row")) {
    return {
      text: "商を書くマスです。左から順番に、割る数が何回入るか考えます。",
      carry: "まだ答えは見えません。頭の中で『何回入るかな』と試します。",
    };
  }
  if (input.closest(".division-product-row")) {
    return {
      text: "かけ戻した数を書くマスです。掛け算の筆算と同じ順番で進めます。",
      carry: "右のかけ算の手順を見ながら、繰り上がりも使って書きます。",
    };
  }
  if (input.closest(".division-remainder-row")) {
    return {
      text: "ひいた後の数を書きます。次の数字をおろす時は、同じ行の右に続けます。",
      carry: "ひいてから、次の位へ進みます。",
    };
  }
  if (input.closest(".division-final-row")) {
    return {
      text: "最後のあまりを書きます。割る数より小さいか確認しましょう。",
      carry: "ここでわり算の最後を整えます。",
    };
  }
  if (input.closest(".fill-equation")) {
    const product = input.dataset.product;
    const shown = input.dataset.shown;
    const side = input.dataset.side === "left" ? "左" : "右";
    return {
      text: `${side}のかくれた数を考えます。${product}は${shown}がいくつ分かを探そう。`,
      carry: `${shown}の段を思い出して、${product}になるところを見つけます。`,
    };
  }
  if (input.closest(".guided-row")) {
    const calculation = (input.dataset.step || '').split(' = ')[0];
    return {
      text: /^\d+(?: [×+] \d+)+$/.test(calculation)
        ? `${calculation} を計算して、オレンジのマスの位の数字を書こう。`
        : "この段の答えを書くマスです。オレンジのマスの位を確かめて、数字を入れよう。",
      carry: "答えが2けたになったら、十の位と一の位を分けて考えよう。",
    };
  }
  return {
    text: "オレンジのマスに数字を1つ入れましょう。",
    carry: "右の位から順番に進めます。",
  };
}
function inputGroup(name, answer, metas = {}) {
  const text = String(answer);
  return `<span class="input-group" data-group="${escapeHtml(name)}" aria-label="${escapeHtml(name)}" style="--cols: ${text.length}">
    ${text
      .split("")
      .map((digit, index) => makeInputCell(name, digit, index, metas[index]))
      .join("")}
  </span>`;
}

function alignedText(value, width, endIndex) {
  const cells = Array.from({ length: width }, () => " ");
  String(value)
    .split("")
    .reverse()
    .forEach((digit, offset) => {
      const index = endIndex - offset;
      if (index >= 0 && index < width) cells[index] = digit;
    });
  return cells.join("");
}

function divisionMultiplyMemoHtml(divisor, quotientDigit) {
  const multiplier = Number(quotientDigit);
  const digits = String(divisor).split("").map(Number);
  if (!Number.isFinite(multiplier) || multiplier < 0) return "";
  if (multiplier === 0) {
    return `
      <div class="division-multiply-memo">
        <span>かけ算の手順</span>
        <strong>${divisor} × 0 = 0</strong>
        <p>0回なので、下に書く数は0です。</p>
      </div>
    `;
  }
  let carry = 0;
  const steps = [];
  [...digits].reverse().forEach((digit, reverseIndex) => {
    const total = digit * multiplier + carry;
    const writeDigit = total % 10;
    const nextCarry = Math.floor(total / 10);
    const place = placeNameFromRight(reverseIndex);
    const carryText = carry ? ` + くり上がり${carry}` : "";
    const nextText = nextCarry ? `、${nextCarry}を小さいマスへ` : "";
    steps.push(`${place}: ${multiplier} × ${digit}${carryText} = ${total} → ${writeDigit}を書く${nextText}`);
    carry = nextCarry;
  });
  if (carry > 0) steps.push(`最後にくり上がりの${carry}を書く`);
  return `
    <div class="division-multiply-memo">
        <span>かけ算の手順</span>
      <strong>${divisor} × ${multiplier} = ${divisor * multiplier}</strong>
      ${steps.map((step) => `<p>${step}</p>`).join("")}
    </div>
  `;
}

function divisionProductWork(divisor, quotientDigit, width, endIndex, startSeq, memoHtml) {
  const product = divisor * quotientDigit;
  const productText = alignedText(product, width, endIndex);
  const productMetas = {};
  const carryMetas = {};
  const divisorDigits = String(divisor).split("").reverse().map(Number);
  let carry = 0;
  let seq = startSeq;

  divisorDigits.forEach((divisorDigit, digitIndex) => {
    const total = divisorDigit * quotientDigit + carry;
    const resultDigit = total % 10;
    const nextCarry = Math.floor(total / 10);
    const pos = endIndex - digitIndex;
    const hasNextDivisorDigit = digitIndex < divisorDigits.length - 1;
    const formula = carry
      ? `${quotientDigit} × ${divisorDigit} + ${carry} = ${total}`
      : `${quotientDigit} × ${divisorDigit} = ${total}`;

    if (nextCarry > 0 && hasNextDivisorDigit) {
      carryMetas[pos - 1] = {
        answer: nextCarry,
        step: `${formula}。${total}の十の位${nextCarry}を小さいマスに入れます。`,
        carry: `次の位で、この${nextCarry}を足します。`,
        multiplyMemo: memoHtml,
        seq,
      };
      seq += 1;
    }

    if (nextCarry > 0 && !hasNextDivisorDigit) {
      productMetas[pos - 1] = {
        step: `${formula}。左にもう掛ける数がないので、${nextCarry}を大きいマスに書きます。`,
        carry: `次に${resultDigit}を書けば、${divisor}×${quotientDigit}が完成です。`,
        multiplyMemo: memoHtml,
        seq,
      };
      seq += 1;
    }

    productMetas[pos] = {
      step: `${formula}。このマスには${resultDigit}を書きます。`,
      carry: nextCarry ? `${nextCarry}を次の位へ使います。` : "繰り上がりはありません。",
      multiplyMemo: memoHtml,
      seq,
    };
    seq += 1;
    carry = nextCarry;
  });

  return { productText, productMetas, carryMetas, seq };
}
function makeMultiplyProblem() {
  const level = state.level;
  let problemBase;

  if (state.course === "starter") {
    problemBase = makeByRange([2, 9], [2, 9]);
  } else if (state.course === "multiplyForest") {
    problemBase = makeByRange([23, 89], [2, 9]);
  } else if (state.course === "multiplyMountain") {
    problemBase = makeByRange([12, 89], [12, 49]);
  } else if (state.course === "multiplyCastle") {
    problemBase = makeByRange([120, 999], [120, 999]);
  } else if (state.course === "mixAdventure") {
    problemBase = sample([
      () => makeByRange([24, 99], [3, 9]),
      () => makeByRange([12, 89], [12, 49]),
      () => makeByRange([120, 499], [12, 89]),
    ])();
  } else if (level === 1) {
    problemBase = makeByRange([12, 49], [2, 9]);
  } else if (level === 2) {
    problemBase = makeByRange([21, 98], [12, 39]);
  } else if (level === 3) {
    problemBase = makeByRange([42, 987], [12, 89]);
  } else {
    problemBase = makeByRange([120, 999], [120, 999]);
  }

  const { top, bottom } = problemBase;
  return buildMultiplyProblem(top, bottom);
}

function makeMultiplyFillProblem() {
  if (state.kukuTable) {
    // Draw without replacement so a short round always has three different questions.
    if (!state.kukuDeck.length) state.kukuDeck = [1,2,3,4,5,6,7,8,9];
    const [right] = state.kukuDeck.splice(randomInt(0, state.kukuDeck.length - 1), 1);
    return buildMultiplyFillProblem(state.kukuTable, right, "right");
  }
  const left = randomInt(1, 9);
  const right = randomInt(1, 9);
  return buildMultiplyFillProblem(left, right);
}

function makeDivideProblem() {
  const level = state.level;
  let problemBase;

  if (state.course === "divideRiver") {
    problemBase = makeDivisionByRange([2, 9], [4, 24], "none");
  } else if (state.course === "divideCave") {
    problemBase = makeDivisionByRange([3, 9], [14, 92], "some");
  } else if (state.course === "divideSky") {
    problemBase = makeDivisionByRange([12, 49], [2100, 9800], "mixed", 100000);
  } else if (state.course === "mixAdventure") {
    problemBase = sample([
      () => makeDivisionByRange([2, 9], [8, 36], "none"),
      () => makeDivisionByRange([3, 9], [14, 92], "some"),
      () => makeDivisionByRange([2, 9], [120, 999], "mixed"),
    ])();
  } else if (level === 1) {
    problemBase = makeDivisionByRange([2, 9], [3, 12], "none");
  } else if (level === 2) {
    problemBase = makeDivisionByRange([2, 9], [12, 48], "none");
  } else if (level === 3) {
    problemBase = makeDivisionByRange([3, 9], [14, 92], "some");
  } else {
    problemBase = makeDivisionByRange([2, 9], [12000, 99999], "mixed", 100000);
  }

  const { divisor, quotient, remainder } = problemBase;
  return buildDivideProblem(divisor, quotient, remainder);
}

function renderProblem() {
  window.clearTimeout(scheduleNextProblem.timer);
  document.querySelector('.challenge-view')?.classList.remove('session-finished');
  setText('#sessionStatus', state.trialMode ? 'まずは1問おためし' : state.sessionRemaining > 0 ? `3問ミッション：あと${state.sessionRemaining}問` : '');
  const mode = state.mode === "mix" ? sample(["multiply", "divide"]) : state.mode;
  state.problem =
    state.customProblem ||
    (mode === "auto"
      ? makeAutoProblem()
      : mode === "multiply"
        ? makeMultiplyProblem()
        : mode === "multiplyFill"
          ? makeMultiplyFillProblem()
          : makeDivideProblem());
  state.customProblem = null;
  state.steps = [];
  state.stepIndex = 0;
  state.hintLevel = 0;
  state.problemMistakes = 0;
  state.answerShown = false;
  state.completed = false;
  els.feedback.textContent = "";
  els.feedback.className = "feedback";
  els.checkButton.textContent = "このマスを確認";
  els.problemArea.closest(".problem-card")?.classList.toggle("fill-problem-card", state.problem.kind === "multiplyFill");
  document.querySelector(".challenge-view")?.classList.toggle("fill-challenge", state.problem.kind === "multiplyFill");

  if (state.problem.kind === "multiply") {
    renderMultiply(state.problem);
  } else if (state.problem.kind === "multiplyFill") {
    renderMultiplyFill(state.problem);
  } else {
    renderDivide(state.problem);
  }

  collectSteps();
  activateCurrentStep();
  updateCompanion();
  updatePlayRewardPanel();
  updateStageStatusPanel();

}

function multiplyMetas(problem) {
  const metas = {
    partials: problem.partials.map(() => ({})),
    carries: problem.partials.map(() => ({})),
    answer: {},
  };
  const topDigits = String(problem.top).split("").reverse().map(Number);
  const bottomDigits = String(problem.bottom).split("").reverse().map(Number);
  let seq = 0;

  bottomDigits.forEach((bottomDigit, rowIndex) => {
    const rowMetas = metas.partials[rowIndex];
    const carryMetas = metas.carries[rowIndex];
    let carry = 0;

    topDigits.forEach((topDigit, topIndex) => {
      const total = topDigit * bottomDigit + carry;
      const resultDigit = total % 10;
      const nextCarry = Math.floor(total / 10);
      const pos = problem.width - 1 - rowIndex - topIndex;
      const hasNextTopDigit = topIndex < topDigits.length - 1;
      const formula = carry
        ? `${bottomDigit} × ${topDigit} + ${carry} = ${total}`
        : `${bottomDigit} × ${topDigit} = ${total}`;

      if (nextCarry > 0 && hasNextTopDigit) {
        carryMetas[pos - 1] = {
          answer: nextCarry,
          step: `${formula}。${total}の十の位${nextCarry}を小さいマスに入れます。`,
          carry: `次の位で、この${nextCarry}を足します。`,
          seq,
        };
        seq += 1;
      }

      if (nextCarry > 0 && !hasNextTopDigit) {
        rowMetas[pos - 1] = {
          step: `${formula}。左にもう掛ける数がないので、${nextCarry}を大きいマスに書きます。`,
          carry: `次に${resultDigit}を書けば、この段が完成です。`,
          seq,
        };
        seq += 1;
      }

      rowMetas[pos] = {
        step: `${formula}。このマスには${resultDigit}を書きます。`,
        carry: nextCarry ? `${nextCarry}を次の位へ使います。` : "繰り上がりはありません。",
        seq,
      };
      seq += 1;
      carry = nextCarry;
    });
  });

  let carry = 0;
  for (let pos = problem.width - 1; pos >= 0; pos -= 1) {
    const columnDigits = problem.partials
      .map((partial) => padLeft(partial, problem.width)[pos])
      .filter((digit) => digit && digit !== " ")
      .map(Number);
    if (columnDigits.length === 0 && carry === 0) continue;
    const sum = columnDigits.reduce((total, digit) => total + digit, carry);
    const resultDigit = sum % 10;
    const nextCarry = Math.floor(sum / 10);
    metas.answer[pos] = {
      step: `${columnDigits.join(" + ")}${carry ? ` + 繰り上がり${carry}` : ""} = ${sum}。答えのこの位は${resultDigit}です。`,
      carry: nextCarry ? `${nextCarry}を左の位へ繰り上げます。` : "次へ進みましょう。",
      seq,
    };
    seq += 1;
    carry = nextCarry;
  }

  return metas;
}
function renderMultiply(problem) {
  els.problemType.textContent = problem.autoName ? `おまかせ: ${problem.autoName}` : "かけ算";
  els.problemTitle.textContent = `${problem.top} × ${problem.bottom} の筆算`;
  const metas = multiplyMetas(problem);
  const hasFinalAnswerRow = String(problem.bottom).length > 1;

  const partialRows = problem.partials
    .map((partial, index) => {
      const name = index === 0 ? "1段目の答え" : `${index + 1}段目の答え`;
      const visiblePartial = problem.rawPartials[index] ?? partial / 10 ** index;
      return `
        ${carryLine(`${name}の繰り上がり`, problem.width, metas.carries[index])}
        ${shiftedInputDigitLine(name, visiblePartial, problem.width, index, metas.partials[index], "guided-row")}
      `;
    })
    .join("");

  els.problemArea.innerHTML = `
    <div class="guided-layout">
      <div class="paper-board" data-kind="multiply">
        ${digitLine(problem.top, problem.width)}
        <div class="operator-row">
          <span class="operator">×</span>
          ${digitLine(problem.bottom, problem.width)}
        </div>
        <div class="calc-line"></div>
        ${partialRows}
        ${
          hasFinalAnswerRow
            ? `<div class="calc-line"></div>${inputDigitLine("最後の答え", problem.answer, problem.width, metas.answer, "guided-row")}`
            : ""
        }
      </div>
      ${guidePanelHtml()}
    </div>
  `;
  wireInputFlow();
}

function renderMultiplyFill(problem) {
  els.problemType.textContent = "九九あなうめ";
  els.problemTitle.textContent = state.kukuTable ? state.kukuTable + "の段のあなうめ" : "かくれた数を見つけよう";
  const meta = {
    0: {
      seq: 0,
      step:
        problem.missingSide === "left"
          ? `${problem.product} ÷ ${problem.right} を考えます。${problem.right}の段で${problem.product}になる数を探そう。`
          : `${problem.product} ÷ ${problem.left} を考えます。${problem.left}の段で${problem.product}になる数を探そう。`,
      carry:
        problem.missingSide === "left"
          ? `${problem.right} × 何 = ${problem.product} かな。`
          : `${problem.left} × 何 = ${problem.product} かな。`,
    },
  };
  const inputHtml = inputGroup("かくれた数", problem.missing, meta).replace(
    "<input ",
    `<input data-product="${problem.product}" data-shown="${problem.shown}" data-side="${problem.missingSide}" `,
  );
  const leftHtml =
    problem.missingSide === "left" ? inputHtml : `<span class="fill-number">${problem.left}</span>`;
  const rightHtml =
    problem.missingSide === "right" ? inputHtml : `<span class="fill-number">${problem.right}</span>`;

  els.problemArea.innerHTML = `
    <div class="guided-layout fill-layout">
      <div class="paper-board fill-board" data-kind="multiplyFill">
        <div class="fill-badge">九九さがし</div>
        <div class="fill-equation" aria-label="九九あなうめ問題">
          ${leftHtml}
          <span class="fill-operator">×</span>
          ${rightHtml}
          <span class="fill-operator">=</span>
          <span class="fill-product">${problem.product}</span>
        </div>
        <div class="fill-reward-hint">
          <span>1問クリアでコイン</span>
          <strong>3れんぞくでボーナス</strong>
        </div>
      </div>
      ${guidePanelHtml()}
    </div>
  `;
  wireInputFlow();
}

function renderDivide(problem) {
  els.problemType.textContent = problem.autoName ? `おまかせ: ${problem.autoName}` : "わり算";
  els.problemTitle.textContent = `${problem.dividend} ÷ ${problem.divisor} の筆算`;
  const width = String(problem.dividend).length;
  const work = divideWork(problem, width);

  els.problemArea.innerHTML = `
    <div class="guided-layout division-layout ${width >= 6 ? "wide-division-layout" : ""}">
      <div class="paper-board division-board ${width >= 6 ? "wide-division" : ""}" data-kind="divide">
        <div class="division-top">
          <span>${problem.divisor}</span>
          <div class="division-work" style="--cols: ${width}">
            ${inputDigitLine("商", work.quotientText, width, work.quotientMetas, "guided-row quotient-row")}
            <div class="division-symbol">${digitLine(problem.dividend, width)}</div>
          </div>
        </div>
        <div class="division-steps" style="--cols: ${width}">
          ${work.rows
            .map((row) => {
              if (row.line) return '<div class="division-subtract-line"></div>';
              if (row.carryLine) {
                return `<div class="division-work-row division-carry-work-row" data-label="${row.label}">${carryLine(
                  row.name,
                  width,
                  row.metas,
                )}</div>`;
              }
              return `<div class="division-work-row" data-label="${row.label}">${inputDigitLine(
                row.name,
                row.text,
                width,
                row.metas,
                `guided-row ${row.className}`,
              )}</div>`;
            })
            .join("")}
        </div>
      </div>
      ${guidePanelHtml()}
    </div>
  `;
  wireInputFlow();
}
function divideWork(problem, width) {
  const digits = String(problem.dividend).split("").map(Number);
  const quotientCells = Array.from({ length: width }, () => " ");
  const quotientMetas = {};
  const rows = [];
  let current = 0;
  let seq = 0;
  let started = false;

  digits.forEach((digit, index) => {
    current = current * 10 + digit;

    if (!started && current < problem.divisor && index < digits.length - 1) {
      return;
    }

    started = true;
    const quotientDigit = Math.floor(current / problem.divisor);
    const product = quotientDigit * problem.divisor;
    const remainder = current - product;
    quotientCells[index] = String(quotientDigit);
    quotientMetas[index] = {
      step: `${current}の中に${problem.divisor}は何回入るかな。${quotientDigit}回なので、商に${quotientDigit}を書きます。`,
      carry: `次は ${problem.divisor} × ${quotientDigit} を掛け算の筆算と同じ順番で下に書きます。`,
      seq,
    };
    seq += 1;

    const productMultiplyMemo = divisionMultiplyMemoHtml(problem.divisor, quotientDigit);
    const productWork = divisionProductWork(problem.divisor, quotientDigit, width, index, seq, productMultiplyMemo);
    seq = productWork.seq;
    if (Object.keys(productWork.carryMetas).length > 0) {
      rows.push({
        label: "くり上がり",
        name: "かけ算の繰り上がり",
        text: "",
        metas: productWork.carryMetas,
        className: "division-product-carry-row",
        carryLine: true,
      });
    }
    rows.push({
      label: "かける",
      name: "かけ戻した数",
      text: productWork.productText,
      metas: productWork.productMetas,
      className: "division-product-row",
    });
    rows.push({ line: true });

    const hasNextDigit = index < digits.length - 1;
    const nextCurrent = hasNextDigit ? remainder * 10 + digits[index + 1] : remainder;
    const remainderText = alignedText(remainder, width, index);
    const combinedRemainderText = hasNextDigit ? alignedText(nextCurrent, width, index + 1) : remainderText;
    const remainderMetas = {};
    remainderText
      .split("")
      .map((char, cellIndex) => ({ char, cellIndex }))
      .filter((cell) => cell.char !== " ")
      .reverse()
      .forEach(({ cellIndex }) => {
        remainderMetas[cellIndex] = {
          step: `${current} - ${product} = ${remainder}。ひき算なので右の位から書きます。`,
          carry: hasNextDigit
            ? `引いた答えを書けたら、同じ行の右に${digits[index + 1]}をおろします。`
            : remainder < problem.divisor
              ? `あまり${remainder}は${problem.divisor}より小さいのでOKです。`
              : "あまりが割る数より小さいか見直しましょう。",
          seq,
        };
        seq += 1;
      });
    if (hasNextDigit) {
      combinedRemainderText.split("").forEach((char, cellIndex) => {
        if (char !== " " && !remainderMetas[cellIndex]) {
          remainderMetas[cellIndex] = {
            label: "わり算のおろす数",
            step: `${remainder}の右に、次の数字${digits[index + 1]}をおろして${nextCurrent}にします。`,
            carry: `次は ${nextCurrent}の中に${problem.divisor}が何回入るか考えます。`,
            seq,
          };
          seq += 1;
        }
      });
    }
    rows.push({
      label: "ひく",
      name: hasNextDigit ? "引いておろした数" : "あまり",
      text: combinedRemainderText,
      metas: remainderMetas,
      className: hasNextDigit ? "division-remainder-row" : "division-final-row",
    });

    current = remainder;
  });

  return {
    quotientText: quotientCells.join(""),
    quotientMetas,
    rows,
  };
}

function guidePanelHtml() {
  return `
    <aside class="step-guide" aria-live="polite">
      <p class="eyebrow">いま考えるところ</p>
      <h3 id="stepTitle">オレンジのマスだけ入れよう</h3>
      <p id="stepText"></p>
      <div class="carry-board">
        <span>考え方のヒント</span>
        <strong id="carryText">右の位から順番に進めます。</strong>
      </div>
      <div id="multiplyAssistMemo" class="division-multiply-assist" hidden></div>
      <div class="step-meter"><span id="stepMeter"></span></div>
    </aside>
  `;
}

function collectSteps() {
  state.steps = [...els.problemArea.querySelectorAll(".digit-input")].sort(
    (a, b) => Number(a.dataset.seq) - Number(b.dataset.seq),
  );
}

function activateCurrentStep() {
  const inputs = state.steps;
  clearAssistHighlights();
  inputs.forEach((input, index) => {
    const isDone = index < state.stepIndex;
    const isCurrent = index === state.stepIndex;
    input.disabled = !isCurrent && !isDone;
    input.tabIndex = isDone ? -1 : 0;
    input.classList.toggle("active", isCurrent);
    input.classList.toggle("locked", !isCurrent && !isDone);
  });

  const current = inputs[state.stepIndex];
  const title = document.querySelector("#stepTitle");
  const text = document.querySelector("#stepText");
  const carry = document.querySelector("#carryText");
  const multiplyMemo = document.querySelector("#multiplyAssistMemo");
  const meter = document.querySelector("#stepMeter");

  if (!current) {
    if (title) title.textContent = "完成です";
    if (text) text.textContent = "最後まで順番にできました。";
    if (carry) carry.textContent = "よく見直してから次の問題へ進みます。";
    if (multiplyMemo) {
      multiplyMemo.hidden = true;
      multiplyMemo.innerHTML = "";
    }
    if (meter) meter.style.width = "100%";
    completeProblem();
    return;
  }

  current.focus();
  const guide = guideForInput(current);
  if (title) title.textContent = `ステップ ${state.stepIndex + 1} / ${inputs.length}`;
  if (text) text.textContent = guide.text;
  if (carry) carry.textContent = guide.carry;
  if (multiplyMemo) {
    const memo = current.dataset.multiplyMemo || "";
    multiplyMemo.hidden = !memo;
    multiplyMemo.innerHTML = memo;
  }
  if (meter) meter.style.width = `${(state.stepIndex / inputs.length) * 100}%`;
}

function enterDigit(digit) {
  const current = state.steps[state.stepIndex];
  if (!current) return;
  current.value = String(digit).replace(/\D/g, "").slice(0, 1);
  current.classList.remove("correct", "wrong");
  if (current.value) checkCurrentStep();
}

function enterDigits(rawDigits) {
  const digits = String(rawDigits).replace(/\D/g, "");
  for (const digit of digits) {
    const beforeStep = state.stepIndex;
    enterDigit(digit);
    if (state.stepIndex === beforeStep) break;
  }
}

function clearAssistHighlights() {
  els.problemArea?.querySelectorAll(".assist-focus, .assist-source, .mistake-shake").forEach((element) => {
    element.classList.remove("assist-focus", "assist-source", "mistake-shake");
  });
  els.hintButton?.classList.remove("hint-pulse");
}

function highlightRelatedNumbers(input) {
  const board = input.closest(".paper-board");
  const currentRow = input.closest(".calc-row, .division-work-row");
  const currentCell = input.closest(".digit-cell");

  currentRow?.classList.add("assist-focus");
  currentCell?.classList.add("assist-focus");

  if (!board) return;
  if (board.dataset.kind === "multiplyFill") {
    board.querySelector(".fill-equation")?.classList.add("assist-source");
    return;
  }
  if (board.dataset.kind === "multiply") {
    board.querySelector(".calc-row")?.classList.add("assist-source");
    board.querySelector(".operator-row")?.classList.add("assist-source");
    return;
  }

  board.querySelector(".division-top")?.classList.add("assist-source");
  if (input.closest(".division-product-row")) {
    board.querySelector(".quotient-row")?.classList.add("assist-source");
  }
  if (input.closest(".division-remainder-row, .division-final-row")) {
    input.closest(".division-work-row")?.previousElementSibling?.classList.add("assist-source");
  }
}

function mistakeFeedbackFor(input, stepMistakes) {
  const guide = guideForInput(input);
  if (stepMistakes === 1) {
    return "ここだけもう一度。クリアは続けられます。同じマスでもう一回考えよう。";
  }
  if (stepMistakes === 2) {
    return `${guide.text} 光っている行の数字を見て、同じ位を指で追ってみよう。`;
  }
  return "ヒントを見ても大丈夫。答えは出さずに、考える場所だけ確認しよう。";
}
function applyMistakeAssist(input) {
  const stepMistakes = Number(input.dataset.mistakes || 0) + 1;
  input.dataset.mistakes = String(stepMistakes);
  state.problemMistakes += 1;
  input.classList.add("wrong", "mistake-shake");
  window.setTimeout(() => input.classList.remove("mistake-shake"), 360);
  setCharacterMood(stepMistakes >= 3 ? "thinking" : "cheer", 2400);
  recordWeakness(input);
  clearAssistHighlights();

  if (stepMistakes >= 2) {
    highlightRelatedNumbers(input);
  }
  if (stepMistakes >= 3) {
    els.hintButton?.classList.add("hint-pulse");
  }

  const title = document.querySelector("#stepTitle");
  const carry = document.querySelector("#carryText");
  if (title && stepMistakes >= 2) title.textContent = "見るところをしぼろう";
  if (carry && stepMistakes >= 3) carry.textContent = guideForInput(input).carry;

  els.feedback.textContent = mistakeFeedbackFor(input, stepMistakes);
  els.feedback.className = "feedback try";
  updateCompanion("mistake");
  input.select();
}

function weaknessLabel(input) {
  if (input.dataset.label) return input.dataset.label;
  if (state.problem.kind === "multiplyFill") return "九九あなうめ";
  if (state.problem.kind === "multiply") return input.classList.contains("carry-input") ? "かけ算のくり上がり" : "かけ算";
  if (input.closest(".quotient-row")) return "わり算の商";
  if (input.closest(".division-final-row")) return "わり算のあまり";
  const step = input.closest(".division-work-row")?.dataset.label;
  if (step === "かける") return "わり算のかけ戻し";
  if (step === "ひく") return "わり算のひき算";
  if (step === "くり上がり") return "わり算のくり上がり";
  return "わり算";
}

function recordWeakness(input) {
  const label = weaknessLabel(input);
  state.weak[label] = Number(state.weak[label] || 0) + 1;
  // Keep only the latest missed exercise per skill on this device, never the child's input.
  const p = state.problem;
  state.reviewProblems[label] = p.kind === "multiplyFill"
    ? { kind: p.kind, left: p.left, right: p.right, missingSide: p.missingSide }
    : p.kind === "divide"
      ? { kind: p.kind, dividend: p.dividend, divisor: p.divisor }
      : { kind: p.kind, top: p.top, bottom: p.bottom };
  saveProgress();
}

function wireInputFlow() {
  state.steps = [...els.problemArea.querySelectorAll(".digit-input")];
  state.steps.forEach((input) => {
    input.addEventListener("focus", () => {
      if (!input.classList.contains("active")) {
        state.steps[state.stepIndex]?.focus();
      }
    });
    input.addEventListener("beforeinput", (event) => {
      if (event.inputType === "insertText" && /^\d$/.test(event.data || "")) {
        event.preventDefault();
        enterDigit(event.data);
      }
    });
    input.addEventListener("input", () => {
      if (!input.classList.contains("active")) {
        const digits = input.value.replace(/\D/g, "");
        const extraDigits = input.classList.contains("correct") && digits.startsWith(input.dataset.answer)
          ? digits.slice(String(input.dataset.answer).length)
          : digits;
        input.value = input.classList.contains("correct") ? input.dataset.answer : "";
        if (extraDigits) {
          enterDigits(extraDigits);
        } else {
          state.steps[state.stepIndex]?.focus();
        }
        return;
      }
      enterDigits(input.value);
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") checkCurrentStep();
    });
  });
}

function checkCurrentStep() {
  const input = state.steps[state.stepIndex];
  if (!input) return;

  if (!input.value) {
    els.feedback.textContent = "オレンジのマスに数字を入れてみよう。";
    els.feedback.className = "feedback try";
    input.focus();
    return;
  }

  if (state.sessionRemaining && !state.missionStarted) {
    state.missionStarted = true;
    window.learningUsage?.missionStart();
  }
  window.learningUsage?.start(state.problem?.kind || 'multiply');

  if (input.value === input.dataset.answer) {
    input.classList.add("correct");
    input.classList.remove("wrong", "active");
    input.disabled = true;
    els.feedback.textContent = input.closest(".fill-equation")
      ? "見つけました。コインへ一歩近づきました。"
      : input.classList.contains("carry-input")
        ? "繰り上がりを書けました。次の計算に足します。"
        : "いいです。次のオレンジのマスへ進みます。";
    els.feedback.className = "feedback good";
    state.stepIndex += 1;
    activateCurrentStep();
    return;
  }

  applyMistakeAssist(input);
}

function checkAnswers() {
  checkCurrentStep();
}

function scheduleNextProblem(delay = NEXT_PROBLEM_DELAY) {
  window.clearTimeout(scheduleNextProblem.timer);
  scheduleNextProblem.timer = window.setTimeout(() => {
    if (document.querySelector(".challenge-view.active")) renderProblem();
  }, delay);
}

function earnSticker(key) {
  state.stickers[key] = Number(state.stickers[key] || 0) + 1;
}

// A subtraction needs borrowing if any low-order part of the product exceeds
// the corresponding part of the current dividend (e.g. 101 − 96).
function divisionUsesBorrowing(problem) {
  let current = 0;
  for (const digit of String(problem.dividend)) {
    current = current * 10 + Number(digit);
    const remainder = current % problem.divisor;
    const product = current - remainder;
    for (let unit = 10; unit <= current; unit *= 10) {
      if (current % unit < product % unit) return true;
    }
    current = remainder;
  }
  return false;
}

function awardPracticeStickers(comboHit, treasureOpened, earnedCoins) {
  const problem = state.problem;
  earnSticker("clear");
  earnSticker(problem.kind === "multiplyFill" ? "spark" : problem.kind);
  if (!state.hintLevel && !problem.retried) earnSticker("noHint");
  if (state.problemMistakes || state.hintLevel || problem.retried) earnSticker("effort");
  if (state.reviewMode) earnSticker("review");
  if (comboHit) earnSticker("combo");
  if (state.streak && state.streak % 5 === 0) earnSticker("streak5");
  if (state.streak && state.streak % 10 === 0) earnSticker("streak10");
  if ((state.stars / 3) % 50 === 0) earnSticker("master");
  if (isChallengeProblem(problem)) earnSticker("challenge");
  if (state.steps.some(input => input.classList.contains("carry-input"))) earnSticker("carry");
  if (problem.kind === "divide" && divisionUsesBorrowing(problem)) earnSticker("borrow");
  if (!state.sessionRemaining && state.sessionCoins > 0) earnSticker("focus");
  if (treasureOpened) earnSticker("treasure");
  if (Math.floor(state.coins / GACHA_COST) > Math.floor((state.coins - earnedCoins) / GACHA_COST)) earnSticker("coin");
  const hour = new Date(Date.now() + 9 * 60 * 60 * 1000).getUTCHours();
  if (hour >= 5 && hour < 12) earnSticker("morning");
  if (hour >= 17 && hour < 21) earnSticker("night");
  const courseSticker = {
    multiplyForest: "forest", divideRiver: "river", divideCave: "cave", divideSky: "starland",
  }[state.course];
  if (courseSticker) earnSticker(courseSticker);
}

function completeProblem() {
  if (state.completed || !state.problem) return;
  state.completed = true;
  window.learningUsage?.complete(state.problem.kind || 'multiply');

  const cleanClear = state.problemMistakes === 0 && !state.answerShown;
  const comboHit = cleanClear && (state.streak + 1) % 3 === 0;
  const firstClear = state.stars === 0;
  let earnedCoins = coinsForCompletedProblem(comboHit);
  // The first independently completed exercise unlocks one free roll, even with hints.
  if (firstClear) earnedCoins = Math.max(earnedCoins, GACHA_COST - state.coins);
  const treasure = updateTreasureProgress();
  if (treasure.opened) earnedCoins += treasure.bonus;

  const backgroundReward = advanceBackgroundQuest();
  const nextStage = updateAutoStageProgress(cleanClear);
  if (nextStage) earnedCoins += STAGE_UP_BONUS;

  state.streak = cleanClear ? state.streak + 1 : 0;
  state.stars = Number(state.stars || 0) + 3;
  state.coins = Number(state.coins || 0) + earnedCoins;
  refreshPracticeDay();
  state.solvedToday = Number(state.solvedToday || 0) + 1;
  if (state.sessionRemaining > 0) {
    state.sessionRemaining -= 1;
    state.sessionCoins += earnedCoins;
  }

  const kind = state.problem.kind || "multiply";
  awardPracticeStickers(comboHit, treasure.opened, earnedCoins);
  state.reviewMode = false;

  state.lastPraise = praiseForCompletedProblem(comboHit);
  state.history.unshift({
    title: kind === "multiplyFill"
      ? (state.problem.missingSide === "left" ? "□ × " + state.problem.right : state.problem.left + " × □") + " ＝ " + state.problem.product
      : els.problemTitle?.textContent || courseDisplayName(),
    kind,
    mistakes: state.problemMistakes,
    coins: earnedCoins,
    at: new Date().toISOString(),
  });
  state.history = state.history.slice(0, 30);

  saveProgress();
  playSuccessTone();
  celebrate();
  setCharacterMood("happy", 2400);
  if (nextStage) showStageUpParty(nextStage, STAGE_UP_BONUS);

  const extras = [];
  if (comboHit) extras.push("フィーバーボーナス");
  if (treasure.opened) extras.push(`宝箱+${treasure.bonus}`);
  if (backgroundReward) extras.push(`背景「${backgroundReward.background.name}」`);
  if (nextStage) extras.push("ステージアップ");

  els.feedback.textContent = `${state.lastPraise} ${earnedCoins}コインをゲット。${extras.length ? extras.join(" / ") : "つぎの問題へ進みます。"}`;
  els.feedback.className = "feedback good";
  try {
    updateProgress();
  } catch (error) {
    console.error(error);
  }
  if (state.trialMode || (state.sessionRemaining === 0 && state.sessionCoins > 0)) {
    const wasTrial = state.trialMode;
    if (!wasTrial) window.learningUsage?.missionComplete();
    state.trialMode = false;
    els.feedback.textContent = wasTrial ? `1問できたね！ はじめてのごほうび、${earnedCoins}コイン！` : `3問ミッション達成！ 合計${state.sessionCoins}コインをゲット。`;
    state.sessionCoins = 0;
    document.querySelector('.challenge-view')?.classList.add('session-finished');
    setText('#sessionStatus', wasTrial ? 'おためしクリア！' : '3問クリア！');
    setText('#carryText', state.coins >= GACHA_COST ? '100コインたまったよ！ ガチャで仲間を見つけよう。' : `ガチャまで、あと${GACHA_COST - state.coins}コイン！`);
    const choices = document.createElement('div');
    choices.className = 'home-actions';
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'primary-button';
    const gachaReady = state.coins >= GACHA_COST;
    next.textContent = gachaReady ? 'ガチャをまわしに行く' : 'つぎは3問あそぶ';
    next.addEventListener('click', gachaReady ? () => showView('gacha')
      : () => openCourse(state.course, {mission: true, table:state.kukuTable}));
    const home = document.createElement('button');
    home.type = 'button';
    home.className = 'ghost-button';
    home.textContent = 'きょうはここまで';
    home.addEventListener('click', () => showView('home'));
    choices.append(next, home);
    els.feedback.append(choices);
    if (gachaReady) {
      const more = document.createElement("button");
      more.className = "ghost-button";
      more.textContent = wasTrial ? "つぎは3問あそぶ" : "もう3問あそぶ";
      more.addEventListener("click", wasTrial ? startMission
        : () => openCourse(state.course, {mission:true, table:state.kukuTable}));
      choices.insertBefore(more, home);
    }
    next.focus({preventScroll:true});
    els.feedback.scrollIntoView({block:"nearest"});
    return;
  }
  scheduleNextProblem(nextStage ? STAGE_UP_PROBLEM_DELAY : treasure.opened || backgroundReward ? REWARD_PROBLEM_DELAY : NEXT_PROBLEM_DELAY);
}

function praiseForCompletedProblem(comboHit = false) {
  const problem = state.problem;
  const hasCarry = state.steps.some((input) => input.classList.contains("carry-input"));
  const noHint = state.hintLevel === 0;
  const noMiss = state.problemMistakes === 0 && !state.answerShown;
  const longProblem = isChallengeProblem(problem);

  if (!problem) return "完成。最後まで順番に追えました。";
  if (state.answerShown) return "答えを見ながら最後まで確認できました。次は同じ順番で自分で進めよう。";
  if (!noMiss) return "間違いを直して最後まで完成できました。やり直す力も大事です。";
  if (problem.kind === "multiplyFill") return comboHit ? "九九あなうめを連続で見つけました。" : "かくれた数を見つけられました。";
  if (problem.kind === "divide") return "商、かける、ひく、おろすを順番に進められました。";
  if (hasCarry) return "くり上がりも使って、筆算をていねいに進められました。";
  if (noHint && longProblem) return "ノーヒントで大きな数を最後まで進められました。";
  return "完成。計算の順番をよく追えました。";
}
function showHint() {
  const current = state.steps[state.stepIndex];
  if (!current) return;
  setCharacterMood("thinking", 2600);
  state.hintLevel += 1;
  const p = state.problem;
  const taps = Number(current.dataset.hints || 0) + 1;
  current.dataset.hints = String(taps);
  let clue = guideForInput(current).carry;
  if (p.kind === "multiplyFill") {
    const preceding = Array.from({length:p.missing - 1}, (_, i) => (i+1) * p.shown);
    clue = preceding.length ? preceding.join("、") + "。次に" + p.shown + "を足すと" + p.product + "。何番目かな？"
      : p.shown + "を1つだけ集めると、もう" + p.product + "だね。";
  } else if (taps === 1 && current.closest(".quotient-row")) {
    clue = (current.dataset.step || "").split("。")[0] + "？ かけた答えが、この数をこえないようにしよう。";
  } else if (taps === 1 && current.dataset.step?.includes(" = ")) {
    clue = current.dataset.step.split(" = ")[0] + " はいくつ？ " + (current.classList.contains("carry-input") ? "十の位を小さなマスに書こう。" : "今の位の数字に注目しよう。");
  }
  if (taps > 1) clue = current.dataset.step || clue;
  setText("#carryText",clue);
  els.feedback.textContent = clue;
  els.feedback.className = "feedback try";
  current.focus();
}

function showAnswer() {
  if (state.completed) return;
  setCharacterMood("thinking", 2600);
  state.answerShown = true;
  state.problemMistakes += 1;
  state.steps.forEach((input) => {
    input.value = input.dataset.answer;
    input.disabled = true;
    input.classList.add("correct");
    input.classList.remove("wrong", "active", "locked");
  });
  state.stepIndex = state.steps.length;
  const title = document.querySelector("#stepTitle");
  const text = document.querySelector("#stepText");
  const carry = document.querySelector("#carryText");
  const meter = document.querySelector("#stepMeter");
  const multiplyMemo = document.querySelector("#multiplyAssistMemo");
  if (title) title.textContent = "答えを表示しました";
  if (text) text.textContent = "次の問題では、オレンジの順番どおりに自分で入れてみよう。";
  if (carry) carry.textContent = "答えを見るのも大事な練習です。";
  if (multiplyMemo) {
    multiplyMemo.hidden = true;
    multiplyMemo.innerHTML = "";
  }
  if (meter) meter.style.width = "100%";
  els.feedback.textContent = "答えを見ました。次は同じ順番でやってみよう。";
  els.feedback.className = "feedback";
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'primary-button answer-retry';
  retry.textContent = '同じ問題をやってみる';
  retry.addEventListener('click', () => {
    state.customProblem = { ...state.problem, retried: true };
    renderProblem();
  });
  els.feedback.append(retry);
  retry.focus({preventScroll:true});
  els.feedback.scrollIntoView({block:"nearest"});
}
function saveProgress({ clearPastDays = false } = {}) {
  refreshPracticeDay();
  if (progressStorageFailed) return false;
  const values = {
    hp_streak: state.streak,
    hp_stars: state.stars,
    hp_coins: state.coins,
    [state.solvedDay]: state.solvedToday,
    hp_settings: state.settings,
    hp_history: state.history,
    hp_weak: state.weak,
    hp_review_problems: state.reviewProblems,
    hp_rewards: state.rewards,
    hp_stickers: state.stickers,
    hp_gacha_collection: state.gachaCollection,
    hp_gacha_fragments: state.gachaFragments,
    hp_selected_companion: state.selectedCompanion,
    hp_reward_filter: state.rewardFilter,
    hp_treasure_progress: state.treasureProgress,
    hp_auto_progress: state.autoProgress,
    hp_background_quest: state.backgroundQuest,
  };

  // Preserve existing key names for returning players. Roll back completed writes
  // if one item fails, e.g. a larger history entry exceeds the browser quota.
  const written = [];
  try {
    if (clearPastDays) {
      for (const key of Object.keys(localStorage)) {
        if (/^hp_solved_\d{4}-\d{2}-\d{2}$/.test(key) && key !== state.solvedDay) values[key] = null;
      }
    }
    for (const [key, value] of Object.entries(values)) {
      const previous = localStorage.getItem(key);
      const next = typeof value === "object" ? JSON.stringify(value) : String(value);
      if (value === null) localStorage.removeItem(key);
      else if (previous !== next) localStorage.setItem(key, next);
      else continue;
      written.push([key, previous]);
    }
    return true;
  } catch {
    for (const [key, previous] of written.reverse()) {
      try {
        if (previous === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous);
      } catch { /* The browser may have revoked storage access altogether. */ }
    }
    warnAboutStorage();
    return false;
  }
}

function renderPracticeWeek(weak) {
  const chart = document.querySelector("#weekChart");
  if (!chart || !document.querySelector(".parent-view.active")) return;
  const today = new Date(Date.now() + 9 * 3600000);
  const days = Array.from({length:7}, (_, index) => {
    const day = new Date(today.getTime() - (6 - index) * 86400000);
    const count = index === 6 ? state.solvedToday : Number(readProgress("hp_solved_" + day.toISOString().slice(0,10)));
    return {label:(day.getUTCMonth()+1) + "/" + day.getUTCDate(), count:Math.max(0, Math.floor(count || 0))};
  });
  const highest = Math.max(1,...days.map(day => day.count));
  const total = days.reduce((n,day) => n + day.count,0);
  const active = days.filter(day => day.count).length;
  setText("#weekText", total ? active + "日で " + total + "問クリア" : "最初の1問を解くと、ここに記録が残ります。");
  chart.replaceChildren(...days.map(({label,count}) => {
    const item = document.createElement("li");
    const bar = document.createElement("i");
    bar.style.height = Math.round(46 * count / highest + 3) + "px";
    const mark = document.createElement("strong");
    mark.textContent = count + "問";
    item.setAttribute("aria-label", label + " に " + count + "問");
    item.append(mark,bar,label);
    return item;
  }));
  const tip = document.querySelector("#parentTip");
  const label = weak?.[0] || "";
  const [url,title] = label.includes("九九") ? ["kuku-table","九九表で苦手な段をいっしょに確認"]
    : isDivisionWeakness(label) ? ["seo-parent-division-help","割り算で手が止まった時の声かけ"]
    : label.includes("くり上がり") ? ["seo-parent-carry-help","繰り上がりを忘れた時の声かけ"]
    : label ? ["seo-calculation-mistakes","計算ミスを一緒に見直すコツ"] : ["parent-guide","家庭での練習の進め方"];
  tip.href = "./" + url;
  tip.textContent = title;
}

function renderParentDashboard() {
  const goal = Number(state.settings.dailyGoal || 3);
  const solvedToday = Number(state.solvedToday || 0);
  const solvedTotal = Math.floor(Number(state.stars || 0) / 3);
  const left = Math.max(0, goal - solvedToday);
  const focusLabels = {
    all: "ぜんぶ",
    multiply: "かけ算",
    divide: "わり算",
  };
  const weak = topWeakness();

  renderPracticeWeek(weak);
  if (els.parentSolvedToday) els.parentSolvedToday.textContent = `${solvedToday} / ${goal}`;
  if (els.parentGoalText) {
    els.parentGoalText.textContent = left > 0 ? `今日の目標まで、あと${left}問。` : "今日の目標を達成しました。";
  }
  if (els.parentTotalSolved) els.parentTotalSolved.textContent = `${solvedTotal}問`;
  if (els.parentStreak) els.parentStreak.textContent = state.streak;
  if (els.parentFocusText) els.parentFocusText.textContent = focusLabels[state.settings.focus] || "ぜんぶ";
  if (els.parentWeakPointText) {
    els.parentWeakPointText.textContent = weak
      ? `いまは「${weak[0]}」を多めに見るとよさそうです。`
      : "まだ苦手記録はありません。";
  }
  if (els.parentWeakList) {
    const weakItems = Object.entries(state.weak || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    els.parentWeakList.innerHTML = weakItems.length
      ? weakItems.map(([label, count]) => `<span>${escapeHtml(label)} ${count}回</span>`).join("")
      : "<span>まだ記録なし</span>";
  }
  if (els.parentReviewButton) els.parentReviewButton.disabled = !weak;
  renderHistory();
}

function renderHistory() {
  if (!els.historyList) return;
  const items = (state.history || []).slice(0, 8);
  els.historyList.innerHTML = items.length
    ? items
        .map((item) => {
          const kind = item.kind === "divide" ? "わり算" : item.kind === "multiplyFill" ? "九九あなうめ" : "かけ算";
          const title = item.title || kind;
          const result = item.mistakes ? `ミス${item.mistakes}` : "ノーミス";
          return `<div class="history-item"><strong>${escapeHtml(title)}</strong><span>${kind} / ${result}</span></div>`;
        })
        .join("")
    : '<p class="mini-copy">まだ記録はありません。</p>';
}

function topWeakness() {
  const entries = Object.entries(state.weak || {}).filter(([, count]) => Number(count) > 0);
  if (entries.length === 0) return null;
  return entries.sort((a, b) => Number(b[1]) - Number(a[1]))[0];
}

function updateProgress() {
  refreshPracticeDay();
  const goal = Math.max(1, Number(state.settings.dailyGoal) || 3);
  const done = Number(state.solvedToday) || 0;
  const returning = state.stars > 0;
  setText("#playLabel", returning ? (done >= goal ? "もう3問あそぶ" : "きょうの3問に挑戦") : "まずは1問あそぶ");
  setText("#todayDone", "きょう " + done + "問" + (done >= goal ? "　目標達成！" : " ／ 目標 " + goal + "問"));
  document.querySelector("#dayStrip").hidden = !returning;
  document.querySelector("#homeReview").hidden = !topWeakness();
  document.querySelector("#playGacha").hidden = state.coins < GACHA_COST;
  const buddy = ((state.selectedCompanion !== "main" || ownedPrizeCount() > 1) && GACHA_PRIZES.find(prize => prize.key === state.selectedCompanion)) || GACHA_PRIZES[49];
  const sidePortraits = [document.querySelector(".cat-left"), document.querySelector(".cat-right")];
  [GACHA_PRIZES[4], GACHA_PRIZES[22]].forEach((cat,index) => {
    const friend = cat === buddy ? GACHA_PRIZES[0] : cat;
    sidePortraits[index].src = friend.image;
    sidePortraits[index].alt = friend.name;
  });
  const portrait = document.querySelector("#forestBuddy");
  portrait.src = buddy.image;
  portrait.alt = buddy.name;
  document.querySelector("#forestSum").innerHTML = returning ? "全50種類 <b>★</b>" : "12 × 3 = <b>？</b>";
  const dailyProgress = document.querySelector('#dailyLearningProgress');
  if (dailyProgress) { dailyProgress.max = goal; dailyProgress.value = Math.min(done, goal); }
  els.streak.textContent = state.streak;
  els.stars.textContent = state.coins;
  const solvedTotal = Math.floor(state.stars / 3);
  if (els.rankTitle) els.rankTitle.textContent = rankFor(solvedTotal).name;
  const coin = coinProgress();
  if (els.missionProgress) {
    els.missionProgress.style.width = `${coin.ready > 0 ? 100 : Math.max(8, coin.percent)}%`;
  }
  const missionText = document.querySelector("#missionText");
  if (missionText) {
    missionText.textContent =
      coin.ready > 0 ? `ガチャを${coin.ready}回まわせます。` : `あと${coin.need}コインでガチャ。1問ずつためよう。`;
  }
  if (els.homeCoinText) els.homeCoinText.textContent = state.coins.toLocaleString("ja-JP") + "コイン";
  const ready = coin.ready > 0;
  setText("#homeGachaText", ready ? coin.ready + "回まわせるよ！"
    : returning ? "あと" + coin.need + "コイン" : "はじめは1問で1回！");
  setText("#homeGachaLabel", ready ? "ガチャをまわす" : "ガチャを見る");
  document.querySelector("#homeGachaProgress").value = ready ? 100 : state.coins % GACHA_COST;
  document.querySelector("#homeGachaButton").classList.toggle("ready", ready);
  els.badgeList.innerHTML =
    coin.ready > 0 ? '<span class="badge">ガチャOK</span>' : '<span class="badge">あと' + coin.need + 'コイン</span>';
  updateComboPanel();
  updatePlayRewardPanel();
  updateStageStatusPanel();
  updateBackgroundQuestUi();
  renderParentDashboard();
  updateCompanion();
}

function updateBackgroundQuestUi() {
  const selected = selectedBackgroundInfo();
  const next = nextBackgroundQuestInfo();
  if (els.heroPanel) {
    els.heroPanel.style.setProperty("--home-bg", `url("${selected.background.image}")`);
    els.heroPanel.classList.add("has-quest-bg");
    BACKGROUND_FRAMES.forEach((frame) => els.heroPanel.classList.remove(frame.className));
    els.heroPanel.classList.add(selected.frame.className);
  }
  if (els.homeJourneyTitle) els.homeJourneyTitle.textContent = next.complete ? "背景コンプリート" : `背景まであと${next.left}問`;
  if (els.homeJourneyText) {
    els.homeJourneyText.textContent = next.complete
      ? `全${BACKGROUND_REWARDS.length}背景とフレームを集めました。好きな背景を選べます。`
      : `九九あなうめをあと${next.left}問クリアすると、新しいホーム背景がもらえます。`;
  }
  if (els.homeJourneyProgress) els.homeJourneyProgress.style.width = `${next.complete ? 100 : Math.max(4, next.progress)}%`;
}

function updateComboPanel() {
  const combo = state.streak % 3;
  const fever = state.streak > 0 && combo === 0;
  const remaining = combo === 0 ? 3 : 3 - combo;
  if (els.comboProgress) els.comboProgress.style.width = `${(fever ? 1 : combo / 3) * 100}%`;
  if (els.comboText) els.comboText.textContent = fever ? `${state.streak}れんぞく。フィーバー中` : `あと${remaining}問でフィーバー`;
  if (els.comboPanel) els.comboPanel.classList.toggle("fever", fever);
}

function updatePlayRewardPanel() {
  if (!els.playRewardTitle || !els.playRewardText || !els.playRewardProgress) return;
  const coin = coinProgress();
  setText(".play-reward-panel .eyebrow", state.problem?.kind === "multiplyFill" ? "九九のごほうび" : "ガチャまで");
  if (state.problem?.kind === "multiplyFill" || state.mode === "multiplyFill") {
    const next = nextBackgroundQuestInfo();
    els.playRewardTitle.textContent = next.complete ? "背景コンプリート" : `背景まであと${next.left}問`;
    els.playRewardText.textContent = next.complete
      ? "すべてのホーム背景とフレームを集めました。"
      : `次は「${next.next.background.name}」${next.next.frame.level > 1 ? `の${next.next.frame.name}` : ""}がもらえます。`;
    els.playRewardProgress.style.width = `${next.complete ? 100 : Math.max(6, next.progress)}%`;
    return;
  }
  if (coin.ready > 0) {
    els.playRewardTitle.textContent = `ガチャ${coin.ready}回ぶん`;
    els.playRewardText.textContent = "ホームかガチャ画面でキャラ景品をゲットできます。";
    els.playRewardProgress.style.width = "100%";
    return;
  }
  els.playRewardTitle.textContent = `あと${coin.need}コイン`;
  els.playRewardText.textContent = `${gachaProblemEstimate(coin)}でガチャに届きます。1問ごとにゲージが進みます。`;
  els.playRewardProgress.style.width = `${Math.max(8, coin.percent)}%`;
}

function updateStageStatusPanel() {
  const coin = coinProgress();
  const treasure = treasureProgressInfo();
  if (els.activeCourseTitle) els.activeCourseTitle.textContent = selectedCourseName();
  if (els.currentStageName) {
    els.currentStageName.textContent =
      state.course === "autoAdventure" || state.mode === "auto" ? `${courseDisplayName()} / ${autoStageProgressText()}` : courseDisplayName();
  }
  if (els.treasureGoalText) {
    els.treasureGoalText.textContent = treasure.left === 1 ? "あと1問で宝箱" : `あと${treasure.left}問で宝箱`;
  }
  if (els.stageCoinGoalText) els.stageCoinGoalText.textContent = coin.ready > 0 ? `ガチャ${coin.ready}回` : `あと${coin.need}コイン`;
}
function celebrate() {
  els.celebration.innerHTML = "";
  for (let i = 0; i < 24; i += 1) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.style.left = `${randomInt(6, 94)}vw`;
    spark.style.animationDelay = `${randomInt(0, 220)}ms`;
    els.celebration.appendChild(spark);
  }
  window.setTimeout(() => {
    els.celebration.innerHTML = "";
  }, 1200);
}

function showStageUpParty(stage, bonus = STAGE_UP_BONUS) {
  if (!els.stageUpOverlay || !stage) return;
  if (els.stageUpTitle) els.stageUpTitle.textContent = `${stage.name}へ！`;
  if (els.stageUpText) els.stageUpText.textContent = "新しい問題に挑戦できます。ステージアップボーナスもゲット。";
  if (els.stageUpBonus) els.stageUpBonus.textContent = `+${bonus}コイン`;
  els.stageUpOverlay.classList.add("show");
  els.stageUpOverlay.setAttribute("aria-hidden", "false");

  window.clearTimeout(showStageUpParty.timer);
  showStageUpParty.timer = window.setTimeout(() => {
    els.stageUpOverlay.classList.remove("show");
    els.stageUpOverlay.setAttribute("aria-hidden", "true");
  }, 2600);
}

function showGachaParty(prize) {
  if (!els.gachaParty || !prize) return;
  const symbols = [prize.icon, "星", "♪", "100", "コ", prize.duplicate ? "かけら" : "大当たり"];
  els.gachaParty.className = `gacha-party-overlay show rarity-${prize.rarity}`;
  els.gachaParty.innerHTML = `
    <div class="party-burst"></div>
    <div class="party-prize" data-rarity="${escapeHtml(prize.rarity)}">
      ${prizeVisualHtml(prize)}
      <strong>${escapeHtml(prize.duplicate ? "かけらゲット" : prize.name)}</strong>
      <small>${escapeHtml(rarityLabel(prize.rarity))} / ${escapeHtml(prize.duplicate ? `${prize.fragmentsEarned}かけら` : prize.kind)}</small>
    </div>
    ${Array.from({ length: 46 }, (_, index) => {
      const symbol = symbols[index % symbols.length];
      return `<span class="party-spark" style="--x:${randomInt(4, 96)}%; --delay:${randomInt(0, 420)}ms; --rot:${randomInt(-28, 28)}deg;">${escapeHtml(symbol)}</span>`;
    }).join("")}
  `;
  window.clearTimeout(showGachaParty.timer);
  showGachaParty.timer = window.setTimeout(() => {
    els.gachaParty.classList.remove("show");
  }, 1850);
  window.setTimeout(() => {
    if (!els.gachaParty.classList.contains("show")) {
      els.gachaParty.innerHTML = "";
      els.gachaParty.className = "gacha-party-overlay";
    }
  }, 2200);
}
function renderGachaUi() {
  const coin = coinProgress();
  const hasCoin = state.coins >= GACHA_COST;
  const canRoll = hasCoin && !state.gachaRolling;
  const gachaView = document.querySelector(".gacha-view");
  gachaView?.classList.toggle("has-ticket", hasCoin);
  gachaView?.classList.toggle("has-result", Boolean(state.lastGachaPrize));
  if (els.gachaCoinText) els.gachaCoinText.textContent = state.coins;
  if (els.gachaTicketText) els.gachaTicketText.textContent = `${coin.ready}回`;
  if (els.gachaNeedText) els.gachaNeedText.textContent = canRoll ? "OK" : `${coin.need}`;
  if (els.gachaProgressText) {
    els.gachaProgressText.textContent = hasCoin ? `いま${coin.ready}回まわせます` : `${gachaProblemEstimate(coin)} / あと${coin.need}コイン`;
  }
  if (els.gachaProgress) els.gachaProgress.style.width = `${hasCoin ? 100 : Math.max(8, coin.percent)}%`;
  if (els.gachaButton) {
    els.gachaButton.disabled = !canRoll;
    els.gachaButton.hidden = !hasCoin;
    els.gachaButton.textContent = state.gachaRolling ? "ガチャ演出中..." : "ガチャをまわす（100コイン）";
  }
  const earnButton = document.querySelector('#gachaEarnButton');
  if (earnButton) earnButton.hidden = hasCoin;
  if (els.gachaResultIcon && els.gachaResultTitle && els.gachaResultText) {
    document.querySelector(".gacha-result")?.classList.toggle("has-prize", Boolean(state.lastGachaPrize));
    if (state.lastGachaPrize) {
      els.gachaResultIcon.innerHTML = prizeVisualHtml(state.lastGachaPrize);
      if (els.gachaResultRarity) {
        els.gachaResultRarity.textContent = state.lastGachaPrize.rarity;
        els.gachaResultRarity.className = `rarity-badge rarity-${state.lastGachaPrize.rarity}`;
      }
      els.gachaResultTitle.textContent = state.lastGachaPrize.exchanged
        ? `${state.lastGachaPrize.name}を交換しました`
        : state.lastGachaPrize.duplicate
          ? "かけらゲット"
          : `${state.lastGachaPrize.name}をゲット`;
      els.gachaResultText.textContent = state.lastGachaPrize.duplicate
        ? `${state.lastGachaPrize.name}は持っています。${state.lastGachaPrize.fragmentsEarned}かけらになりました。`
        : `${rarityLabel(state.lastGachaPrize.rarity)}の${state.lastGachaPrize.kind}です。`;
    } else {
      els.gachaResultIcon.textContent = "?";
      if (els.gachaResultRarity) {
        els.gachaResultRarity.textContent = "";
        els.gachaResultRarity.className = "rarity-badge";
      }
      els.gachaResultTitle.textContent = "まだまわしていません";
      els.gachaResultText.textContent = "100コインためるとガチャに挑戦できます。";
    }
  }
  if (els.gachaPrizePreview && gachaView?.classList.contains("active")) {
    els.gachaPrizePreview.innerHTML = [0, 4, 22, 31, 39, 44, 45, 49].map(index => GACHA_PRIZES[index])
      .map((prize) => {
        const owned = ownedPrize(prize);
        return `
          <div class="gacha-prize-card ${owned ? "owned" : ""}" data-rarity="${escapeHtml(prize.rarity)}">
            <span class="prize-portrait">${prizeVisualHtml(prize)}</span>
            <strong>${escapeHtml(prize.name)}</strong>
            <small>${escapeHtml(rarityLabel(prize.rarity))}</small>
          </div>
        `;
      })
      .join("");
  }
}
function rollGacha() {
  if (state.gachaRolling || state.coins < GACHA_COST) return;
  const prize = pickGachaPrize();
  const alreadyOwned = (state.gachaCollection[prize.key] || 0) > 0;
  const fragmentsEarned = alreadyOwned ? duplicateFragmentsFor(prize) : 0;
  const resultPrize = { ...prize, duplicate: alreadyOwned, fragmentsEarned };
  const gachaView = document.querySelector(".gacha-view");
  gachaView?.classList.add("rolling", `rarity-${prize.rarity}`);
  state.gachaRolling = true;
  state.coins -= GACHA_COST;
  earnSticker("gacha");
  if (alreadyOwned) {
    state.gachaFragments += fragmentsEarned;
  } else {
    state.gachaCollection[prize.key] = 1;
  }
  state.lastGachaPrize = resultPrize;
  saveProgress();
  updateProgress();
  celebrate();
  showGachaParty(resultPrize);
  setCharacterMood("happy", 1800);
  window.setTimeout(() => {
    gachaView?.classList.remove("rolling", "rarity-N", "rarity-R", "rarity-SR", "rarity-UR");
    state.gachaRolling = false;
    updateProgress();
  }, 700);
}

function updateCompanion(event = "") {
  const solvedTotal = Math.floor(state.stars / 3);
  const world = [...WORLDS].reverse().find((item) => solvedTotal >= item.target) || WORLDS[0];
  const nextWorld = WORLDS.find((item) => solvedTotal < item.target);
  const nextReward = REWARDS.find((reward) => solvedTotal < reward.at);
  const coin = coinProgress();
  renderGachaUi();

  if (els.mapView) {
    const stageImage = world.image || WORLDS[0].image;
    els.mapView.classList.toggle("has-stage-art", Boolean(stageImage));
    if (stageImage) els.mapView.style.setProperty("--stage-art", `url("${stageImage}")`);
  }
  if (els.mapTitle) els.mapTitle.textContent = world.name;
  if (els.homeStageName) els.homeStageName.textContent = world.name;
  if (els.homeStageText) els.homeStageText.textContent = world.text;
  if (els.mapStageNote) els.mapStageNote.textContent = `${world.name}を進行中。${world.text}`;
  if (els.mapCurrentPlace) els.mapCurrentPlace.textContent = world.name;
  if (els.mapCurrentText) els.mapCurrentText.textContent = world.text;
  if (els.mapNextPlace) els.mapNextPlace.textContent = nextWorld ? nextWorld.name : "まだ見ぬ場所";
  if (els.mapNextText) els.mapNextText.textContent = nextWorld ? `あと${nextWorld.target - solvedTotal}問で到着` : "これから追加予定です。";
  if (els.mapRewardName) els.mapRewardName.textContent = nextReward ? nextReward.name : "すべて集めました";
  if (els.mapRewardText) els.mapRewardText.textContent = nextReward ? `あと${nextReward.at - solvedTotal}問で開く` : "ごほうび部屋を見に行こう。";
  if (els.mapJourneyText || els.mapJourneyProgress) {
    const base = world.target;
    const end = nextWorld?.target || Math.max(world.target + 10, solvedTotal + 1);
    const current = Math.max(0, solvedTotal - base);
    const total = Math.max(1, end - base);
    const remaining = Math.max(end - solvedTotal, 0);
    if (els.mapJourneyText) els.mapJourneyText.textContent = nextWorld ? `${current} / ${total}マス進行中。あと${remaining}問で${nextWorld.name}` : `${world.name}を進行中。`;
    if (els.mapJourneyProgress) els.mapJourneyProgress.style.width = `${Math.max(8, Math.min(100, (current / total) * 100))}%`;
  }
  if (els.homeNextReward) els.homeNextReward.textContent = `${ownedPrizeCount()} / ${GACHA_PRIZES.length}こ`;
  if (els.homeRewardText) {
    els.homeRewardText.textContent = coin.ready > 0 ? `ガチャを${coin.ready}回まわせます。かけら${state.gachaFragments}こ。` : `${gachaProblemEstimate(coin)}でガチャ。かけら${state.gachaFragments}こ。`;
  }
  if (els.nextRewardText) {
    els.nextRewardText.textContent = `キャラ${ownedPrizeCount()} / ${GACHA_PRIZES.length}体、称号${titleBadgeCount()} / ${TITLE_BADGES.length}こ。`;
  }
  if (els.mapStages) {
    els.mapStages.innerHTML = WORLDS.map(
      (item) => `
        <div class="stage-card ${item.name === world.name ? "current" : solvedTotal >= item.target ? "cleared" : "locked"}">
          <span class="stage-icon">${item.icon}</span>
          <strong>${item.name}</strong>
          <span>${item.name === world.name ? "挑戦中" : solvedTotal >= item.target ? "到着" : `${item.target}問から`}</span>
        </div>
      `,
    ).join("");
  }
  if (els.mapTrail) {
    const pos = solvedTotal % 10;
    els.mapTrail.innerHTML = Array.from({ length: 10 }, (_, index) => {
      const stateClass = index < pos ? "passed" : index === pos ? "current" : "next";
      const tileIcon = index === pos ? "星" : index < pos ? world.icon : "";
      const runner = index === pos ? `<img class="map-runner" src="${CHARACTER_IMAGES.cheer}" alt="" />` : "";
      return `<span class="${stateClass}"><b><span class="map-tile-icon">${tileIcon}</span>${runner}</b><small>${index + 1}</small></span>`;
    }).join("");
  }
  if (els.rewardShelf && document.querySelector(".rewards-view.active")) {
    const activeFilter = RARITY_ORDER.includes(state.rewardFilter) ? state.rewardFilter : "all";
    const filteredRewards = GACHA_PRIZES.filter((reward) => activeFilter === "all" || reward.rarity === activeFilter);
    const filterHtml = ["all", ...RARITY_ORDER].map((filter) => {
      const label = filter === "all" ? "ぜんぶ" : filter;
      const count = filter === "all" ? ownedPrizeCount() : GACHA_PRIZES.filter((prize) => prize.rarity === filter && ownedPrize(prize)).length;
      const total = filter === "all" ? GACHA_PRIZES.length : GACHA_PRIZES.filter((prize) => prize.rarity === filter).length;
      return `<button class="reward-filter-button ${activeFilter === filter ? "active" : ""}" type="button" data-reward-filter="${filter}">${label}<span>${count}/${total}</span></button>`;
    }).join("");
    const treasureHtml = filteredRewards.map((reward) => {
      const count = state.gachaCollection[reward.key] || 0;
      const unlocked = count > 0;
      const selected = state.selectedCompanion === reward.key;
      const cost = exchangeCostFor(reward);
      const canExchange = !unlocked && state.gachaFragments >= cost;
      return `
        <div class="reward-treasure ${unlocked ? "unlocked" : "locked"} ${selected ? "selected" : ""}" data-rarity="${reward.rarity}">
          <span class="treasure-icon">${prizeVisualHtml(reward, !unlocked)}</span>
          <strong>${unlocked ? reward.name : "？？？"}</strong>
          <small>${unlocked ? `${rarityLabel(reward.rarity)} / ${selected ? "相棒中" : reward.kind}` : `${rarityLabel(reward.rarity)} / ${cost}かけら`}</small>
          ${unlocked ? `<button class="mini-action-button" type="button" data-companion="${reward.key}" ${selected ? "disabled" : ""}>${selected ? "相棒中" : "相棒にする"}</button>` : `<button class="mini-action-button exchange-button" type="button" data-exchange="${reward.key}" ${canExchange ? "" : "disabled"}>${canExchange ? "交換する" : `あと${cost - state.gachaFragments}`}</button>`}
        </div>
      `;
    }).join("");
    const stickerHtml = STICKERS.map((sticker) => {
      const count = state.stickers[sticker.key] || 0;
      return `<div class="sticker-card ${count > 0 ? "owned" : "empty"}"><span>${stickerVisualHtml(sticker, count === 0)}</span><strong>${sticker.name}</strong><small>${count}まい / ${sticker.note}</small></div>`;
    }).join("");
    const titleHtml = titleBadgeStatus().map((badge) => `<div class="title-card ${badge.isUnlocked ? "owned" : "empty"}"><span>${titleBadgeVisualHtml(badge)}</span><strong>${badge.isUnlocked ? badge.name : "？？？"}</strong><small>${badge.note}</small></div>`).join("");
    const backgroundNext = nextBackgroundQuestInfo();
    const backgroundHtml = BACKGROUND_REWARDS.map((background) => {
      const frameLevel = unlockedFrameLevelForBackground(background.id);
      const unlocked = frameLevel > 0;
      const selected = state.backgroundQuest.selected === background.id;
      const frame = BACKGROUND_FRAMES.find((item) => item.level === frameLevel) || BACKGROUND_FRAMES[0];
      return `<div class="background-card ${unlocked ? "owned" : "locked"} ${selected ? "selected" : ""} ${frame.className}"><span class="background-thumb" ${unlocked ? 'style="background-image:url(' + background.image.replace('quest-v1-16x9/', 'quest-v1/') + ')"' : ''}></span><strong>${unlocked ? background.name : "？？？"}</strong><small>${unlocked ? frame.name : "まだ見つかっていません"}</small><button class="mini-action-button" type="button" data-background-select="${background.id}" ${unlocked && !selected ? "" : "disabled"}>${selected ? "ホーム背景" : unlocked ? "背景にする" : "ロック中"}</button></div>`;
    }).join("");
    els.rewardShelf.innerHTML = `
      <section class="reward-section reward-overview"><div class="reward-summary-grid"><div><p class="eyebrow">キャラ</p><strong>${ownedPrizeCount()} / ${GACHA_PRIZES.length}体</strong><span>相棒にしたいキャラを選べます。</span></div><div><p class="eyebrow">かけら</p><strong>${state.gachaFragments}こ</strong><span>重複したキャラはかけらになります。</span></div><div><p class="eyebrow">称号</p><strong>${titleBadgeCount()} / ${TITLE_BADGES.length}こ</strong><span>続けると解放されます。</span></div><div class="rarity-chip-row">${raritySummaryHtml()}</div></div></section>
      <section class="reward-section background-book"><h3>ホーム背景 <span>${state.backgroundQuest.unlockedStage} / ${BACKGROUND_REWARDS.length * BACKGROUND_FRAMES.length}こ・次まで${backgroundNext.complete ? 0 : backgroundNext.left}問</span></h3><p class="background-book-note">九九あなうめを50問クリアするたびに、背景やフレームがふえます。</p><div class="background-grid">${backgroundHtml}</div></section>
      <section class="reward-section"><h3>キャラコレクション <span>${ownedPrizeCount()} / ${GACHA_PRIZES.length}体・かけら${state.gachaFragments}こ</span></h3><div class="reward-filter-bar">${filterHtml}</div><div class="treasure-grid">${treasureHtml}</div></section>
      <section class="reward-section sticker-book"><h3>練習シール</h3><div class="sticker-grid">${stickerHtml}</div></section>
      <section class="reward-section title-book"><h3>称号バッジ <span>${titleBadgeCount()} / ${TITLE_BADGES.length}こ</span></h3><div class="title-grid">${titleHtml}</div></section>
    `;
  }
  renderParentDashboard();
  const weak = topWeakness();
  if (els.weakPointText) els.weakPointText.textContent = weak
    ? "「" + weak[0] + "」をもう一度やってみよう。"
    : "まだまちがえた問題はないよ。好きなコースをえらんでみよう！";
  if (els.reviewButton) els.reviewButton.textContent = weak ? "復習をはじめる" : "練習の種類をえらぶ";
  if (els.coachMessage) {
    const messages = {
      complete: state.lastPraise || "順番を守って最後までできたね。",
      mistake: "間違いは発見です。どの手順で迷ったか見つけよう。",
      weak: "苦手ポイントを記録しました。あとで復習できます。",
    };
    els.coachMessage.textContent = messages[event] || (weak ? `今日は「${weak[0]}」を一緒に攻略しよう。` : "オレンジのマスだけ見れば大丈夫。ゆっくり進もう。");
  }
}
function parseCustomProblem(text) {
  const cleaned = text.normalize("NFKC").replace(/\s/g, "").replace(/[×xX]/, "*").replace("÷","/");
  let match = cleaned.match(/^([1-9]\d{0,2})\*([1-9]\d{0,2})$/);
  if (match) return buildMultiplyProblem(Number(match[1]), Number(match[2]));
  match = cleaned.match(/^([1-9]\d{0,5})\/([1-9]\d?)$/);
  if (!match) return null;
  const a = Number(match[1]), b = Number(match[2]);
  return buildDivideProblem(b, Math.floor(a / b), a % b);
}
function buildReviewProblem(label) {
  const p = state.reviewProblems[label];
  if (p?.kind === "multiplyFill" && [p.left, p.right].every(n => Number.isInteger(n) && n > 0 && n <= 9)) {
    return buildMultiplyFillProblem(p.left, p.right, p.missingSide === "left" ? "left" : "right");
  }
  if (p?.kind === "divide" && Number.isSafeInteger(p.dividend) && p.dividend >= 0 && Number.isSafeInteger(p.divisor) && p.divisor > 0) {
    return buildDivideProblem(p.divisor, Math.floor(p.dividend / p.divisor), p.dividend % p.divisor);
  }
  if (p?.kind === "multiply" && [p.top, p.bottom, p.top * p.bottom].every(n => Number.isSafeInteger(n) && n >= 0)) {
    return buildMultiplyProblem(p.top, p.bottom);
  }
  // Older progress records contain only a skill label.
  if (label.includes("九九")) return makeMultiplyFillProblem();
  if (isDivisionWeakness(label)) return buildDivideProblem(3, 24);
  return buildMultiplyProblem(23, 4);
}

function startReviewProblem() {
  const weak = topWeakness();
  if (!weak) {
    showView("courseSelect");
    return;
  }
  state.kukuTable = 0;
  state.reviewMode = true;
  const problem = buildReviewProblem(weak[0]);
  const course = problem.kind === "multiplyFill" ? "multiplyFill"
    : problem.kind === "divide" ? (problem.remainder ? "divideCave" : "divideRiver")
    : problem.bottom >= 100 ? "multiplyCastle" : problem.bottom >= 10 ? "multiplyMountain"
    : problem.top < 10 ? "starter" : "multiplyForest";
  state.course = course;
  state.mode = COURSES[course].mode;
  state.level = COURSES[course].level;
  state.customProblem = problem;
  els.courseButtons.forEach(item => item.classList.toggle("active", item.dataset.course === course));
  showView("challenge");
  renderProblem();
}

function startParentReview() {
  if (topWeakness()) {
    startReviewProblem();
    return;
  }
  showView("review");
}
function playSuccessTone() {
  if (!state.settings.sound) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  let ctx;
  const release = async () => {
    try { await ctx?.close(); } catch { /* Already closed by the browser. */ }
  };
  try {
    ctx = new AudioContext();
    if (ctx.state === "suspended") return release();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 720;
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = release;
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Audio is optional, even if the browser blocks the context.
    release();
  }
}

function initSettingsUi() {
  if (els.dailyGoal) els.dailyGoal.value = state.settings.dailyGoal;
  if (els.practiceFocus) els.practiceFocus.value = state.settings.focus;
  if (els.soundToggle) els.soundToggle.checked = state.settings.sound;
}

function saveSettingsFromUi() {
  state.settings.dailyGoal = Math.max(1, Math.min(20, Math.round(Number(els.dailyGoal?.value) || 3)));
  if (els.dailyGoal) els.dailyGoal.value = state.settings.dailyGoal;
  state.settings.focus = els.practiceFocus?.value || "all";
  state.settings.sound = !!els.soundToggle?.checked;
  saveProgress();
  updateProgress();
}

function showParentResetMessage(message) {
  if (!els.parentResetMessage) return;
  els.parentResetMessage.textContent = message;
  window.clearTimeout(showParentResetMessage.timer);
  showParentResetMessage.timer = window.setTimeout(() => {
    els.parentResetMessage.textContent = "";
  }, 2600);
}

function resetRewardData(type) {
  const messages = {
    coins: "コインを0に戻します。学習履歴は残ります。よろしいですか？",
    gacha: "キャラ景品を空に戻します。学習履歴は残ります。よろしいですか？",
    all: "コインとキャラ景品をリセットします。学習履歴は残ります。よろしいですか？",
  };
  if (!window.confirm(messages[type] || messages.all)) return;

  if (type === "coins" || type === "all") {
    state.coins = 0;
    state.treasureProgress = 0;
  }
  if (type === "gacha" || type === "all") {
    state.gachaCollection = { main: 1 };
    state.gachaFragments = 0;
    state.selectedCompanion = "main";
    state.lastGachaPrize = null;
  }

  const saved = saveProgress();
  updateProgress();
  const doneMessage =
    type === "coins"
      ? "コインを0に戻しました。"
      : type === "gacha"
        ? "キャラ景品を空に戻しました。"
        : "コインとキャラ景品をリセットしました。";
  showParentResetMessage(saved ? doneMessage : "今回の画面だけリセットしました。端末には保存できませんでした。");
}

function resetAllProgressData() {
  const message =
    "解いた問題数、連続正解、苦手記録、コイン、ガチャ、シール、称号、背景など、これまでの記録をすべてリセットします。よろしいですか？";
  if (!window.confirm(message)) return;

  const preservedSettings = state.settings;

  state.mode = "auto";
  state.level = 1;
  state.course = "autoAdventure";
  state.problem = null;
  state.steps = [];
  state.stepIndex = 0;
  state.customProblem = null;
  state.reviewMode = false;
  state.hintLevel = 0;
  state.problemMistakes = 0;
  state.answerShown = false;
  state.streak = 0;
  state.stars = 0;
  state.coins = 0;
  state.solvedToday = 0;
  state.settings = preservedSettings;
  state.history = [];
  state.weak = {};
  state.reviewProblems = {};
  state.rewards = [];
  state.stickers = {};
  state.gachaCollection = { main: 1 };
  state.gachaFragments = 0;
  state.selectedCompanion = "main";
  state.rewardFilter = "all";
  state.treasureProgress = 0;
  state.autoProgress = { stage: 0, clears: 0, noMiss: 0, misses: 0 };
  state.backgroundQuest = normalizeBackgroundQuest(null);
  state.lastGachaPrize = null;
  state.gachaRolling = false;
  state.lastPraise = "";

  els.courseButtons.forEach((item) => item.classList.toggle("active", item.dataset.course === "autoAdventure"));
  const saved = saveProgress({ clearPastDays: true });
  initSettingsUi();
  updateProgress();
  updateCompanion("main");
  renderProblem();
  showParentResetMessage(saved ? "すべての記録をリセットしました。" : "今回の画面だけリセットしました。端末には保存できませんでした。");
}
function registerOffline() {
  if (!("serviceWorker" in navigator)) return;

  const isLocalPreview = ["127.0.0.1", "localhost"].includes(window.location.hostname);
  if (isLocalPreview) {
    navigator.serviceWorker.getRegistrations?.().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
    window.caches?.keys?.().then((keys) => {
      keys.filter((key) => key.startsWith("hissan-puzzle")).forEach((key) => window.caches.delete(key));
    });
    return;
  }

  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

els.modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    els.modeButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.mode = button.dataset.mode;
    renderProblem();
  });
});

function openCourse(key, options = {}) {
  const course = COURSES[key];
  state.trialMode = !!options.trial;
  state.sessionRemaining = options.mission ? 3 : 0;
  state.sessionCoins = 0;
  state.kukuTable = options.table || 0;
  state.kukuDeck = [];
  state.reviewMode = false;
  state.course = key;
  state.mode = course.mode;
  state.level = course.level;
  state.customProblem = options.problem || null;
  els.courseButtons.forEach((item) => item.classList.toggle("active", item.dataset.course === key));
  state.missionStarted = false;
  renderProblem();
  showView("challenge");
}

function startMission() {
  openCourse("autoAdventure", {mission: true});
}

function startTables(table) {
  openCourse("multiplyFill", {mission: true, table});
}

function startCustom(problem) {
  const course = problem.kind === "divide" ? (problem.remainder ? "divideCave" : "divideRiver")
    : problem.bottom >= 100 ? "multiplyCastle" : problem.bottom >= 10 ? "multiplyMountain"
    : problem.top < 10 ? "starter" : "multiplyForest";
  openCourse(course, {problem});
}

function customFromForm() {
  const problem = parseCustomProblem(els.customExpression.value);
  setText("#customNotice", problem ? "問題のリンクには式だけが入ります。"
    : "例：445×45 または 117÷9。かけ算は3けたまで、わり算は6けた÷2けたまでの正の整数で入力してください。");
  if (!problem) els.customExpression.focus();
  return problem;
}

async function copyLesson(path, button, notice) {
  const url = new URL(path, location.href);
  const status = notice || button.parentElement.querySelector("[role=status]") || document.createElement("span");
  if (!status.isConnected) {
    status.setAttribute("role","status");
    button.after(status);
  }
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = "コピーしました";
  } catch {
    status.textContent = "このリンクをコピーしてください。";
    const link = document.createElement("input");
    link.readOnly = true;
    link.setAttribute("aria-label","コピーするリンク");
    link.value = url.href;
    status.append(link);
    link.select();
  }
}

els.courseButtons.forEach((button) => {
  button.addEventListener("click", () => openCourse(button.dataset.course));
});
document.querySelectorAll("[data-home-course]").forEach((button) => {
  button.addEventListener("click", () => openCourse(button.dataset.homeCourse, {mission:true}));
});
document.querySelectorAll("[data-table]").forEach((button) => {
  button.addEventListener("click", () => startTables(Number(button.dataset.table)));
});
document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", () => copyLesson(button.dataset.copy, button));
});

document.querySelector("#courseBack").addEventListener("click", goBackView);
document.querySelector("#copyProblem").addEventListener("click", (event) => {
  const problem = customFromForm();
  if (!problem) return;
  const expression = problem.kind === "divide"
    ? problem.dividend + "d" + problem.divisor : problem.top + "x" + problem.bottom;
  copyLesson("./#problem=" + expression, event.currentTarget, document.querySelector("#customNotice"));
});
els.customForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const problem = customFromForm();
  if (problem) startCustom(problem);
});
document.querySelector('#gachaEarnButton')?.addEventListener('click', () => document.querySelector('#tryOneProblem').click());
document.querySelector('#tryOneProblem')?.addEventListener('click', () => {
  if (state.stars > 0) return startMission();
  openCourse("multiplyForest", {trial:true, problem:buildMultiplyProblem(12,3)});
});


els.toggleCourses?.addEventListener("click", () => {
  showView("courseSelect");
});

els.level?.addEventListener("change", () => {
  state.level = Number(els.level.value);
  renderProblem();
});

els.hintButton.addEventListener("click", showHint);
els.checkButton.addEventListener("click", checkAnswers);
els.showAnswerButton.addEventListener("click", showAnswer);
els.gachaButton?.addEventListener("click", rollGacha);

document.querySelectorAll("[data-nav]").forEach((button) => {
  button.addEventListener("click", () => showView(button.getAttribute("data-nav")));
});

els.reviewButton?.addEventListener("click", startReviewProblem);
els.parentReviewButton?.addEventListener("click", startParentReview);
els.dailyGoal?.addEventListener("change", saveSettingsFromUi);
els.practiceFocus?.addEventListener("change", () => {
  saveSettingsFromUi();
  renderProblem();
});
els.soundToggle?.addEventListener("change", saveSettingsFromUi);
els.resetCoinsButton?.addEventListener("click", () => resetRewardData("coins"));
els.resetGachaButton?.addEventListener("click", () => resetRewardData("gacha"));
els.resetRewardButton?.addEventListener("click", () => resetRewardData("all"));
els.resetAllButton?.addEventListener("click", resetAllProgressData);

els.numpad?.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const current = state.steps[state.stepIndex];
  if (!current) return;
  if (button.dataset.num != null) {
    enterDigit(button.dataset.num);
  } else if (button.dataset.action === "back") {
    current.value = "";
    current.focus();
  } else if (button.dataset.action === "hint") {
    showHint();
  }
});

els.rewardShelf?.addEventListener("click", (event) => {
  const filterButton = event.target.closest("[data-reward-filter]");
  if (filterButton) {
    state.rewardFilter = filterButton.dataset.rewardFilter || "all";
    saveProgress();
    updateCompanion();
    return;
  }
  const companionButton = event.target.closest("[data-companion]");
  if (companionButton) {
    selectCompanion(companionButton.dataset.companion);
    return;
  }
  const backgroundButton = event.target.closest("[data-background-select]");
  if (backgroundButton) {
    selectHomeBackground(backgroundButton.dataset.backgroundSelect);
    return;
  }
  const exchangeButton = event.target.closest("[data-exchange]");
  if (exchangeButton) {
    exchangePrize(exchangeButton.dataset.exchange);
  }
});

applyJapaneseLabels();
initSettingsUi();
setCharacterMood("main");
updateProgress();
registerOffline();

// A guide's practice button opens its matching worked example directly.
const practiceParams = new URLSearchParams(window.location.search);
const practiceLink = practiceParams.get('practice');
const tableKey = practiceParams.get("table");
const shared = /^#problem=(\d{1,6})([xd])(\d{1,3})$/.exec(window.location.hash);
const sharedProblem = shared && parseCustomProblem(shared[1] + (shared[2] === "x" ? "*" : "/") + shared[3]);
const tableRetry = /^#problem=([1-9])k([1-9])$/.exec(window.location.hash);
if (tableRetry) {
  const table = Number(tableRetry[1]);
  openCourse("multiplyFill", { table, problem:buildMultiplyFillProblem(table, Number(tableRetry[2]), "right") });
} else if (sharedProblem) {
  startCustom(sharedProblem);
} else if (practiceLink === 'kuku') {
  startTables(/^[1-9]$/.test(tableKey) ? Number(tableKey) : 0);
} else if (practiceLink === 'multiply' || practiceLink === 'divide') {
  const course = practiceLink === 'multiply' ? 'multiplyForest' : 'divideRiver';
  const guideExamples = practiceLink === 'multiply'
    ? { '19x7': [19, 7], '23x4': [23, 4], '26x3': [26, 3] }
    : { '72d3': [3, 24], '84d3': [3, 28], '306d3': [3, 102] };
  const exampleKey = practiceParams.get('example');
  const example = guideExamples[Object.hasOwn(guideExamples, exampleKey)
    ? exampleKey : practiceLink === 'multiply' ? '23x4' : '84d3'];
  const problem = practiceLink === 'multiply'
    ? buildMultiplyProblem(...example) : buildDivideProblem(...example);
  openCourse(course, {problem, mission:true});
}
