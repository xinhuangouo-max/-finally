// ============================================================================
// 櫻花村學園物語 - 限時魔王試煉 × 八大主題豪華室內 × 滑鼠點擊導航 & 手機觸控版
// ============================================================================

// === 1. 原創多風格晶片 BGM 與音效合成引擎 (零外部音檔依賴) ===
const AudioEngine = {
  ctx: null,
  bgmEnabled: true,
  sfxEnabled: true,
  volume: 0.35,
  currentTrack: "",
  stepIndex: 0,
  timerId: null,

  tracks: {
    lolita: {
      tempo: 260, wave: "sine", bassWave: "triangle",
      notes: [659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33, 659.25, 880, 783.99, 659.25, 523.25],
      bass:  [261.63, 329.63, 392.00, 329.63, 220.00, 261.63, 349.23, 392.00]
    },
    knight: {
      tempo: 280, wave: "square", bassWave: "sawtooth",
      notes: [392.00, 523.25, 523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99, 659.25, 523.25],
      bass:  [130.81, 196.00, 130.81, 196.00, 146.83, 196.00, 130.81, 196.00]
    },
    mage: {
      tempo: 310, wave: "triangle", bassWave: "sine",
      notes: [440.00, 523.25, 659.25, 830.61, 987.77, 830.61, 659.25, 523.25, 493.88, 587.33, 739.99, 880.00],
      bass:  [110.00, 164.81, 130.81, 196.00, 123.47, 185.00, 110.00, 164.81]
    },
    healer: {
      tempo: 380, wave: "sine", bassWave: "sine",
      notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46, 523.25, 587.33, 659.25, 523.25],
      bass:  [130.81, 196.00, 174.61, 220.00, 146.83, 220.00, 130.81, 196.00]
    },
    archer: {
      tempo: 250, wave: "triangle", bassWave: "triangle",
      notes: [587.33, 659.25, 880.00, 987.77, 1174.66, 987.77, 880.00, 659.25, 587.33, 440.00, 587.33, 659.25],
      bass:  [146.83, 220.00, 196.00, 220.00, 146.83, 220.00, 164.81, 220.00]
    },
    thief: {
      tempo: 220, wave: "square", bassWave: "triangle",
      notes: [329.63, 392.00, 493.88, 523.25, 493.88, 392.00, 369.99, 329.63, 493.88, 587.33, 659.25, 493.88],
      bass:  [82.41, 123.47, 98.00, 123.47, 82.41, 123.47, 92.50, 123.47]
    },
    princess: {
      tempo: 300, wave: "sine", bassWave: "triangle",
      notes: [783.99, 659.25, 523.25, 880.00, 783.99, 659.25, 987.77, 880.00, 783.99, 1046.50, 987.77, 783.99],
      bass:  [261.63, 329.63, 392.00, 349.23, 440.00, 523.25, 392.00, 493.88]
    },
    alchemist: {
      tempo: 230, wave: "triangle", bassWave: "square",
      notes: [523.25, 622.25, 783.99, 622.25, 587.33, 739.99, 880.00, 739.99, 523.25, 783.99, 1046.50, 783.99],
      bass:  [130.81, 196.00, 146.83, 220.00, 130.81, 196.00, 155.56, 196.00]
    },
    boss: {
      tempo: 185, wave: "sawtooth", bassWave: "sawtooth",
      notes: [293.66, 311.13, 440.00, 466.16, 440.00, 349.23, 311.13, 293.66, 587.33, 554.37, 466.16, 440.00],
      bass:  [73.42, 73.42, 87.31, 77.78, 73.42, 73.42, 110.00, 77.78]
    }
  },

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    } catch (e) {}
  },

  setTrack(trackName) {
    if (!this.tracks[trackName]) trackName = "lolita";
    if (this.currentTrack === trackName && this.timerId) return;
    this.currentTrack = trackName;
    this.stepIndex = 0;
    if (this.timerId) clearInterval(this.timerId);

    const tr = this.tracks[trackName];
    this.timerId = setInterval(() => {
      if (!this.bgmEnabled || this.volume <= 0.01) return;
      this.init();
      if (!this.ctx) return;
      const note = tr.notes[this.stepIndex % tr.notes.length];
      const bass = tr.bass[this.stepIndex % tr.bass.length];
      this.playNote(note, tr.wave, (tr.tempo / 1000) * 0.85, this.volume * 0.14);
      if (this.stepIndex % 2 === 0) {
        this.playNote(bass, tr.bassWave, (tr.tempo / 1000) * 1.4, this.volume * 0.12);
      }
      this.stepIndex++;
    }, tr.tempo);
  },

  playNote(freq, type, duration, vol) {
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    } catch (e) {}
  },

  sfx(freq, type, duration, delay = 0, volScale = 0.22) {
    if (!this.sfxEnabled || this.volume <= 0.01) return;
    this.init();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(max(0.001, this.volume * volScale), t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    } catch (e) {}
  },

  click() { this.sfx(680, "square", 0.07); },
  step() { this.sfx(155, "triangle", 0.04, 0, 0.1); },
  door() { this.sfx(392, "triangle", 0.08, 0); this.sfx(523.25, "triangle", 0.12, 0.07); },
  jump() { this.sfx(320, "square", 0.08, 0); this.sfx(540, "square", 0.12, 0.06); },
  talk() { this.sfx(440, "square", 0.07, 0); this.sfx(587, "square", 0.09, 0.07); },
  petHappy() { this.sfx(587.3, "sine", 0.09, 0); this.sfx(783.99, "sine", 0.11, 0.08); this.sfx(1046.5, "sine", 0.16, 0.16); },
  collect() { this.sfx(587.3, "square", 0.08, 0); this.sfx(880, "square", 0.08, 0.07); this.sfx(1174.6, "square", 0.22, 0.14); },
  heal() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => this.sfx(n, "sine", 0.18, i * 0.08, 0.25)); },
  laser() { this.sfx(880, "sawtooth", 0.12, 0); this.sfx(220, "sawtooth", 0.25, 0.08); },
  purifyBeam() {
    [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => {
      this.sfx(n, "sine", 0.65, i * 0.08, 0.26);
      this.sfx(n * 1.5, "triangle", 0.55, i * 0.08, 0.14);
    });
  },
  hurt() { this.sfx(196, "sawtooth", 0.14, 0); this.sfx(130.8, "sawtooth", 0.22, 0.12); },
  victory() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((n, i) => this.sfx(n, "square", 0.16, i * 0.13)); },
  gacha() { [392, 440, 494, 523, 587, 659, 784, 1046].forEach((n, idx) => this.sfx(n, "square", 0.07, idx * 0.05)); }
};

// === 2. 鍵盤與手機觸控狀態監聽器 ===
const keysHeld = {};
window.addEventListener("keydown", (e) => {
  const blockKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];
  if (blockKeys.includes(e.code) || blockKeys.includes(e.key)) {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    e.preventDefault();
  }
  keysHeld[e.code] = true;
  if (e.key) keysHeld[e.key.toLowerCase()] = true;
}, { passive: false });

window.addEventListener("keyup", (e) => {
  keysHeld[e.code] = false;
  if (e.key) keysHeld[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  for (let k in keysHeld) keysHeld[k] = false;
});

// 手機虛擬搖桿狀態
const touchJoy = {
  active: false,
  touchId: null,
  baseX: 90,
  baseY: 0,
  dx: 0,
  dy: 0,
  maxR: 46
};

// 滑鼠點擊自動導航目標點
let clickNav = {
  active: false,
  x: 0,
  y: 0,
  space: "WORLD" // "WORLD" | "INDOOR" | "BOSS"
};
let pressStartPos = { x: 0, y: 0, moved: false };

// === 3. 拼豆偶像像素繪圖引擎 ===
const P = 4;

function drawPixelGrid(matrix, palette, centerX, bottomY, scaleUnit = P, flipX = 1) {
  noStroke();
  const rows = matrix.length;
  const cols = matrix[0].length;
  const startX = Math.round(centerX - (cols * scaleUnit) / 2);
  const startY = Math.round(bottomY - rows * scaleUnit);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = matrix[r][c];
      if (key === "." || !palette[key]) continue;
      fill(palette[key]);
      const drawCol = flipX === 1 ? c : (cols - 1 - c);
      rect(
        startX + drawCol * scaleUnit,
        startY + r * scaleUnit,
        scaleUnit,
        scaleUnit
      );
    }
  }
}

const BEAD_LOLITA_IDLE = [
  "....OO....OO....",
  "...ORRO..ORRO...",
  "..OORRRROOOORRO.",
  ".OOHLLLLLLLLHOO.",
  ".OHHHLLLLLLHHHO.",
  "OHHSSSSSSSSSSHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  ".OHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  "OH.OCCCCCCCCO.HO",
  ".OOCCCCCCCCCCOO.",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_LOLITA_WALK = [
  "....OO....OO....",
  "...ORRO..ORRO...",
  "..OORRRROOOORRO.",
  ".OOHLLLLLLLLHOO.",
  ".OHHHLLLLLLHHHO.",
  "OHHSSSSSSSSSSHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  ".OHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  "OH.OCCCCCCCCO.HO",
  ".OOCCCCCCCCCCOO.",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "..OOWW....WWOO..",
  "..OOKK....KKOO..",
  "...OO......OO..."
];

const BEAD_LOLITA_SIT = [
  "....OO....OO....",
  "...ORRO..ORRO...",
  "..OORRRROOOORRO.",
  ".OOHLLLLLLLLHOO.",
  ".OHHHLLLLLLHHHO.",
  "OHHSSSSSSSSSSHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  ".OHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  ".OOCCCCCCCCCCOO.",
  ".OAAWWWWWWWWAAO.",
  ".OCCCCCCCCCCCCO.",
  "..OOWW.OO.WWOO..",
  "..OOKK.OO.KKOO.."
];

const BEAD_RUBY = [
  "....OOOOOOOO....",
  "..OOHLLLLLLHOO..",
  ".ORROHHHHHHHHOO.",
  "ORRRHHHHHHHHHHHO",
  "OHHHSSSSSSSSHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  ".OHHSSSSSSSSHHHO",
  "..OOCCCCCCCCOO..",
  ".OSCCCCCCCCCCSO.",
  ".OAAWWWWWWWWAAO.",
  ".OCCCCCCCCCCCCO.",
  "..OARRAWWWRRAO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_PRINCESS = [
  "..OOO......OOO..",
  ".ORROOOOOOOORRO.",
  "ORRRHLLLLLLHRRRO",
  "OHHHLLLLLLLLHHHO",
  "OHHHSSSSSSSSHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  ".OHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  "..OCCCCCCCCCCO..",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_MAGE = [
  ".....OOOOOO.....",
  "...OOHHYYHHOO...",
  "..OOHLLLLLLHOO..",
  ".OOHHHHHHHHHHOO.",
  ".OHHSSSSSSSSHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSSESSSSESHHHO",
  "OHHSBBSSSSBBSHHO",
  "OHHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  "OH.OCCCCCCCCO.HO",
  ".OOAAWWWWWWAAOO.",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_HEALER = [
  ".OOOO......OOOO.",
  "OHLLHOOOOOOHLLHO",
  "OHHYYHHHHHHYYHHO",
  ".OHHHLLLLLLHHHO.",
  ".OHHSSSSSSSSHHHO",
  ".OHSSESSSSESSSHO",
  ".OHSSESSSSESSSHO",
  ".OHSBBSSSSBBSSHO",
  "..OHSSSSSSSSSHO.",
  "...OOWWRRWWOO...",
  "..OSCCCCCCCCSO..",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_ARCHER = [
  ".....OOOOOO.....",
  "...OOHLLLLHOO...",
  "..OOHHHHHHHHHOO.",
  ".OOHYYHHHHHHHOO.",
  ".OHHSSSSSSSSHHHO",
  ".OHSSESSSSESSSHO",
  ".OHSSESSSSESSSHO",
  ".OHSBBSSSSBBSSHO",
  "..OHSSSSSSSSSHO.",
  "...OOCCCCCCOO...",
  "..OSCCCCCCCCSO..",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_KNIGHT = [
  "....OOOOOO.OOO..",
  "..OOHLLLLHOORRO.",
  ".OOHHHHHHHHOOHO.",
  ".OHHSSSSSSSSHHHO",
  ".OHSSESSSSESSSHO",
  ".OHSSESSSSESSSHO",
  ".OHSBBSSSSBBSSHO",
  "..OHSSSSSSSSSHO.",
  "...OOWWRRWWOO...",
  "..OSCCCCCCCCSO..",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const BEAD_THIEF = [
  "....OOOOOOOO....",
  "..OOHLLLLLLHOO..",
  ".OOHHHHHHHHHHOO.",
  ".OHHSSSSSSSSHHHO",
  ".OHSSESSSSESSSHO",
  ".OHSSESSSSESSSHO",
  "OHHSBBSSSSBBSHHO",
  "OHHHSSSSSSSSHHHO",
  "OHH.OOWRRWOO.HHO",
  "OH.OSCCCCCCSO.HO",
  "..OAAWWWWWWAAO..",
  "..OCCCCCCCCCCO..",
  "...OOWW..WWOO...",
  "...OOKK..KKOO...",
  "....OO....OO...."
];

const SPRITE_ROSALIA = [
  "........PP..RR..PP............",
  "......PPPP.RRRR.PPPP..........",
  ".....PPP..RRRRRR..PPP......YY.",
  "....PP..SSSSSSSSSS..PP....YRRY",
  "...PP..SSSSSSSSSSSS..PP...YYYY",
  "..PP..SSSSHHHHHHSSSS..PP...YY.",
  "..P..SSSSHHHHHHHHSSSS..P...GG.",
  ".PP..SSSHHEESSSSEEHSSS..PP.GG.",
  ".P..SSSSHHESSSSSSEHSSSS..P.GG.",
  ".P..SSSSBBSSSSSSSSBBSSS..P.GG.",
  ".P..SSSSSHHHHHHHHHSSSSS..P.GG.",
  "PP..SSSSSS..KKKK..SSSSSS.PPGG.",
  "P..SSSSSS..KKYYKK..SSSSSS.PGG.",
  "P..SSSSS..SKKRRKKS..SSSSS.PGG.",
  "P..SSSS..KKKKKKKKKK..SSSS.PGG.",
  "P..SSSS.KKKYYYYYYKKK.SSSS.PGG.",
  "P..PPP..RRRRRRRRRRRR..PPP..GG.",
  "P..PPP.KKRRRRRRRRRRKK.PPP..GG.",
  "..PPPP.WWWWWWWWWWWWWW.PPPP.GG.",
  "..PPP.KKKKKKKKKKKKKKKK.PPP.GG.",
  "..PPP.RRRRYYYYYYYYRRRR.PPP.GG.",
  ".PPPP.KKKKRRRRRRRRKKKK.PPPPGG.",
  ".PPP.WWWWWWWWWWWWWWWWWW.PPPGG.",
  ".PPP.KKKKKKKKKKKKKKKKKK.PPPGG.",
  ".PP..RRRRRRRRRRRRRRRRRR..PPGG.",
  ".....YYYY..........YYYY....GG."
];

const SPRITE_HAT_CROWN = ["...O..OO..O...", "..OYYYYYYYYO..", "..OOOOOOOOOO.."];
const SPRITE_HAT_FOX = ["..OO......OO..", ".ORRO....ORRO.", "OWWWWWWWWWWWWO", "OWWRWWRRWWRWWO", ".OOOOOOOOOOOO."];
const SPRITE_HAT_WITCH = ["......OO......", ".....OPPO.....", "....OPPPPO....", "...OPPYYPPO...", "..OOOOOOOOOO.."];

const SPRITE_SHIBA = ["..O......O..", ".OOO....OOO.", ".OOOOOOOOOO.", ".OOEOOOEOOO.", ".OOWOOOOOWO.", ".OOCCCCCCOO.", "..CCCNNCCC..", "...OOOOOO...", "..OOOOOOOO..", "..OOOOOOOO..", "..OO.OO.OO..", "..CC....CC.."];
const SPRITE_CAT = ["..W......W..", ".WPW....WPW.", ".WWWWWWWWWW.", ".WWEWWWWEWW.", ".WWWWYYWWWW.", ".WWBWWWWBWW.", "..WWWWWWWW..", "..RRRRRRRR..", "..WWWYYWWW..", "..WWWWWWWW..", "..WW.WW.WW..", "..WW....WW.."];
const SPRITE_FAIRY = ["..CC....CC..", ".CCCC..CCCC.", ".CC.YYYY.CC.", "...YYYYYY...", "...YEWWEY...", "....YYYY....", ".....YY....."];
const SPRITE_BUNNY = ["..PP....PP..", ".PWPP..PPWP.", ".PWWP..PWWP.", "..WWWWWWWW..", ".WWEWWWWWEWW", ".WWBWWWWWBWW", "..WWWWPWWWW.", "...RRRRRR...", "..WWWWWWWW..", "..WW.WW.WW..", "..PP....PP.."];
const SPRITE_LAMB = ["..CCCCCCCC..", ".CWWWWWWWWC.", "CWWCCCCCCWWC", "CWCEWWWWECWC", "CWWBWWWWBWWC", ".CWWWWWWWWC.", "..CCCCCCCC..", ".CWWWWWWWWC.", "..CCCCCCCC..", "..KK....KK.."];
const SPRITE_UNICORN = [".....YY.....", "....YYYY....", "..PPWWWWPP..", ".PWWEOOEWWP.", ".WWWWWWWWWW.", "..WWBWWBWW..", "...WWWWWW...", "..PPPPPPPP..", "..WWWWWWWW..", "..WW.WW.WW..", "..YY....YY.."];

const SPRITE_CHEST = [
  "..OOOOOOOO..",
  ".OTTTTTTTTO.",
  "OTTTTTTTTTTO",
  "OYYYYYYYYYYO",
  "OTTTTYYTTTTO",
  "OTTTTTTTTTTO",
  ".OOOOOOOOOO."
];

const BUILDING_PAGODA_CASTLE = [
  "...........OO...........",
  "..........OYYO..........",
  "........OORRRROO........",
  "......OORRRRRRRROO......",
  "....OORRRRRRRRRRRROO....",
  "..OOYYYYYYYYYYYYYYYYOO..",
  "....OOWWWWWWWWWWWWOO....",
  "....OOWBBWWYYWWBBWOO....",
  "..OORRRRRRRRRRRRRRRROO..",
  "OOYYYYYYYYYYYYYYYYYYYYOO",
  "..OOWWWWWWWWWWWWWWWWOO..",
  "..OOWBBWWWDDDDWWWBBWOO..",
  "..OOWWWWWWDDDDWWWWWWOO..",
  "..OOOOOOOOOOOOOOOOOOOO.."
];

const BUILDING_TOWN_HOUSE = [
  ".......OOOOOOOOOO.......",
  ".....OORRRRRRRRRROO.....",
  "...OORRRRRRRRRRRRRROO...",
  ".OOYYYYYYYYYYYYYYYYYYOO.",
  "..OOWWWWWWWWWWWWWWWWOO..",
  "..OOWBBWWWWWWWWWWBBWOO..",
  "..OOWWWWWWDDDDWWWWWWOO..",
  "..OOWWWWWWDDDDWWWWWWOO..",
  "..OOOOOOOOOOOOOOOOOOOO.."
];

const BUILDING_MAGIC_TOWER = [
  ".........OO.........",
  "........OYYO........",
  ".......OPPPPO.......",
  "......OPPPPPPO......",
  ".....OPPPPPPPPO.....",
  "....OOYYYYYYYYOO....",
  ".....OOWWWWWWOO.....",
  ".....OOWYYYYWOO.....",
  ".....OOWWWWWWOO.....",
  "....OOWWDDDDWWOO....",
  "....OOWWDDDDWWOO....",
  "....OOOOOOOOOOOO...."
];

const PIXEL_ROUND_TREE = [
  "....OOOOOO....",
  "..OOGGLLGGOO..",
  ".OOGGLLLLGGOO.",
  "OOGGGGGGGGGGOO",
  "OOGGGGGGGGGGOO",
  ".OODDDDDDDDOO.",
  "..OOOOOOOOOO..",
  ".....OTTO.....",
  ".....OTTO.....",
  "....OOOOOO...."
];

// === 4. 互動粒子與浮動跳字特效引擎 ===
let fxParticles = [];
let floatingTexts = [];

function spawnParticles(x, y, count, colors, opts = {}) {
  const speedMin = opts.speedMin ?? 1.2;
  const speedMax = opts.speedMax ?? 4.5;
  const size = opts.size ?? 6;
  const life = opts.life ?? 36;
  const gravity = opts.gravity ?? 0.08;
  const shape = opts.shape ?? "square";
  const space = opts.space ?? "WORLD";

  if (shape === "ring") {
    fxParticles.push({
      x, y, vx: 0, vy: 0,
      size: opts.startR ?? 16,
      maxR: opts.maxR ?? 90,
      color: random(colors),
      life, maxLife: life,
      gravity: 0, shape: "ring", space
    });
    return;
  }

  for (let i = 0; i < count; i++) {
    let ang = random(TWO_PI);
    let spd = random(speedMin, speedMax);
    fxParticles.push({
      x: x + random(-6, 6),
      y: y + random(-6, 6),
      vx: cos(ang) * spd,
      vy: sin(ang) * spd - (opts.upBias ?? 1.2),
      size: random([size, size + 2]),
      color: random(colors),
      life: life + floor(random(-6, 8)),
      maxLife: life,
      gravity,
      shape,
      space
    });
  }
}

function spawnFloatingText(x, y, msg, color = "#ffd166", space = "WORLD") {
  floatingTexts.push({
    x, y, msg, color, space,
    vy: -1.3,
    life: 65,
    maxLife: 65
  });
}

function updateAndDrawFX(targetSpace) {
  noStroke();
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    let p = fxParticles[i];
    if (p.space !== targetSpace) continue;

    p.life--;
    if (p.life <= 0) {
      fxParticles.splice(i, 1);
      continue;
    }

    let alpha = map(p.life, 0, p.maxLife, 0, 255);
    let c = color(p.color);
    c.setAlpha(alpha);

    if (p.shape === "ring") {
      p.size = lerp(p.size, p.maxR, 0.16);
      stroke(c);
      strokeWeight(4);
      noFill();
      rect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      noStroke();
    } else if (p.shape === "heart") {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity * 0.4;
      fill(c);
      textAlign(CENTER, CENTER);
      textSize(p.size + 6);
      text("♥", p.x, p.y);
    } else if (p.shape === "star") {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      fill(c);
      let px = floor(p.x / 4) * 4;
      let py = floor(p.y / 4) * 4;
      rect(px - p.size / 2, py, p.size, 4);
      rect(px, py - p.size / 2, 4, p.size);
    } else {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      fill(c);
      rect(floor(p.x / 4) * 4, floor(p.y / 4) * 4, p.size, p.size);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    let ft = floatingTexts[i];
    if (ft.space !== targetSpace) continue;

    ft.life--;
    if (ft.life <= 0) {
      floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy;
    let alpha = map(ft.life, 0, ft.maxLife, 0, 255);

    textAlign(CENTER, CENTER);
    textSize(14);
    fill(28, 24, 36, alpha * 0.85);
    text(ft.msg, ft.x + 2, ft.y + 2);
    let tc = color(ft.color);
    tc.setAlpha(alpha);
    fill(tc);
    text(ft.msg, ft.x, ft.y);
  }
}

function drawInteractHalo(x, y, col = "#ffd166", w = 72, h = 28) {
  let pulse = sin(frameCount * 0.14) * 6;
  let c = color(col);
  c.setAlpha(95 + sin(frameCount * 0.14) * 45);
  noStroke();
  fill(c);
  rect(x - (w + pulse) / 2, y - (h + pulse * 0.4) / 2, w + pulse, h + pulse * 0.4);
  stroke(col);
  strokeWeight(2);
  noFill();
  rect(x - (w + pulse) / 2, y - (h + pulse * 0.4) / 2, w + pulse, h + pulse * 0.4);
  noStroke();
}

// === 5. 全域遊戲狀態、寵物樂園資料與領地互動設施 ===
const WORLD_W = 3200;
const WORLD_H = 2400;

let gameState = "TITLE";
let playerName = "小櫻";
let nameInput;

let score = 0;
let coins = 150;
let maxHp = 5;
let hp = 5;
let invulnTimer = 0;
let speedBoostTimer = 0;
let stepSoundTimer = 0;
let waterSplashTimer = 0;

let gameMinutes = 8 * 60;
let timePhase = "MORNING";

let player = {
  id: "hero_lolita",
  role: "粉紅雙馬尾蘿莉塔少女",
  x: 1600, y: 1200, z: 0, vz: 0,
  baseSpeed: 5.2,
  facing: 1,
  isMoving: false,
  walkCycle: 0,
  hat: "none",
  outfit: "lolita",
  pet: "shiba",
  sittingSpot: null
};

const petCatalog = [
  { id: "shiba", name: "跟班小柴犬", trait: "忠心護主・散步尋找金幣", skillName: "汪汪尋寶術", desc: "元氣滿滿的赤柴夥伴，最喜歡被摸頭與吃肉乾。" },
  { id: "cat", name: "幸運招財貓", trait: "金運加持・揮手招來財富", skillName: "金鈴招財舞", desc: "繫著金鈴鐺的白貓夥伴，搖鈴時會掉落幸運星光。" },
  { id: "fairy", name: "櫻花光精靈", trait: "花瓣治癒・散發溫暖光暈", skillName: "櫻吹雪治癒", desc: "飛舞在肩頭的迷你精靈，能溫柔回復冒險者體力。" },
  { id: "bunny", name: "垂耳粉紅兔", trait: "甜蜜跳躍・步履輕盈加速", skillName: "草莓跳跳樂", desc: "戴著蝴蝶結的粉白垂耳兔，喜歡草莓大福與跳躍。" },
  { id: "lamb", name: "棉花糖小羊", trait: "軟綿守護・平靜安神光環", skillName: "雲朵軟綿綿", desc: "像雲朵般蓬鬆的小綿羊，靠在身邊就覺得好放鬆。" },
  { id: "unicorn", name: "皇家獨角獸", trait: "星辰奇蹟・釋放彩虹星光", skillName: "彩虹星塵雨", desc: "額頭閃耀金角的夢幻小獨角獸，能召喚夢幻星雨。" }
];
let petStats = {};
let petPos = { x: 1550, y: 1200 };
let petAnim = { jumpTimer: 0, spinTimer: 0, heartTimer: 0, emoteMsg: "" };

let cam = {
  x: 1600, y: 1200,
  targetX: 1600, targetY: 1200,
  zoom: 1.0, targetZoom: 1.0,
  angle: 0, targetAngle: 0,
  isDragging: false,
  dragStartX: 0, dragStartY: 0,
  camStartX: 0, camStartY: 0,
  freePanMode: false,
  viewPreset: "CLOSE"
};

let buildings = [];
let territoryProps = [];
let activeBuilding = null;
let indoorPlayer = { x: 400, y: 460 };
let returnOutdoorPos = { x: 1600, y: 1200 };

let npcs = [];
let relics = [];
let relicUnlockPopup = { active: false, timer: 0, relic: null };
let portalUnlocked = false;
let portalAnimTimer = 0;
let relicAwakenAnimTimer = 0;

let outdoorTrees = [];
let streetLamps = [];
let worldCoins = [];
let sheepList = [];

const gachaPool = [
  { id: "princess", name: "銀白雙馬尾女僕裝", type: "outfit", desc: "銀白雙馬尾搭配藍色雙蝴蝶結禮服" },
  { id: "healer", name: "焦糖團子聖光裝", type: "outfit", desc: "可愛雙團子頭與金絲帶純白洋裝" },
  { id: "mage", name: "紫羅蘭星辰長捲髮", type: "outfit", desc: "夢幻紫大波浪捲髮與星光法袍" },
  { id: "crown", name: "純金小皇冠", type: "hat", desc: "閃耀著童話光芒的迷你皇冠" },
  { id: "foxMask", name: "祭典白狐面具", type: "hat", desc: "和風神社祭典白狐面具" },
  { id: "witchHat", name: "星星魔法帽", type: "hat", desc: "綴有金色星星的紫色尖帽" },
  { id: "cat", name: "幸運招財貓", type: "pet", desc: "繫著金鈴鐺的白貓夥伴" },
  { id: "fairy", name: "櫻花光精靈", type: "pet", desc: "散發溫暖光芒的迷你精靈" },
  { id: "lamb", name: "棉花糖小羊", type: "pet", desc: "像雲朵般蓬鬆的小綿羊夥伴" },
  { id: "unicorn", name: "皇家獨角獸", type: "pet", desc: "閃耀金色獨角的夢幻小獨角獸" },
  { id: "potion", name: "生命回復藥水", type: "item", desc: "飲用後立刻回復 2 顆愛心" },
  { id: "dango", name: "加速三色糰子", type: "item", desc: "食用後移動速度提升 15 秒" }
];
let inventory = [];
let activeNPC = null;
let shopTab = "GACHA";
let systemMsg = "花費 50 金幣抽一次和風轉蛋！";

let healAnimTimer = 0;
let purifyAnimTimer = 0;
let boss = {
  x: 0, y: 0,
  phase: 1,
  phaseTimer: 0,
  vulnerable: false,
  lasers: [],
  vines: [],
  safeZones: [],
  runes: [],
  gemOrder: [],
  gemStep: 0,
  gemTimeLimit: 1500, // 第三關 25 秒限時 (60fps * 25 = 1500 frames)
  gemTimer: 1500,
  pillars: []
};

let endingTimer = 0;
let confetti = [];
let transition = { active: false, alpha: 0, targetState: "PLAYING" };

let worldPetals = [];
let titlePetals = [];
let flowers = [];
let butterflies = [];
let fireflies = [];

// === 6. 初始化八大明快城鎮領地、豐富室內陳設與戶外設施 ===
function initWorldData() {
  buildings = [
    {
      id: "b_lolita", name: "粉紅蘿莉塔領地", buildingName: "粉紅薔薇城堡", track: "lolita",
      gateSide: "NORTH",
      territoryX: 1300, territoryY: 1320, territoryW: 720, territoryH: 500,
      grassA: "#a3d977", grassB: "#92cc66", wallColor: "#f8bbd0", roofColor: "#ff758f",
      signPos: { x: 1660, y: 1320 },
      x: 1660, y: 1620, scale: 8,
      colBox: { x: 1564, y: 1530, w: 192, h: 90 },
      door: { x: 1660, y: 1502 },
      indoorTheme: { wall: "#59384d", floor: "#f7cad0", carpet: "#ff4d6d", accent: "#ffdf6b" },
      chest: { x: 590, y: 235, opened: false, rewardCoins: 80, label: "草莓馬卡龍禮盒" },
      indoorProps: [
        { id: "in_cake", x: 215, y: 315, label: "三層草莓鮮奶油塔", hint: "品嚐一口草莓塔 (+1 HP)", msg: "香甜的草莓鮮奶油在口中化開！回復 1 顆愛心 ♥", effect: "HEAL" },
        { id: "in_sofa", x: 585, y: 385, label: "蕾絲愛心雙人沙發", hint: "坐下享受蕾絲午茶", msg: "軟綿綿的粉紅絲絨沙發，心情變得好愉快 ✨", effect: "HAPPY" }
      ],
      npcId: "npc_lolita_friend"
    },
    {
      id: "b_knight", name: "騎士領地", buildingName: "銀白騎士堡壘", track: "knight",
      gateSide: "NORTH",
      territoryX: 200, territoryY: 1320, territoryW: 680, territoryH: 540,
      grassA: "#8ecae6", grassB: "#7ab8d9", wallColor: "#e5e9f0", roofColor: "#3b6ea5",
      signPos: { x: 540, y: 1320 },
      x: 540, y: 1620, scale: 8,
      colBox: { x: 444, y: 1550, w: 192, h: 70 },
      door: { x: 540, y: 1522 },
      indoorTheme: { wall: "#2e3440", floor: "#81a1c1", carpet: "#3b6ea5", accent: "#e5e9f0" },
      chest: { x: 590, y: 245, opened: false, rewardCoins: 80, label: "騎士團補給箱" },
      indoorProps: [
        { id: "in_rack", x: 210, y: 295, label: "銀白騎士武器架", hint: "擦亮聖劍與盾牌", msg: "劍身閃耀著守護之光！勇氣分數 +25 ⚔️", effect: "SCORE" },
        { id: "in_map", x: 585, y: 385, label: "王國戰術沙盤桌", hint: "研讀防禦陣型圖", msg: "掌握了薔薇女王的攻擊節奏！", effect: "HAPPY" }
      ],
      npcId: "npc_knight"
    },
    {
      id: "b_alchemist", name: "藥劑師領地", buildingName: "大型鍊金工房", track: "alchemist",
      gateSide: "NORTH",
      territoryX: 2410, territoryY: 1320, territoryW: 660, territoryH: 560,
      grassA: "#90e0ef", grassB: "#72d6e8", wallColor: "#f8f9fa", roofColor: "#ff70a6",
      signPos: { x: 2740, y: 1320 },
      x: 2740, y: 1620, scale: 8,
      colBox: { x: 2660, y: 1550, w: 160, h: 70 },
      door: { x: 2740, y: 1522 },
      indoorTheme: { wall: "#2b3a42", floor: "#8d99ae", carpet: "#74c69d", accent: "#ff70a6" },
      chest: { x: 590, y: 245, opened: false, rewardCoins: 90, label: "鍊金術師秘寶箱" },
      indoorProps: [
        { id: "in_pot", x: 210, y: 310, label: "發光彩虹鍊金大釜", hint: "試飲一匙星光藥水", msg: "喝下星光藥水，腳步變得超輕盈！移動速度 UP ⚡", effect: "SPEED" },
        { id: "in_desk", x: 585, y: 390, label: "玻璃蒸餾實驗桌", hint: "觀察七彩試管反應", msg: "試管冒出愛心形狀的粉色泡泡！", effect: "HAPPY" }
      ],
      npcId: "npc_alchemist"
    },
    {
      id: "b_thief", name: "盜賊領地", buildingName: "暗影寶藏神殿", track: "thief",
      gateSide: "NORTH",
      territoryX: 1250, territoryY: 1910, territoryW: 740, territoryH: 450,
      grassA: "#cdb4db", grassB: "#bda0cc", wallColor: "#e5e9f0", roofColor: "#5a3d7a",
      signPos: { x: 1620, y: 1910 },
      x: 1620, y: 2210, scale: 8,
      colBox: { x: 1524, y: 2120, w: 192, h: 90 },
      door: { x: 1620, y: 2092 },
      indoorTheme: { wall: "#16161d", floor: "#333344", carpet: "#5a3d7a", accent: "#ffdf6b" },
      chest: { x: 215, y: 235, opened: false, rewardCoins: 100, label: "暗影公會密庫" },
      indoorProps: [
        { id: "in_gold", x: 585, y: 310, label: "閃亮金幣珠寶堆", hint: "翻找遺落的零錢", msg: "在金幣山角落撿到了 +15 金幣！💰", effect: "COIN" },
        { id: "in_clue", x: 215, y: 385, label: "神秘藏寶圖木桌", hint: "解讀暗影密碼卷軸", msg: "卷軸上寫著：集齊八件聖物即可喚醒中央紫星陣！", effect: "HAPPY" }
      ],
      npcId: "npc_thief"
    },
    {
      id: "b_princess", name: "公主領地", buildingName: "皇家玫瑰宮殿", track: "princess",
      gateSide: "SOUTH",
      territoryX: 200, territoryY: 220, territoryW: 680, territoryH: 580,
      grassA: "#99d98c", grassB: "#84cc78", wallColor: "#fff3b0", roofColor: "#ff8fab",
      signPos: { x: 540, y: 745 },
      x: 540, y: 470, scale: 8,
      colBox: { x: 444, y: 380, w: 192, h: 90 },
      door: { x: 540, y: 485 },
      indoorTheme: { wall: "#4a3b52", floor: "#f4e1d2", carpet: "#ff8fab", accent: "#ffd166" },
      chest: { x: 215, y: 235, opened: false, rewardCoins: 90, label: "王室金幣寶箱" },
      indoorProps: [
        { id: "in_harp", x: 585, y: 305, label: "純金天使豎琴", hint: "輕撥一段皇家旋律", msg: "悠揚的琴聲迴盪在宮殿大廳，心靈完全治癒 ♥", effect: "HEAL" },
        { id: "in_tea", x: 215, y: 385, label: "玫瑰花茶點心車", hint: "享用皇家玫瑰花茶", msg: "芬芳的玫瑰花茶令人神清氣爽 ✨", effect: "HAPPY" }
      ],
      npcId: "npc_princess"
    },
    {
      id: "b_mage", name: "魔法師領地", buildingName: "星辰魔法高塔", track: "mage",
      gateSide: "SOUTH",
      territoryX: 930, territoryY: 180, territoryW: 580, territoryH: 560,
      grassA: "#b8c0ff", grassB: "#a3adfa", wallColor: "#e0aaff", roofColor: "#7b5294",
      signPos: { x: 1220, y: 690 },
      x: 1220, y: 420, scale: 8,
      colBox: { x: 1156, y: 330, w: 128, h: 90 },
      door: { x: 1220, y: 435 },
      indoorTheme: { wall: "#1f1b38", floor: "#3b3355", carpet: "#7b5294", accent: "#ffdf6b" },
      chest: { x: 215, y: 235, opened: false, rewardCoins: 90, label: "星光魔導寶箱" },
      indoorProps: [
        { id: "in_globe", x: 585, y: 310, label: "懸浮星象儀", hint: "轉動星辰軌道", msg: "星盤閃耀出紫金色光芒！魔法分數 +25 ✨", effect: "SCORE" },
        { id: "in_shelf", x: 215, y: 385, label: "古老魔導書櫃", hint: "翻閱星辰咒語書", msg: "書頁自動翻動並飄出金色星塵！", effect: "HAPPY" }
      ],
      npcId: "npc_mage"
    },
    {
      id: "b_healer", name: "治療師領地", buildingName: "聖光白色聖堂", track: "healer",
      gateSide: "SOUTH",
      territoryX: 1730, territoryY: 180, territoryW: 600, territoryH: 560,
      grassA: "#b5e48c", grassB: "#99d98c", wallColor: "#ffffff", roofColor: "#ffd166",
      signPos: { x: 2030, y: 690 },
      x: 2030, y: 420, scale: 8,
      colBox: { x: 1950, y: 335, w: 160, h: 85 },
      door: { x: 2030, y: 435 },
      indoorTheme: { wall: "#5c6b73", floor: "#f8f9fa", carpet: "#f5d77f", accent: "#a3be8c" },
      chest: { x: 590, y: 235, opened: false, rewardCoins: 80, label: "聖堂祝福藥箱" },
      indoorProps: [
        { id: "in_pew", x: 215, y: 320, label: "聖光祈禱長椅", hint: "坐下靜心祈禱回血", msg: "溫暖的聖光籠罩全身！HP 完全恢復 ♥", effect: "FULL_HEAL" },
        { id: "in_herb", x: 585, y: 385, label: "新鮮薄荷藥草籃", hint: "聞一聞清香藥草", msg: "清新的草本香氣讓人充滿活力！", effect: "HAPPY" }
      ],
      npcId: "npc_healer"
    },
    {
      id: "b_archer", name: "弓箭手領地", buildingName: "翡翠精靈木屋", track: "archer",
      gateSide: "SOUTH",
      territoryX: 2410, territoryY: 260, territoryW: 660, territoryH: 670,
      grassA: "#76c893", grassB: "#52b69a", wallColor: "#f4e1d2", roofColor: "#2d6a4f",
      signPos: { x: 2740, y: 880 },
      x: 2740, y: 540, scale: 8,
      colBox: { x: 2660, y: 455, w: 160, h: 85 },
      door: { x: 2740, y: 555 },
      indoorTheme: { wall: "#2d4a36", floor: "#a3b18a", carpet: "#588157", accent: "#ffdf6b" },
      chest: { x: 215, y: 245, opened: false, rewardCoins: 80, label: "精靈樹洞寶箱" },
      indoorProps: [
        { id: "in_bow", x: 585, y: 310, label: "翡翠精靈長弓架", hint: "拉動精靈弓弦", msg: "弓弦發出清脆風鳴，疾風祝福加持！速度 UP ⚡", effect: "SPEED" },
        { id: "in_spring", x: 215, y: 385, label: "林間晨露小花圃", hint: "觸摸發光森林花朵", msg: "花朵綻放出柔和的翠綠星光 ✨", effect: "HAPPY" }
      ],
      npcId: "npc_archer"
    }
  ];

  territoryProps = [
    { id: "prop_swing", type: "SWING", label: "粉紅夢幻鞦韆", hint: "坐上鞦韆搖擺", x: 1410, y: 1530, animTimer: 0 },
    { id: "prop_tea_table", type: "SIT_BENCH", label: "草莓下午茶座", hint: "坐下享用甜點回血", x: 1905, y: 1680, animTimer: 0 },
    { id: "prop_plaza_bench", type: "SIT_BENCH", label: "中央星光長椅", hint: "坐下休息賞櫻", x: 1252, y: 1072, animTimer: 0 },
    { id: "prop_picnic", type: "SIT_PICNIC", label: "野餐格子布墊", hint: "坐下野餐回血", x: 1875, y: 985, animTimer: 0 },
    { id: "prop_fountain", type: "FOUNTAIN", label: "皇家許願噴泉", hint: "投幣許願 (5金幣)", x: 323, y: 624, animTimer: 0 },
    { id: "prop_dummy", type: "DUMMY", label: "騎士練劍木人樁", hint: "揮劍連擊試煉", x: 314, y: 1685, animTimer: 0 },
    { id: "prop_crystal", type: "CRYSTAL", label: "星象占卜水晶球", hint: "占卜今日幸運星象", x: 1117, y: 545, animTimer: 0 },
    { id: "prop_altar", type: "ALTAR", label: "聖光祈禱祭壇", hint: "祈禱並補滿 HP", x: 1836, y: 568, animTimer: 0 },
    { id: "prop_target", type: "TARGET", label: "精靈練習標靶", hint: "拉弓射箭挑戰", x: 2926, y: 656, animTimer: 0 },
    { id: "prop_cauldron", type: "CAULDRON", label: "冒泡彩虹大釜", hint: "攪拌魔藥獲加速祝福", x: 2907, y: 1755, animTimer: 0 },
    { id: "prop_gamble", type: "TREASURE_SPIN", label: "暗影幸運轉盤箱", hint: "轉動機關抽金幣", x: 1435, y: 2285, animTimer: 0 }
  ];

  outdoorTrees = [
    { x: 110, y: 220, pink: true }, { x: 115, y: 420, pink: false }, { x: 110, y: 650, pink: true },
    { x: 120, y: 920, pink: false }, { x: 260, y: 940, pink: true }, { x: 420, y: 910, pink: false },
    { x: 820, y: 920, pink: true }, { x: 960, y: 880, pink: false }, { x: 1120, y: 910, pink: true },
    { x: 1350, y: 890, pink: true }, { x: 1850, y: 890, pink: true }, { x: 2080, y: 910, pink: false },
    { x: 2240, y: 880, pink: true }, { x: 3110, y: 380, pink: true }, { x: 3110, y: 740, pink: false },
    { x: 110, y: 1320, pink: false }, { x: 115, y: 1680, pink: true }, { x: 120, y: 2080, pink: false },
    { x: 340, y: 2120, pink: true }, { x: 640, y: 2140, pink: false }, { x: 860, y: 2100, pink: true },
    { x: 1000, y: 1720, pink: false }, { x: 1000, y: 1940, pink: true },
    { x: 2240, y: 1620, pink: true }, { x: 2240, y: 1820, pink: false }, { x: 2240, y: 2080, pink: true },
    { x: 2480, y: 2140, pink: false }, { x: 2820, y: 2120, pink: true }, { x: 3110, y: 1520, pink: true },
    { x: 3110, y: 1880, pink: false }
  ];

  streetLamps = [
    { x: 660, y: 1110 }, { x: 980, y: 1110 }, { x: 1320, y: 1110 },
    { x: 1880, y: 1110 }, { x: 2220, y: 1110 }, { x: 2560, y: 1110 },
    { x: 1554, y: 820 }, { x: 1554, y: 960 },
    { x: 480, y: 890 }, { x: 480, y: 1250 },
    { x: 2680, y: 1010 }, { x: 2680, y: 1250 }
  ];

  worldCoins = [
    { x: 320, y: 1060, taken: false }, { x: 780, y: 1060, taken: false },
    { x: 1180, y: 980, taken: false }, { x: 1980, y: 980, taken: false },
    { x: 2380, y: 1060, taken: false }, { x: 2920, y: 1140, taken: false },
    { x: 1248, y: 1620, taken: false }, { x: 1248, y: 1865, taken: false },
    { x: 2120, y: 1620, taken: false }, { x: 2120, y: 1940, taken: false },
    { x: 480, y: 2160, taken: false }, { x: 860, y: 2160, taken: false },
    { x: 2420, y: 2160, taken: false }, { x: 2940, y: 2160, taken: false },
    { x: 1600, y: 860, taken: false }
  ];

  sheepList = [
    { baseX: 340, baseY: 1010, phase: 0.4 },
    { baseX: 430, baseY: 1030, phase: 2.1 },
    { baseX: 520, baseY: 995, phase: 4.0 }
  ];

  relics = [
    { id: "r_lolita", owner: "粉紅蘿莉塔少女", name: "永恆薔薇胸針", color: "#ff758f", desc: "由粉色寶石與純白玫瑰交織而成的華麗胸針，散發溫暖花香。", collected: false },
    { id: "r_knight", owner: "銀白盔甲騎士", name: "誓約之盾", color: "#88c0d0", desc: "象徵無畏勇氣與守護信念的神聖銀藍盾牌。", collected: false },
    { id: "r_mage", owner: "紫袍魔法師", name: "星月魔法書", color: "#b48ead", desc: "記載著古老星辰與夜空奧秘的紫色魔導書。", collected: false },
    { id: "r_healer", owner: "聖光治療師", name: "生命之淚", color: "#eceff4", desc: "蘊含純淨治癒力量的透明聖光寶石。", collected: false },
    { id: "r_archer", owner: "森林弓箭手", name: "精靈之弦", color: "#a3be8c", desc: "凝聚翡翠森林風精靈祝福的神秘長弓弦。", collected: false },
    { id: "r_thief", owner: "黑兜帽盜賊", name: "幻影之鑰", color: "#ebcb8b", desc: "能夠開啟世界一切隱藏寶庫與結界的黃金秘鑰。", collected: false },
    { id: "r_princess", owner: "王國童話公主", name: "王冠之心", color: "#ff8fab", desc: "象徵王國榮耀與愛民之心的粉金色鑽石。", collected: false },
    { id: "r_alchemist", owner: "實驗藥劑師", name: "永恆藥劑", color: "#74c69d", desc: "在鍊金爐中歷經千次調配而成的七彩發光魔藥。", collected: false }
  ];

  npcs = [
    {
      id: "npc_lolita_friend", name: "甜點師露比", role: "蘿莉塔甜點師",
      buildingId: "b_lolita", relicId: "r_lolita",
      sprite: BEAD_RUBY,
      palette: { O: "#2c1e26", H: "#ff85a1", L: "#ffc2d1", S: "#ffe8d6", E: "#2c1e26", B: "#ff9ebb", W: "#ffffff", R: "#e04868", C: "#2d6a4f", A: "#ff758f", K: "#4a2c2a" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 1490, y: 1660, chat: "早安！趁著早晨陽光，我正在粉紅花園採集新鮮薔薇花露呢！" },
        NOON:    { x: 1810, y: 1640, chat: "中午茶會時間到了！快進粉紅城堡裡面找我領取聖物吧！" },
        DUSK:    { x: 1510, y: 1700, chat: "黃昏的粉橘色天空跟草莓馬卡龍最配了～" },
        NIGHT:   { x: 1810, y: 1660, chat: "夜晚的城堡點亮了暖暖的燈火，進去室內聊聊吧！" }
      },
      story: "我是守護粉紅薔薇城堡的甜點師露比。這枚「永恆薔薇胸針」見證了櫻花村最甜美的友情約定！",
      question: "【夢幻烘焙・文化】日本傳統點心「三色糰子」不包含哪種顏色？",
      options: ["A. 櫻花粉紅", "B. 艾草綠色", "C. 靛青藍色"],
      answer: 2, reward: 60, solved: false
    },
    {
      id: "npc_knight", name: "亞瑟騎士", role: "銀白盔甲騎士",
      buildingId: "b_knight", relicId: "r_knight",
      sprite: BEAD_KNIGHT,
      palette: { O: "#1d263b", H: "#274c77", L: "#6096ba", S: "#ffe8d6", E: "#1d263b", B: "#ff9ebb", W: "#ffffff", R: "#ffdf6b", C: "#4ea8de", A: "#bde0fe", K: "#2b2d42" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 690, y: 1650, chat: "早晨最適合揮劍鍛鍊！想接受騎士試煉的話請進入堡壘！" },
        NOON:    { x: 400, y: 1690, chat: "正午太陽正烈，我在巡視騎士堡壘的防線。" },
        DUSK:    { x: 690, y: 1710, chat: "夕陽西下，守護村莊的使命一刻也不能鬆懈。" },
        NIGHT:   { x: 690, y: 1680, chat: "深夜由我來守夜，進入堡壘內可以向我挑戰聖物試煉。" }
      },
      story: "身為銀白騎士團長，我立誓守護櫻花村的和平。通過我的勇氣考驗，這面「誓約之盾」就託付給你了！",
      question: "【騎士試煉・日文】「謝謝」的日文平假名寫法是哪一個？",
      options: ["A. ありがとう", "B. さようなら", "C. おはよう"],
      answer: 0, reward: 60, solved: false
    },
    {
      id: "npc_mage", name: "星辰梅林", role: "紫袍魔法師",
      buildingId: "b_mage", relicId: "r_mage",
      sprite: BEAD_MAGE,
      palette: { O: "#241734", H: "#7b2cbf", L: "#c77dff", S: "#ffe8d6", E: "#241734", B: "#ff9ebb", W: "#ffffff", R: "#e04868", Y: "#ffdf6b", C: "#ff4d6d", A: "#ffccd5", K: "#4a1c40" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 1060, y: 480, chat: "早安冒險者，星辰魔法塔內收藏著古老的魔法知識。" },
        NOON:    { x: 1370, y: 480, chat: "白天的星象雖然隱沒，但魔力依然在塔內流動。" },
        DUSK:    { x: 1090, y: 520, chat: "黃昏是晝夜交替的魔力時刻，進去塔裡看看吧！" },
        NIGHT:   { x: 1370, y: 540, chat: "看這片璀璨星空！夜晚正是星月魔法書力量最強的時候！" }
      },
      story: "我世代研讀星象與程式奧秘。「星月魔法書」能指引迷途者找到通往薔薇女王殿堂的道路。",
      question: "【魔法奧秘・程式】p5.js 中每秒重複執行畫面更新的是哪個函式？",
      options: ["A. setup()", "B. draw()", "C. preload()"],
      answer: 1, reward: 70, solved: false
    },
    {
      id: "npc_healer", name: "聖女愛麗絲", role: "聖光治療師",
      buildingId: "b_healer", relicId: "r_healer",
      sprite: BEAD_HEALER,
      palette: { O: "#3d2616", H: "#9c6644", L: "#ddb892", S: "#ffe8d6", E: "#3d2616", B: "#ff9ebb", W: "#ffffff", Y: "#ffd166", R: "#ff9f1c", C: "#fff3b0", A: "#ffd166", K: "#582f0e" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 1870, y: 500, chat: "早晨的露水最適合灌溉藥草田了，願聖光祝福你。" },
        NOON:    { x: 2180, y: 480, chat: "如果旅途疲累了，隨時歡迎進入白色聖堂休息。" },
        DUSK:    { x: 1900, y: 520, chat: "黃昏的微風好溫柔，聖堂內的「生命之淚」正在發光呢。" },
        NIGHT:   { x: 2180, y: 490, chat: "夜晚的螢火蟲與聖堂燭光一樣溫暖人心。" }
      },
      story: "白色聖堂永遠為受傷的旅人敞開大門。「生命之淚」能淨化黑化薔薇的詛咒，請務必帶上它！",
      question: "【治癒祝福・健康】下列哪一項習慣最有助於保護眼睛與專注力？",
      options: ["A. 關燈滑手機", "B. 每用眼 30 分鐘休息 10 分鐘", "C. 熬夜玩遊戲"],
      answer: 1, reward: 60, solved: false
    },
    {
      id: "npc_archer", name: "精靈羅賓", role: "森林弓箭手",
      buildingId: "b_archer", relicId: "r_archer",
      sprite: BEAD_ARCHER,
      palette: { O: "#2b1922", H: "#a4133c", L: "#ff4d6d", S: "#ffe8d6", E: "#2b1922", B: "#ff9ebb", W: "#ffffff", Y: "#ffdf6b", C: "#ff8500", A: "#ffb703", K: "#4a2c2a" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 2580, y: 660, chat: "清晨的森林充滿鳥鳴與花香，精靈的箭矢從不偏離目標！" },
        NOON:    { x: 2890, y: 660, chat: "正午陽光穿過樹葉灑下光斑，進精靈木屋看看我的收藏吧。" },
        DUSK:    { x: 2600, y: 720, chat: "黃昏時林間起霧了，小心別迷路喔。" },
        NIGHT:   { x: 2890, y: 620, chat: "夜晚的翡翠森林有螢火蟲引路，木屋裡也點著溫暖燈火。" }
      },
      story: "我與翡翠森林的精靈一同守護這片淨土。「精靈之弦」蘊含大自然的疾風之力，能助你閃避一切攻擊！",
      question: "【自然守護・環保】下列哪種行為最能減少日常生活碳足跡？",
      options: ["A. 每天獨自開車", "B. 自備環保杯與餐具", "C. 購買過度包裝商品"],
      answer: 1, reward: 60, solved: false
    },
    {
      id: "npc_thief", name: "暗影傑克", role: "黑兜帽盜賊",
      buildingId: "b_thief", relicId: "r_thief",
      sprite: BEAD_THIEF,
      palette: { O: "#241422", H: "#590d22", L: "#a4133c", S: "#ffe8d6", E: "#241422", B: "#ff9ebb", W: "#ffffff", R: "#ff4d6d", C: "#9d4edd", A: "#e0aaff", K: "#241422" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 1450, y: 2210, chat: "呼啊…大白天的陽光太刺眼了，我還是比較喜歡神殿裡。" },
        NOON:    { x: 1780, y: 2210, chat: "噓！我正在檢查寶藏庫的機關，想拿聖物就進神殿找我。" },
        DUSK:    { x: 1470, y: 2240, chat: "黃昏正是暗影行動的好時機…" },
        NIGHT:   { x: 1790, y: 2240, chat: "嘿嘿，夜晚才是我的主場！我發現了開啟最終封印的線索喔！" }
      },
      story: "別看我一身黑兜帽，我只從邪惡勢力手中奪回寶物。「幻影之鑰」就是開啟中央最終傳送門的關鍵！",
      question: "【情報偵查・資安】收到來路不明的中獎簡訊連結時應該怎麼做？",
      options: ["A. 立刻點擊輸入密碼", "B. 轉傳給朋友", "C. 保持警覺不點擊並刪除"],
      answer: 2, reward: 80, solved: false
    },
    {
      id: "npc_princess", name: "芙蘿拉公主", role: "王國童話公主",
      buildingId: "b_princess", relicId: "r_princess",
      sprite: BEAD_PRINCESS,
      palette: { O: "#1d263b", H: "#adb5bd", L: "#f8f9fa", S: "#ffe8d6", E: "#1d263b", B: "#ff9ebb", W: "#ffffff", R: "#3a86ff", C: "#2b2d42", A: "#ffffff", K: "#1d263b" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 680, y: 560, chat: "早安！我最喜歡早晨在玫瑰噴泉庭園散步了。" },
        NOON:    { x: 400, y: 560, chat: "宮殿大廳裡準備了皇家下午茶，進來坐坐吧！" },
        DUSK:    { x: 660, y: 600, chat: "黃昏的晚霞把白牆染成粉金色，真像童話故事呢。" },
        NIGHT:   { x: 680, y: 550, chat: "夜晚的星光好美，希望薔薇女王也能早日恢復往日的溫柔。" }
      },
      story: "薔薇女王曾經是我最敬愛的姊姊，卻被暗影魔力蒙蔽了雙眼。請帶著「王冠之心」喚醒她吧！",
      question: "【王室算術・邏輯】1 個馬卡龍 15 金幣，買 4 個付 100 金幣應找回多少？",
      options: ["A. 40 金幣", "B. 50 金幣", "C. 60 金幣"],
      answer: 0, reward: 70, solved: false
    },
    {
      id: "npc_alchemist", name: "鍊金蘇菲", role: "實驗藥劑師",
      buildingId: "b_alchemist", relicId: "r_alchemist",
      sprite: BEAD_RUBY,
      palette: { O: "#1b3a2b", H: "#52b788", L: "#b7e4c7", S: "#ffe8d6", E: "#1b3a2b", B: "#ff9ebb", W: "#ffffff", R: "#ff70a6", C: "#4ea8de", A: "#ffdf6b", K: "#3d2616" },
      indoorX: 400, indoorY: 220,
      outdoorSchedule: {
        MORNING: { x: 2560, y: 1680, chat: "早安！剛調配好一鍋會發光的彩虹藥水，要進工房看看嗎？" },
        NOON:    { x: 2890, y: 1680, chat: "正午溫度最適合提煉賢者之石了！" },
        DUSK:    { x: 2580, y: 1740, chat: "夕陽照在玻璃燒瓶上折射出好漂亮的顏色！" },
        NIGHT:   { x: 2890, y: 1690, chat: "夜晚的實驗室最安靜，正好進行「永恆藥劑」的最後測試！" }
      },
      story: "經過無數次實驗，我終於煉成了這瓶「永恆藥劑」！它會在你面對最終強敵前賦予滿滿的生命能量！",
      question: "【鍊金科學・自然】水在標準一大氣壓下幾度會沸騰變成水蒸氣？",
      options: ["A. 50 度", "B. 100 度", "C. 150 度"],
      answer: 1, reward: 70, solved: false
    }
  ];
}

// === 7. 初始化與完全重置 ===
function setup() {
  let cnv = createCanvas(windowWidth, windowHeight);
  cnv.style("touch-action", "none");
  noSmooth();
  textFont("monospace");

  nameInput = createInput(playerName);
  nameInput.attribute("maxlength", "10");
  nameInput.style("font-family", "monospace");
  nameInput.style("font-size", "16px");
  nameInput.style("text-align", "center");
  nameInput.style("background-color", "#2e273d");
  nameInput.style("color", "#fae6ec");
  nameInput.style("border", "3px solid #f4b8c8");
  nameInput.style("outline", "none");

  const flowerColors = ["#ff758f", "#ffd166", "#ffffff", "#c77dff", "#ff8fab"];
  for (let i = 0; i < 240; i++) {
    flowers.push({
      x: floor(random(60, WORLD_W - 60) / 4) * 4,
      y: floor(random(60, WORLD_H - 60) / 4) * 4,
      color: random(flowerColors)
    });
  }

  for (let i = 0; i < 42; i++) {
    butterflies.push({
      x: random(200, WORLD_W - 200),
      y: random(200, WORLD_H - 200),
      color: random(["#ffdf6b", "#ff758f", "#a8e6cf", "#ffffff"]),
      phase: random(TWO_PI)
    });
  }

  for (let i = 0; i < 75; i++) {
    fireflies.push({
      x: random(100, WORLD_W - 100),
      y: random(100, WORLD_H - 100),
      phase: random(TWO_PI)
    });
  }

  for (let i = 0; i < 65; i++) {
    titlePetals.push({
      x: random(width), y: random(height),
      size: random([4, 8]), speedY: random(1, 2.2),
      speedX: random(-0.8, 0.8), angle: random(TWO_PI)
    });
  }

  for (let i = 0; i < 120; i++) {
    worldPetals.push({
      x: random(WORLD_W), y: random(WORLD_H),
      size: random([4, 8]), speedY: random(0.8, 1.8),
      speedX: random(-0.6, 0.6), angle: random(TWO_PI)
    });
  }

  resetFullGame();
}

function resetFullGame() {
  score = 0;
  coins = 150;
  hp = maxHp;
  invulnTimer = 0;
  speedBoostTimer = 0;
  waterSplashTimer = 0;
  portalUnlocked = false;
  portalAnimTimer = 0;
  relicAwakenAnimTimer = 0;
  purifyAnimTimer = 0;
  gameMinutes = 8 * 60;
  timePhase = "MORNING";
  fxParticles = [];
  floatingTexts = [];
  clickNav.active = false;

  player.x = 1600;
  player.y = 1200;
  player.z = 0;
  player.vz = 0;
  player.facing = 1;
  player.hat = "none";
  player.outfit = "lolita";
  player.pet = "shiba";
  player.sittingSpot = null;
  petPos = { x: 1550, y: 1200 };
  petAnim = { jumpTimer: 0, spinTimer: 0, heartTimer: 0, emoteMsg: "" };

  petCatalog.forEach(p => {
    petStats[p.id] = { hunger: 80, affection: 1, exp: 0 };
  });

  cam.x = 1600;
  cam.y = 1200;
  cam.targetX = 1600;
  cam.targetY = 1200;
  cam.zoom = 1.0;
  cam.targetZoom = 1.0;
  cam.angle = 0;
  cam.targetAngle = 0;
  cam.freePanMode = false;
  cam.viewPreset = "CLOSE";

  activeBuilding = null;
  activeNPC = null;
  relicUnlockPopup = { active: false, timer: 0, relic: null };

  inventory = [
    { id: "lolita", name: "金粉長捲髮蝴蝶結裝", type: "outfit", desc: "金髮大紅蝴蝶結與粉白蕾絲蓬蓬裙" },
    { id: "shiba", name: "跟班小柴犬", type: "pet", desc: "忠心可愛的赤柴夥伴" },
    { id: "bunny", name: "垂耳粉紅兔", type: "pet", desc: "戴著蝴蝶結的粉白垂耳兔" }
  ];
  systemMsg = "花費 50 金幣抽一次和風轉蛋！";
  initWorldData();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// === 8. 主繪圖迴圈與轉場控制 ===
function draw() {
  if (gameState === "TITLE") {
    nameInput.show();
    nameInput.position(width / 2 - 110, height * 0.64);
    nameInput.size(220, 36);
    drawTitleScreen();
  } else {
    nameInput.hide();
    if (gameState === "PLAYING") {
      updateGameTime();
      updatePlaying();
      drawPlayingScreen();
    } else if (gameState === "INDOOR") {
      updateGameTime();
      updateIndoor();
      drawIndoorScreen();
    } else if (gameState === "QUIZ") {
      if (activeBuilding) drawIndoorScreen();
      else drawPlayingScreen();
      drawQuizModal();
    } else if (gameState === "WARDROBE") {
      if (activeBuilding) drawIndoorScreen();
      else drawPlayingScreen();
      drawWardrobeModal();
    } else if (gameState === "PET_PANEL") {
      if (activeBuilding) drawIndoorScreen();
      else drawPlayingScreen();
      drawPetPanelModal();
    } else if (gameState === "RELIC_AWAKEN") {
      updateRelicAwaken();
      drawRelicAwakenScreen();
    } else if (gameState === "BOSS_HEAL") {
      updateBossHeal();
      drawBossHealScreen();
    } else if (gameState === "BOSS_FIGHT") {
      updateBossFight();
      drawBossFightScreen();
    } else if (gameState === "BOSS_PURIFY") {
      updateBossPurify();
      drawBossPurifyScreen();
    } else if (gameState === "GAMEOVER") {
      drawGameOverScreen();
    } else if (gameState === "ENDING") {
      updateEnding();
      drawEndingScreen();
    }
  }

  if (["PLAYING", "INDOOR", "BOSS_FIGHT"].includes(gameState)) {
    drawMobileTouchControls();
  }

  if (relicUnlockPopup.active) {
    relicUnlockPopup.timer--;
    drawRelicUnlockBanner(relicUnlockPopup.relic);
    if (relicUnlockPopup.timer <= 0) relicUnlockPopup.active = false;
  }

  if (transition.active) {
    transition.alpha += 12;
    fill(255, 224, 236, min(255, transition.alpha));
    noStroke();
    rect(0, 0, width, height);
    for (let i = 0; i < 25; i++) {
      fill(random(["#ff758f", "#ffdf6b", "#a8e6cf", "#b48ead"]));
      rect(random(width), random(height), 8, 8);
    }
    if (transition.alpha >= 255) {
      resetFullGame();
      gameState = transition.targetState;
      AudioEngine.setTrack("lolita");
      transition.active = false;
      transition.alpha = 0;
    }
  }
}

// === 9. 遊戲內時間系統 ===
function updateGameTime() {
  if (frameCount % 6 === 0) {
    gameMinutes = (gameMinutes + 1) % (24 * 60);
  }
  let hour = floor(gameMinutes / 60);
  if (hour >= 5 && hour < 11) timePhase = "MORNING";
  else if (hour >= 11 && hour < 16) timePhase = "NOON";
  else if (hour >= 16 && hour < 19) timePhase = "DUSK";
  else timePhase = "NIGHT";
}

function getFormattedTime() {
  let h = nf(floor(gameMinutes / 60), 2);
  let m = nf(gameMinutes % 60, 2);
  const labels = {
    MORNING: "🌅 早晨",
    NOON:    "☀️ 中午",
    DUSK:    "🌇 黃昏",
    NIGHT:   "🌙 夜晚"
  };
  return `${labels[timePhase]} ${h}:${m}`;
}

// === 10. 復古 16-bit 飄櫻主畫面 ===
function drawTitleScreen() {
  background("#7cc6fe");
  noStroke();

  fill("#ffffff");
  rect(width * 0.15, height * 0.16, 90, 28); rect(width * 0.17, height * 0.14, 50, 14);
  rect(width * 0.72, height * 0.20, 110, 32); rect(width * 0.75, height * 0.18, 60, 14);

  fill("#95d5b2"); rect(0, height * 0.65, width, height * 0.35);
  fill("#74c69d"); rect(0, height * 0.72, width, height * 0.28);

  fill("#e5e9f0"); rect(width * 0.25, height * 0.61, width * 0.5, 24);
  drawPixelGrid(BUILDING_PAGODA_CASTLE, { O: "#2c1e26", Y: "#ffd166", R: "#ff758f", W: "#ffffff", B: "#8ecae6", D: "#5c3a21" }, width * 0.5, height * 0.67, 8);
  drawPixelGrid(PIXEL_ROUND_TREE, { O: "#2c1e26", G: "#52b788", L: "#95d5b2", D: "#2d6a4f", T: "#8c5832" }, width * 0.22, height * 0.67, 7);
  drawPixelGrid(PIXEL_ROUND_TREE, { O: "#2c1e26", G: "#52b788", L: "#95d5b2", D: "#2d6a4f", T: "#8c5832" }, width * 0.78, height * 0.67, 7);

  drawPlayerAvatar(width * 0.5, height * 0.61, 4, 1, false);
  drawPetById("shiba", width * 0.5 - 52, height * 0.61, 4, 1);

  for (let p of titlePetals) {
    p.y += p.speedY;
    p.x += sin(p.angle) * 0.8 + p.speedX;
    p.angle += 0.03;
    if (p.y > height) { p.y = -8; p.x = random(width); }
    if (p.x < 0) p.x = width;
    if (p.x > width) p.x = 0;

    fill("#ffc2d1");
    rect(floor(p.x / 4) * 4, floor(p.y / 4) * 4, p.size, p.size);
  }

  let titleW = min(width * 0.85, 560), titleH = 110;
  let titleX = width / 2 - titleW / 2, titleY = height * 0.08;
  fill("#2c1e26");
  rect(titleX, titleY, titleW, titleH);
  stroke("#ffd166");
  strokeWeight(4);
  noFill();
  rect(titleX + 6, titleY + 6, titleW - 12, titleH - 12);

  noStroke();
  textAlign(CENTER, CENTER);
  fill("#fff5f7");
  textSize(min(width * 0.055, 36));
  text("櫻花村學園物語", width / 2, titleY + 42);
  fill("#ffd166");
  textSize(12);
  text("CHIBI PIXEL DOLLS・MOUSE & TOUCH SUPPORT・8 RELICS", width / 2, titleY + 80);

  fill("#2c1e26");
  textSize(14);
  text("請輸入冒險者暱稱：", width / 2, height * 0.64 - 18);

  let btnW = 240, btnH = 52;
  let btnX = width / 2 - btnW / 2, btnY = height * 0.76;
  let isHover = mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH;

  fill("#2c1e26");
  rect(btnX + 4, btnY + 4, btnW, btnH);
  fill(isHover ? "#ff8fab" : "#ff4d6d");
  rect(btnX, btnY, btnW, btnH);
  stroke("#ffffff");
  strokeWeight(4);
  noFill();
  rect(btnX, btnY, btnW, btnH);

  noStroke();
  fill("#ffffff");
  textSize(19);
  text("▶ PRESS START", width / 2, btnY + btnH / 2);
}

// === 11. 統一輸入向量（支援鍵盤、手機搖桿、滑鼠點擊自動導航） ===
function getMoveInputVector() {
  let moveX = 0, moveY = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || keysHeld["ArrowLeft"] || keysHeld["KeyA"] || keysHeld["a"]) moveX -= 1;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || keysHeld["ArrowRight"] || keysHeld["KeyD"] || keysHeld["d"]) moveX += 1;
  if (keyIsDown(UP_ARROW) || keyIsDown(87) || keysHeld["ArrowUp"] || keysHeld["KeyW"] || keysHeld["w"]) moveY -= 1;
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83) || keysHeld["ArrowDown"] || keysHeld["KeyS"] || keysHeld["s"]) moveY += 1;

  if (moveX !== 0 || moveY !== 0) {
    clickNav.active = false;
    return { x: moveX, y: moveY };
  }

  if (touchJoy.active && (abs(touchJoy.dx) > 6 || abs(touchJoy.dy) > 6)) {
    clickNav.active = false;
    return { x: touchJoy.dx / touchJoy.maxR, y: touchJoy.dy / touchJoy.maxR };
  }

  if (clickNav.active) {
    let curX = (gameState === "INDOOR") ? indoorPlayer.x : player.x;
    let curY = (gameState === "INDOOR") ? indoorPlayer.y : player.y;
    let diffX = clickNav.x - curX;
    let diffY = clickNav.y - curY;
    let d = Math.hypot(diffX, diffY);
    if (d < 10) {
      clickNav.active = false;
      return { x: 0, y: 0 };
    }
    if (gameState === "PLAYING") {
      let cosA = cos(cam.angle);
      let sinA = sin(cam.angle);
      let sx = (diffX * cosA - diffY * sinA) / d;
      let sy = (diffX * sinA + diffY * cosA) / d;
      return { x: sx, y: sy };
    } else {
      return { x: diffX / d, y: diffY / d };
    }
  }

  return { x: 0, y: 0 };
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function isCollidingOutdoor(px, py) {
  const fx = px - 14;
  const fy = py + 12;
  const fw = 28;
  const fh = 18;

  for (let b of buildings) {
    let cb = b.colBox;
    if (rectsOverlap(fx, fy, fw, fh, cb.x, cb.y, cb.w, cb.h)) {
      return true;
    }

    let wx = b.territoryX;
    let wy = b.territoryY;
    let ww = b.territoryW;
    let wh = b.territoryH;
    let gateCenter = b.door.x;
    let gateHalf = 100;
    let wallThick = 14;

    if (rectsOverlap(fx, fy, fw, fh, wx, wy, wallThick, wh)) return true;
    if (rectsOverlap(fx, fy, fw, fh, wx + ww - wallThick, wy, wallThick, wh)) return true;

    let leftWallW = max(0, (gateCenter - gateHalf) - wx);
    let rightWallX = gateCenter + gateHalf;
    let rightWallW = max(0, (wx + ww) - rightWallX);

    if (b.gateSide === "NORTH") {
      if (leftWallW > 0 && rectsOverlap(fx, fy, fw, fh, wx, wy, leftWallW, wallThick)) return true;
      if (rightWallW > 0 && rectsOverlap(fx, fy, fw, fh, rightWallX, wy, rightWallW, wallThick)) return true;
      if (rectsOverlap(fx, fy, fw, fh, wx, wy + wh - wallThick, ww, wallThick)) return true;
    } else {
      if (rectsOverlap(fx, fy, fw, fh, wx, wy, ww, wallThick)) return true;
      if (leftWallW > 0 && rectsOverlap(fx, fy, fw, fh, wx, wy + wh - wallThick, leftWallW, wallThick)) return true;
      if (rightWallW > 0 && rectsOverlap(fx, fy, fw, fh, rightWallX, wy + wh - wallThick, rightWallW, wallThick)) return true;
    }
  }
  return false;
}

function checkOutdoorWaterHazard() {
  let footX = player.x;
  let footY = player.y + 18;

  let onPier = (footX >= 1030 && footX <= 1074 && footY >= 1310 && footY <= 1430);
  if (onPier) return;

  let inWestLake = (footX > 922 && footX < 1192 && footY > 1350 && footY < 1590);
  let inEastPond = (footX > 2052 && footX < 2322 && footY > 1350 && footY < 1546);

  if (inWestLake || inEastPond) {
    clickNav.active = false;
    if (invulnTimer === 0) {
      hp = max(1, hp - 1);
      invulnTimer = 55;
      waterSplashTimer = 70;
      AudioEngine.hurt();
      spawnParticles(player.x, player.y + 20, 14, ["#ffffff", "#90e0ef", "#4ea8de"], { speedMax: 4, life: 32 });
      spawnFloatingText(player.x, player.y - 50, "-1 HP", "#ff4d6d");
    }
    if (inWestLake) {
      let dTop = abs(footY - 1350), dBot = abs(1590 - footY);
      let dLeft = abs(footX - 922), dRight = abs(1192 - footX);
      let m = min(dTop, dBot, dLeft, dRight);
      if (m === dTop) player.y = 1320;
      else if (m === dBot) player.y = 1595;
      else if (m === dLeft) player.x = 895;
      else player.x = 1205;
    } else if (inEastPond) {
      let dTop = abs(footY - 1350), dBot = abs(1546 - footY);
      let dLeft = abs(footX - 2052), dRight = abs(2322 - footX);
      let m = min(dTop, dBot, dLeft, dRight);
      if (m === dTop) player.y = 1320;
      else if (m === dBot) player.y = 1555;
      else if (m === dLeft) player.x = 2025;
      else player.x = 2335;
    }
  }
}

function updateOutdoorBGM() {
  for (let b of buildings) {
    if (
      player.x >= b.territoryX && player.x <= b.territoryX + b.territoryW &&
      player.y >= b.territoryY && player.y <= b.territoryY + b.territoryH
    ) {
      AudioEngine.setTrack(b.track);
      return;
    }
  }
  AudioEngine.setTrack("lolita");
}

function updatePlaying() {
  if (invulnTimer > 0) invulnTimer--;
  if (waterSplashTimer > 0) waterSplashTimer--;
  if (portalAnimTimer > 0) portalAnimTimer--;
  if (petAnim.jumpTimer > 0) petAnim.jumpTimer--;
  if (petAnim.spinTimer > 0) petAnim.spinTimer--;
  if (petAnim.heartTimer > 0) petAnim.heartTimer--;

  for (let pr of territoryProps) {
    if (pr.animTimer > 0) pr.animTimer--;
  }

  updateOutdoorBGM();

  if (frameCount % 5 === 0) {
    let pColors = portalUnlocked
      ? ["#c77dff", "#e0aaff", "#9d4edd", "#ffd166", "#ffffff"]
      : ["#b8c0ff", "#c77dff", "#9d4edd"];
    let rx = 1600 + random(-64, 64);
    let ry = 1120 + random(-64, 64);
    spawnParticles(rx, ry, portalUnlocked ? 2 : 1, pColors, {
      speedMin: 0.2,
      speedMax: portalUnlocked ? 1.2 : 0.6,
      size: 6,
      life: 48,
      gravity: -0.02,
      upBias: 0.9,
      shape: "star"
    });
  }

  let currentSpeed = player.baseSpeed;
  if (speedBoostTimer > 0) {
    currentSpeed *= 1.5;
    speedBoostTimer--;
    if (frameCount % 4 === 0) {
      spawnParticles(player.x, player.y + 10, 1, ["#ffd166", "#ff758f", "#a8e6cf"], { speedMax: 1.5, life: 20, gravity: 0 });
    }
  }

  let inputVec = getMoveInputVector();
  player.isMoving = (inputVec.x !== 0 || inputVec.y !== 0);

  if (player.isMoving) {
    if (player.sittingSpot) {
      player.sittingSpot = null;
    }
    cam.freePanMode = false;
    let cosA = cos(-cam.angle);
    let sinA = sin(-cam.angle);
    let worldDX = inputVec.x * cosA - inputVec.y * sinA;
    let worldDY = inputVec.x * sinA + inputVec.y * cosA;
    let mag = Math.hypot(worldDX, worldDY) || 1;
    let stepX = (worldDX / mag) * currentSpeed;
    let stepY = (worldDY / mag) * currentSpeed;

    let movedX = false, movedY = false;
    let nextX = constrain(player.x + stepX, 70, WORLD_W - 70);
    if (!isCollidingOutdoor(nextX, player.y)) { player.x = nextX; movedX = true; }

    let nextY = constrain(player.y + stepY, 70, WORLD_H - 70);
    if (!isCollidingOutdoor(player.x, nextY)) { player.y = nextY; movedY = true; }

    if (!movedX && !movedY && clickNav.active) {
      clickNav.active = false;
    }

    if (inputVec.x < -0.1) player.facing = -1;
    if (inputVec.x > 0.1) player.facing = 1;

    player.walkCycle += 0.32;
    stepSoundTimer++;
    if (stepSoundTimer % 12 === 0) {
      spawnParticles(player.x, player.y + 32, 2, ["#ffffff", "#ffc2d1"], { speedMin: 0.3, speedMax: 1.2, size: 4, life: 18, gravity: -0.02, upBias: 0.3 });
    }
    if (stepSoundTimer % 16 === 0) AudioEngine.step();
  } else {
    player.walkCycle = 0;
  }

  if (player.sittingSpot) {
    player.x = player.sittingSpot.x;
    player.y = player.sittingSpot.y;
    if (frameCount % 30 === 0) {
      spawnParticles(player.x, player.y - 24, 1, ["#ff758f", "#ffc2d1"], { speedMax: 1.2, life: 36, shape: "heart" });
    }
    if (frameCount % 120 === 0 && hp < maxHp) {
      hp = min(maxHp, hp + 1);
      AudioEngine.heal();
      spawnFloatingText(player.x, player.y - 44, "休憩回復 +1 HP ♥", "#ff8fab");
    }
  }

  checkOutdoorWaterHazard();

  for (let wc of worldCoins) {
    if (!wc.taken && dist(player.x, player.y, wc.x, wc.y) < 38) {
      wc.taken = true;
      coins += 15;
      score += 30;
      AudioEngine.collect();
      spawnParticles(wc.x, wc.y, 14, ["#ffd166", "#ffffff", "#ffdf6b"], { speedMax: 4.5, life: 32, shape: "star" });
      spawnFloatingText(wc.x, wc.y - 16, "+15 金幣 ✨", "#ffd166");
    }
  }

  if (keyIsDown(219) || keysHeld["BracketLeft"]) cam.targetAngle -= 0.025;
  if (keyIsDown(221) || keysHeld["BracketRight"]) cam.targetAngle += 0.025;

  if (!cam.freePanMode) {
    cam.targetX = player.x;
    cam.targetY = player.y;
  }
  cam.x = lerp(cam.x, cam.targetX, 0.14);
  cam.y = lerp(cam.y, cam.targetY, 0.14);
  cam.zoom = lerp(cam.zoom, cam.targetZoom, 0.12);
  cam.angle = lerp(cam.angle, cam.targetAngle, 0.14);

  petPos.x = lerp(petPos.x, player.x - 48 * player.facing, 0.09);
  petPos.y = lerp(petPos.y, player.y + 12, 0.09);

  let collectedCount = relics.filter(r => r.collected).length;
  if (collectedCount === relics.length && !portalUnlocked) {
    portalUnlocked = true;
    clickNav.active = false;
    relicAwakenAnimTimer = 190;
    gameState = "RELIC_AWAKEN";
    AudioEngine.purifyBeam();
    spawnParticles(1600, 1120, 45, ["#c77dff", "#e0aaff", "#ff758f", "#ffd166", "#ffffff"], { speedMax: 7, life: 60, shape: "star" });
  }

  for (let wp of worldPetals) {
    wp.y += wp.speedY;
    wp.x += sin(wp.angle) * 0.7 + wp.speedX;
    wp.angle += 0.025;
    if (wp.y > WORLD_H) { wp.y = 0; wp.x = random(WORLD_W); }
    if (wp.x < 0) wp.x = WORLD_W;
    if (wp.x > WORLD_W) wp.x = 0;
  }
}

function drawNonTerritoryWorldDetails() {
  noStroke();

  const bgTile = 96;
  fill(255, 255, 255, 18);
  for (let gx = 0; gx < WORLD_W; gx += bgTile) {
    for (let gy = 0; gy < WORLD_H; gy += bgTile) {
      if ((floor(gx / bgTile) + floor(gy / bgTile)) % 2 === 0) {
        rect(gx, gy, bgTile, bgTile);
      }
    }
  }

  fill("#f4e1d2"); rect(912, 1340, 290, 260);
  fill("#4ea8de"); rect(920, 1348, 274, 244);
  fill("#90e0ef"); rect(936, 1364, 242, 212);
  fill("#8c5832"); rect(1030, 1318, 44, 110);
  fill("#b07d4f"); rect(1034, 1318, 36, 106);
  let duckX = 1090 + sin(frameCount * 0.03) * 24;
  fill("#ffd166"); rect(duckX, 1460, 16, 12); rect(duckX + 10, 1452, 8, 8);
  fill("#ff8500"); rect(duckX + 18, 1455, 4, 4);

  fill("#f4e1d2"); rect(2042, 1340, 290, 216);
  fill("#4ea8de"); rect(2050, 1348, 274, 200);
  fill("#90e0ef"); rect(2066, 1364, 242, 168);
  fill("#52b788"); rect(2130, 1418, 24, 20); rect(2220, 1458, 24, 20);
  fill("#ff8fab"); rect(2138, 1422, 8, 8);

  const drawRoadH = (x1, x2, cy, w = 68) => {
    let lx = min(x1, x2), rx = max(x1, x2);
    fill("#adb5bd"); rect(lx, cy - w / 2 - 5, rx - lx, w + 10);
    fill("#e9ecef"); rect(lx, cy - w / 2, rx - lx, w);
    fill("#dee2e6");
    for (let sx = lx + 16; sx < rx - 20; sx += 44) rect(sx, cy - 3, 22, 6);
  };
  const drawRoadV = (cx, y1, y2, w = 64) => {
    let ty = min(y1, y2), by = max(y1, y2);
    fill("#adb5bd"); rect(cx - w / 2 - 5, ty, w + 10, by - ty);
    fill("#e9ecef"); rect(cx - w / 2, ty, w, by - ty);
    fill("#dee2e6");
    for (let sy = ty + 16; sy < by - 20; sy += 44) rect(cx - 3, sy, 6, 22);
  };

  drawRoadH(540, 2740, 1150, 72);
  drawRoadH(1220, 2030, 840, 62);
  drawRoadV(1220, 740, 840, 60);
  drawRoadV(2030, 740, 840, 60);
  drawRoadV(1600, 840, 1020, 68);
  drawRoadV(540, 800, 1320, 64);
  drawRoadV(2740, 930, 1320, 64);
  drawRoadV(1600, 1240, 1280, 68);
  drawRoadH(1600, 1660, 1280, 62);
  drawRoadV(1660, 1280, 1320, 62);
  drawRoadV(1248, 1150, 1865, 58);
  drawRoadH(1248, 1620, 1865, 58);
  drawRoadV(1620, 1865, 1910, 62);

  fill("#ff758f"); rect(1820, 950, 110, 84);
  fill("#ffffff");
  for (let px = 1820; px < 1930; px += 22) {
    for (let py = 950; py < 1034; py += 21) {
      if ((floor(px / 22) + floor(py / 21)) % 2 === 0) rect(px, py, 11, 10);
    }
  }
  fill("#8c5832"); rect(1862, 976, 26, 20);
  fill("#ffd166"); rect(1842, 996, 12, 12);
  fill("#ff4d6d"); rect(1896, 984, 12, 12);

  fill("#8c5832"); rect(1450, 1085, 8, 28);
  fill("#f4e1d2"); rect(1434, 1072, 42, 16);
  fill("#2c1e26"); rect(1440, 1078, 30, 4);

  fill("#8c5832"); rect(1220, 1086, 64, 18); rect(1980, 1086, 64, 18);
  fill("#5c3a21"); rect(1220, 1078, 64, 8); rect(1980, 1078, 64, 8);

  fill("#ffffff");
  rect(280, 950, 220, 6); rect(280, 1065, 220, 6);
  for (let fx = 280; fx <= 500; fx += 44) {
    rect(fx, 944, 8, 24);
    rect(fx, 1058, 8, 24);
  }
  for (let sh of sheepList) {
    let sx = sh.baseX + sin(frameCount * 0.02 + sh.phase) * 14;
    let sy = sh.baseY + cos(frameCount * 0.015 + sh.phase) * 6;
    fill("#2c1e26"); rect(sx - 12, sy - 10, 28, 20);
    fill("#ffffff"); rect(sx - 10, sy - 8, 24, 16);
    fill("#2c1e26"); rect(sx + 10, sy - 6, 10, 10);
    rect(sx - 8, sy + 8, 4, 6); rect(sx + 4, sy + 8, 4, 6);
  }

  const greenTreePal = { O: "#2c1e26", G: "#52b788", L: "#95d5b2", D: "#2d6a4f", T: "#8c5832" };
  const sakuraTreePal = { O: "#2c1e26", G: "#ff8fab", L: "#ffc2d1", D: "#e04868", T: "#6f4e37" };
  for (let tr of outdoorTrees) {
    drawPixelGrid(PIXEL_ROUND_TREE, tr.pink ? sakuraTreePal : greenTreePal, tr.x, tr.y, 4.5);
  }

  for (let lp of streetLamps) {
    fill("#2c1e26"); rect(lp.x - 3, lp.y - 36, 6, 36);
    fill("#4a4e69"); rect(lp.x - 8, lp.y - 44, 16, 10);
    if (timePhase === "NIGHT" || timePhase === "DUSK") {
      fill(255, 223, 107, 65);
      ellipse(lp.x, lp.y - 38, 76, 76);
      fill("#ffd166");
    } else {
      fill("#fff3b0");
    }
    rect(lp.x - 5, lp.y - 42, 10, 8);
  }

  let coinBob = sin(frameCount * 0.1) * 4;
  for (let wc of worldCoins) {
    if (wc.taken) continue;
    fill("#2c1e26"); rect(wc.x - 9, wc.y - 11 + coinBob, 18, 22);
    fill("#ffd166"); rect(wc.x - 7, wc.y - 9 + coinBob, 14, 18);
    fill("#ffffff"); rect(wc.x - 3, wc.y - 5 + coinBob, 4, 10);
  }
}

function drawCleanTownTerritories() {
  noStroke();
  const tileSize = 48;

  for (let b of buildings) {
    for (let tx = b.territoryX; tx < b.territoryX + b.territoryW; tx += tileSize) {
      for (let ty = b.territoryY; ty < b.territoryY + b.territoryH; ty += tileSize) {
        let isEven = ((floor(tx / tileSize) + floor(ty / tileSize)) % 2 === 0);
        fill(isEven ? b.grassA : b.grassB);
        rect(tx, ty, min(tileSize, b.territoryX + b.territoryW - tx), min(tileSize, b.territoryY + b.territoryH - ty));
      }
    }

    let wx = b.territoryX, wy = b.territoryY, ww = b.territoryW, wh = b.territoryH;
    let gateCenter = b.door.x;
    let gateHalf = 100;
    let leftWallW = max(0, (gateCenter - gateHalf) - wx);
    let rightWallX = gateCenter + gateHalf;
    let rightWallW = max(0, (wx + ww) - rightWallX);

    fill("#ffffff");
    rect(wx, wy, 14, wh);
    rect(wx + ww - 14, wy, 14, wh);

    if (b.gateSide === "NORTH") {
      fill("#ffffff");
      if (leftWallW > 0) rect(wx, wy, leftWallW, 14);
      if (rightWallW > 0) rect(rightWallX, wy, rightWallW, 14);
      rect(wx, wy + wh - 14, ww, 14);

      fill("#ced4da");
      if (leftWallW > 0) rect(wx, wy + 10, leftWallW, 4);
      if (rightWallW > 0) rect(rightWallX, wy + 10, rightWallW, 4);
      rect(wx, wy + wh - 4, ww, 4);

      fill("#f4e1d2");
      rect(gateCenter - 32, wy - 4, 64, b.door.y - wy + 12);

      fill("#ffffff");
      rect(gateCenter - gateHalf - 16, wy - 14, 24, 34);
      rect(gateCenter + gateHalf - 8, wy - 14, 24, 34);
      fill(b.roofColor);
      rect(gateCenter - gateHalf - 18, wy - 20, 28, 8);
      rect(gateCenter + gateHalf - 10, wy - 20, 28, 8);
    } else {
      fill("#ffffff");
      rect(wx, wy, ww, 14);
      if (leftWallW > 0) rect(wx, wy + wh - 14, leftWallW, 14);
      if (rightWallW > 0) rect(rightWallX, wy + wh - 14, rightWallW, 14);

      fill("#ced4da");
      rect(wx, wy + 10, ww, 4);
      if (leftWallW > 0) rect(wx, wy + wh - 4, leftWallW, 4);
      if (rightWallW > 0) rect(rightWallX, wy + wh - 4, rightWallW, 4);

      fill("#f4e1d2");
      rect(gateCenter - 32, b.door.y + 4, 64, (wy + wh) - b.door.y + 10);

      fill("#ffffff");
      rect(gateCenter - gateHalf - 16, wy + wh - 32, 24, 34);
      rect(gateCenter + gateHalf - 8, wy + wh - 32, 24, 34);
      fill(b.roofColor);
      rect(gateCenter - gateHalf - 18, wy + wh - 38, 28, 8);
      rect(gateCenter + gateHalf - 10, wy + wh - 38, 28, 8);
    }

    const treePal = { O: "#2c1e26", G: "#52b788", L: "#95d5b2", D: "#2d6a4f", T: "#8c5832" };
    drawPixelGrid(PIXEL_ROUND_TREE, treePal, wx + 44, wy + 70, 4);
    drawPixelGrid(PIXEL_ROUND_TREE, treePal, wx + ww - 44, wy + 70, 4);
  }
}

function drawTerritoryEntranceDecor() {
  noStroke();

  fill("#ffffff"); rect(1355, 1660, 110, 66);
  fill("#90e0ef"); rect(1363, 1668, 94, 50);
  fill("#ff8fab"); rect(1390, 1678, 40, 26);
  fill("#ffffff"); rect(1402, 1668, 16, 12);
  fill("#ff4d6d"); rect(1406, 1660, 8, 8);

  let swingOffset = (player.sittingSpot && player.sittingSpot.id === "prop_swing")
    ? sin(frameCount * 0.14) * 14
    : sin(frameCount * 0.04) * 4;
  fill("#8c5832");
  rect(1382, 1480, 6, 56);
  rect(1432, 1480, 6, 56);
  fill("#ff4d6d");
  rect(1376, 1476, 68, 8);
  stroke("#ffd166"); strokeWeight(2);
  line(1396, 1484, 1396 + swingOffset, 1522);
  line(1424, 1484, 1424 + swingOffset, 1522);
  noStroke();
  fill("#ff8fab");
  rect(1390 + swingOffset, 1520, 40, 8);

  let bunnyHop = abs(sin(frameCount * 0.1)) * 6;
  fill("#ffffff"); rect(1485, 1690 - bunnyHop, 14, 12); rect(1487, 1682 - bunnyHop, 4, 8); rect(1493, 1682 - bunnyHop, 4, 8);

  fill("#8c5832"); rect(1850, 1670, 112, 48);
  fill("#ff758f"); rect(1844, 1652, 124, 18);
  fill("#ffffff"); rect(1858, 1652, 16, 18); rect(1890, 1652, 16, 18); rect(1922, 1652, 16, 18);
  fill("#ffd166"); rect(1866, 1682, 14, 10); fill("#a8e6cf"); rect(1892, 1682, 14, 10); fill("#ff8fab"); rect(1918, 1682, 14, 10);

  fill("#ffffff"); rect(275, 595, 96, 58);
  fill("#90e0ef"); rect(283, 603, 80, 42);
  fill("#ffffff"); rect(315, 585, 16, 30);
  fill("#ffd166"); rect(319, 577, 8, 8);

  fill("#e04868"); rect(516, 510, 48, 160);
  fill("#ffd166"); rect(512, 510, 4, 160); rect(564, 510, 4, 160);
  fill("#ffffff"); rect(496, 595, 12, 48); rect(572, 595, 12, 48);
  fill("#ff8fab"); rect(492, 583, 96, 14);
  fill("#ff4d6d"); rect(510, 585, 10, 10); rect(535, 585, 10, 10); rect(560, 585, 10, 10);

  let dummyProp = territoryProps.find(p => p.id === "prop_dummy");
  let dummyShake = (dummyProp && dummyProp.animTimer > 0) ? sin(frameCount * 0.9) * 6 : 0;
  fill("#4ea8de"); rect(250, 1765, 160, 34); rect(670, 1765, 160, 34);
  fill("#8c5832"); rect(305 + dummyShake, 1660, 18, 52); rect(290 + dummyShake, 1676, 48, 12);
  fill("#ffd166"); rect(365, 1670, 34, 38);
  fill("#e04868"); rect(373, 1678, 18, 18);
  fill("#ffffff"); rect(378, 1683, 8, 8);

  fill("#2c1e26"); rect(685, 1615, 6, 65); rect(795, 1615, 6, 65);
  fill("#3b6ea5"); rect(691, 1618, 28, 20); rect(801, 1618, 28, 20);
  fill("#ffd166"); rect(698, 1624, 12, 8); rect(808, 1624, 12, 8);

  stroke("#7b2cbf"); strokeWeight(3); noFill();
  ellipse(1220, 580, 124, 60);
  stroke("#ffd166"); strokeWeight(2);
  ellipse(1220, 580, 76, 36);
  noStroke();

  fill("#7b2cbf"); rect(1000, 550, 18, 42); rect(1022, 564, 14, 28); rect(984, 568, 14, 24);
  fill("#e0aaff"); rect(1004, 554, 6, 18); rect(1025, 568, 4, 12);

  let bookY = sin(frameCount * 0.07) * 6;
  fill("#7b5294"); rect(1105, 535 + bookY, 24, 18); fill("#ffd166"); rect(1109, 539 + bookY, 16, 10);

  fill("#ffffff"); rect(1795, 540, 82, 56);
  fill("#90e0ef"); rect(1803, 548, 66, 40);
  fill("#ffd166"); rect(1832, 554, 8, 28); rect(1822, 564, 28, 8);

  fill("#8c5832"); rect(1790, 615, 96, 54);
  fill("#5c3a21"); rect(1796, 621, 84, 42);
  fill("#52b788"); rect(1804, 627, 14, 12); rect(1828, 627, 14, 12); rect(1852, 627, 14, 12);

  for (let i = 0; i < 3; i++) {
    let tx = 2910 + i * 44;
    let ty = 640 + i * 36;
    fill("#8c5832"); rect(tx + 12, ty + 28, 8, 16);
    fill("#ffffff"); rect(tx, ty, 32, 32);
    fill("#e04868"); rect(tx + 6, ty + 6, 20, 20);
    fill("#ffd166"); rect(tx + 12, ty + 12, 8, 8);
  }

  fill("#8c5832"); rect(2510, 650, 44, 14);
  let fireFlicker = (floor(frameCount / 6) % 2 === 0) ? 16 : 12;
  fill("#ff8500"); rect(2520, 650 - fireFlicker, 24, fireFlicker);
  fill("#ffd166"); rect(2526, 650 - fireFlicker + 4, 12, fireFlicker - 4);

  fill("#5c3a21"); rect(2480, 1710, 110, 64);
  fill("#ff70a6"); rect(2492, 1722, 12, 18);
  fill("#90e0ef"); rect(2514, 1722, 12, 18);
  fill("#a8e6cf"); rect(2536, 1722, 12, 18);
  fill("#ffd166"); rect(2558, 1722, 14, 18);

  fill("#2b2d42"); rect(2870, 1735, 74, 52);
  fill("#8c5832"); rect(2880, 1787, 54, 10);
  fill("#74c69d"); rect(2878, 1727, 58, 12);
  let bubbleY1 = (frameCount * 1.6) % 44;
  let bubbleY2 = ((frameCount + 20) * 1.4) % 44;
  fill("#ff70a6"); rect(2890, 1722 - bubbleY1, 10, 10);
  fill("#ffd166"); rect(2916, 1722 - bubbleY2, 8, 8);

  fill("#2c1e26"); rect(1480, 2240, 16, 20); rect(1744, 2240, 16, 20);
  fill("#9d4edd"); rect(1482, 2228, 12, 12); rect(1746, 2228, 12, 12);

  fill("#ffd166"); rect(1330, 2260, 74, 34); rect(1346, 2244, 42, 16);
  drawPixelGrid(SPRITE_CHEST, { O: "#2c1e26", T: "#8c5832", Y: "#ffd166" }, 1435, 2295, 4);
}

function drawTerritoryPropsPrompts() {
  for (let pr of territoryProps) {
    let isNear = dist(player.x, player.y, pr.x, pr.y) < 68;
    let isSittingHere = (player.sittingSpot && player.sittingSpot.id === pr.id);
    if (isNear && !isSittingHere) {
      drawInteractHalo(pr.x, pr.y, "#a8e6cf", 76, 30);
      fill("#2c1e26");
      rect(pr.x - 86, pr.y - 54, 172, 24);
      stroke("#a8e6cf"); strokeWeight(2); noFill();
      rect(pr.x - 86, pr.y - 54, 172, 24); noStroke();
      fill("#a8e6cf");
      textAlign(CENTER, CENTER);
      textSize(11);
      text(`按 [E] ${pr.hint}`, pr.x, pr.y - 42);
    } else if (isSittingHere) {
      fill("#2c1e26");
      rect(pr.x - 86, pr.y - 78, 172, 22);
      fill("#ff8fab");
      textAlign(CENTER, CENTER);
      textSize(11);
      text("休憩中 (方向鍵起身)", pr.x, pr.y - 67);
    }
  }
}

function interactWithTerritoryProp(pr) {
  pr.animTimer = 60;
  if (pr.type === "SIT_BENCH" || pr.type === "SIT_PICNIC" || pr.type === "SWING") {
    player.sittingSpot = pr;
    player.x = pr.x;
    player.y = pr.y;
    AudioEngine.petHappy();
    spawnParticles(pr.x, pr.y - 20, 14, ["#ff758f", "#ffc2d1", "#ffd166"], { speedMax: 3, life: 40, shape: "heart" });
    spawnFloatingText(pr.x, pr.y - 46, `${pr.label}・悠閒休憩中 ♥`, "#ff8fab");
  } else if (pr.type === "FOUNTAIN") {
    if (coins >= 5) {
      coins -= 5;
      AudioEngine.collect();
      let winBonus = random([0, 15, 30, 50]);
      coins += winBonus;
      spawnParticles(pr.x, pr.y - 16, 26, ["#90e0ef", "#ffd166", "#ffffff", "#ff8fab"], { speedMax: 5.5, life: 50, shape: "star" });
      spawnParticles(pr.x, pr.y, 1, ["#90e0ef"], { shape: "ring", maxR: 120, life: 26 });
      spawnFloatingText(pr.x, pr.y - 48, winBonus > 0 ? `噴泉祝福！獲得 +${winBonus} 金幣 ✨` : "水花閃耀・心靈平靜 ✨", "#ffd166");
    } else {
      AudioEngine.hurt();
      spawnFloatingText(pr.x, pr.y - 40, "金幣不足 5 枚！", "#ff4d6d");
    }
  } else if (pr.type === "DUMMY") {
    score += 20;
    AudioEngine.jump();
    spawnParticles(pr.x, pr.y - 20, 18, ["#ffd166", "#ffffff", "#4ea8de"], { speedMax: 5, life: 32, shape: "star" });
    spawnFloatingText(pr.x, pr.y - 52, "劍術連擊！+20 分 ⚔️", "#bde0fe");
  } else if (pr.type === "CRYSTAL") {
    AudioEngine.heal();
    const fortunes = ["★ 大吉：今日財運與星光同在！", "★ 星輝：聖物共鳴力大幅提升！", "★ 幸運：薔薇花神正微笑看著你！"];
    spawnParticles(pr.x, pr.y - 20, 24, ["#c77dff", "#e0aaff", "#ffd166"], { speedMax: 4.5, life: 48, shape: "star" });
    spawnFloatingText(pr.x, pr.y - 52, random(fortunes), "#e0aaff");
  } else if (pr.type === "ALTAR") {
    hp = maxHp;
    AudioEngine.heal();
    spawnParticles(pr.x, pr.y - 24, 28, ["#ffd166", "#ffffff", "#a8e6cf"], { speedMax: 5, life: 52, shape: "heart" });
    spawnParticles(pr.x, pr.y, 1, ["#ffd166"], { shape: "ring", maxR: 130, life: 28 });
    spawnFloatingText(pr.x, pr.y - 52, "聖光洗禮！HP 完全恢復 ♥", "#ffd166");
  } else if (pr.type === "TARGET") {
    coins += 5;
    score += 25;
    AudioEngine.collect();
    spawnParticles(pr.x, pr.y - 10, 20, ["#ff4d6d", "#ffd166", "#a3be8c"], { speedMax: 5, life: 38, shape: "star" });
    spawnFloatingText(pr.x, pr.y - 48, "正中紅心！+5 金幣 🎯", "#a3be8c");
  } else if (pr.type === "CAULDRON") {
    speedBoostTimer = 600;
    AudioEngine.gacha();
    spawnParticles(pr.x, pr.y - 20, 26, ["#ff70a6", "#74c69d", "#ffd166", "#90e0ef"], { speedMax: 5, life: 48, shape: "heart" });
    spawnFloatingText(pr.x, pr.y - 52, "喝下彩虹魔藥！移動速度 UP ⚡", "#ff70a6");
  } else if (pr.type === "TREASURE_SPIN") {
    let prize = random([10, 20, 35]);
    coins += prize;
    AudioEngine.collect();
    spawnParticles(pr.x, pr.y - 16, 22, ["#ffd166", "#9d4edd", "#ffffff"], { speedMax: 5, life: 42, shape: "star" });
    spawnFloatingText(pr.x, pr.y - 48, `幸運轉盤開出 +${prize} 金幣 🎲`, "#ffd166");
  }
}

function drawFairyTaleTerritorySign(b) {
  let sx = b.signPos.x;
  let sy = b.signPos.y;
  let w = 236;
  let h = 38;

  noStroke();
  fill("#e04868");
  rect(sx - w / 2 - 18, sy - 12, 22, 24);
  rect(sx + w / 2 - 4, sy - 12, 22, 24);
  fill("#ff8fab");
  rect(sx - w / 2 - 14, sy - 8, 14, 16);
  rect(sx + w / 2, sy - 8, 14, 16);

  fill("#2c1e26");
  rect(sx - w / 2, sy - h / 2, w, h);
  stroke("#ffd166");
  strokeWeight(3);
  noFill();
  rect(sx - w / 2, sy - h / 2, w, h);
  stroke("#ff8fab");
  strokeWeight(1);
  rect(sx - w / 2 + 4, sy - h / 2 + 4, w - 8, h - 8);
  noStroke();

  fill("#ffd166");
  rect(sx - 6, sy - h / 2 - 6, 12, 6);
  fill("#ff758f");
  rect(sx - w / 2 + 12, sy - 4, 8, 8);
  rect(sx + w / 2 - 20, sy - 4, 8, 8);

  fill("#fff5f7");
  textAlign(CENTER, CENTER);
  textSize(14);
  text(`✦ ${b.name} ✦`, sx, sy + 1);
}

function drawPlayingScreen() {
  const skyColors = {
    MORNING: "#80ed99",
    NOON:    "#72df8b",
    DUSK:    "#b5838d",
    NIGHT:   "#2b2d42"
  };
  background(portalUnlocked ? "#592e53" : skyColors[timePhase]);

  push();
  translate(width / 2, height / 2);
  scale(cam.zoom);
  rotate(cam.angle);
  translate(-cam.x, -cam.y);

  noStroke();

  drawNonTerritoryWorldDetails();
  drawCleanTownTerritories();
  drawCentralPlaza();

  for (let f of flowers) {
    fill(f.color);
    rect(f.x, f.y, 4, 4);
    rect(f.x + 4, f.y + 4, 4, 4);
  }

  drawTerritoryEntranceDecor();
  drawAllBuildingsComplete();
  drawTerritoryPropsPrompts();

  if (clickNav.active && clickNav.space === "WORLD") {
    let r = 24 + sin(frameCount * 0.2) * 6;
    stroke("#ffd166"); strokeWeight(2.5); noFill();
    ellipse(clickNav.x, clickNav.y + 20, r, r * 0.55);
    stroke("#ff758f"); strokeWeight(1.5);
    ellipse(clickNav.x, clickNav.y + 20, r * 0.5, r * 0.28);
    noStroke();
  }

  for (let npc of npcs) {
    let sched = npc.outdoorSchedule[timePhase];
    let isNear = dist(player.x, player.y, sched.x, sched.y) < 80;
    if (isNear) {
      drawInteractHalo(sched.x, sched.y + 28, "#ff8fab", 68, 26);
    }

    drawPixelGrid(npc.sprite, npc.palette, sched.x, sched.y + 34, P, 1);

    textAlign(CENTER, CENTER);
    textSize(11);
    fill("#2c1e26");
    rect(sched.x - 56, sched.y - 62, 112, 20);
    fill(npc.solved ? "#a3be8c" : "#ffd166");
    text(npc.solved ? "✔ 聖物已託付" : npc.role, sched.x, sched.y - 52);

    fill("#2c1e26");
    rect(sched.x - 42, sched.y + 38, 84, 18);
    fill("#ffffff");
    text(npc.name, sched.x, sched.y + 47);

    if (isNear) {
      fill("#ff4d6d");
      rect(sched.x - 62, sched.y - 88, 124, 22);
      fill("#ffffff");
      text("按 [E] 聊天打聽", sched.x, sched.y - 77);
    }
  }

  if (player.pet !== "none") {
    let petBounce = player.isMoving ? floor(abs(sin(player.walkCycle)) * 2) * P : 0;
    if (petAnim.jumpTimer > 0) petBounce += abs(sin(petAnim.jumpTimer * 0.35)) * 18;
    let petFlip = (petAnim.spinTimer > 0 && floor(petAnim.spinTimer / 4) % 2 === 0) ? -player.facing : player.facing;
    drawPetById(player.pet, petPos.x, petPos.y + 24 - petBounce, P, petFlip);

    let nearPet = dist(player.x, player.y, petPos.x, petPos.y) < 75;
    if (nearPet && !player.isMoving) {
      fill("#2c1e26");
      rect(petPos.x - 54, petPos.y - 42, 108, 20);
      fill("#ffd166");
      textAlign(CENTER, CENTER);
      textSize(10);
      text("按 [F] 摸摸寵物 ♥", petPos.x, petPos.y - 32);
    }
    if (petAnim.heartTimer > 0 && petAnim.emoteMsg) {
      fill("#ff4d6d");
      rect(petPos.x - 58, petPos.y - 66, 116, 20);
      fill("#ffffff");
      textAlign(CENTER, CENTER);
      textSize(10);
      text(petAnim.emoteMsg, petPos.x, petPos.y - 56);
    }
  }

  let swingSway = (player.sittingSpot && player.sittingSpot.id === "prop_swing") ? sin(frameCount * 0.14) * 14 : 0;
  let walkOffset = player.isMoving ? floor(abs(sin(player.walkCycle)) * 2) * P : 0;
  let drawPX = player.x + swingSway;
  let drawPY = player.y + 36 - walkOffset - (player.sittingSpot ? 6 : 0);

  if (invulnTimer === 0 || floor(invulnTimer / 4) % 2 === 0) {
    drawPlayerAvatar(drawPX, drawPY, P, player.facing, player.isMoving, Boolean(player.sittingSpot));
  }

  if (waterSplashTimer > 0) {
    fill("#2c1e26");
    rect(player.x - 84, player.y - 96, 168, 22);
    fill("#ff758f");
    textAlign(CENTER, CENTER);
    textSize(12);
    text("💦 掉進深水區 -1 HP！", player.x, player.y - 85);
  }

  fill("#2c1e26");
  let tagW = max(64, playerName.length * 14 + 16);
  rect(drawPX - tagW / 2, drawPY - 104, tagW, 18);
  fill("#ffc2d1");
  textAlign(CENTER, CENTER);
  textSize(11);
  text(playerName, drawPX, drawPY - 95);

  for (let b of buildings) {
    drawFairyTaleTerritorySign(b);
  }

  updateAndDrawFX("WORLD");

  if (timePhase === "MORNING" || timePhase === "NOON") {
    for (let bf of butterflies) {
      bf.x += cos(frameCount * 0.05 + bf.phase) * 1.2;
      bf.y += sin(frameCount * 0.08 + bf.phase) * 1.0;
      fill(bf.color);
      let wingW = (floor(frameCount / 6) % 2 === 0) ? 8 : 4;
      rect(bf.x - wingW, bf.y, wingW, 6);
      rect(bf.x + 2, bf.y, wingW, 6);
    }
  } else if (timePhase === "NIGHT") {
    for (let ff of fireflies) {
      let glow = sin(frameCount * 0.08 + ff.phase) * 100 + 155;
      fill(255, 240, 120, glow);
      rect(ff.x + sin(frameCount * 0.03 + ff.phase) * 12, ff.y + cos(frameCount * 0.03 + ff.phase) * 12, 6, 6);
    }
  }

  fill(portalUnlocked ? "#ff758f" : "#ffc2d1");
  for (let wp of worldPetals) {
    rect(floor(wp.x / 4) * 4, floor(wp.y / 4) * 4, wp.size, wp.size);
  }

  pop();

  if (timePhase === "DUSK") {
    fill(255, 140, 100, 35);
    rect(0, 0, width, height);
  } else if (timePhase === "NIGHT") {
    fill(18, 22, 48, 75);
    rect(0, 0, width, height);
  }

  drawHUD();
  drawMinimap();
}

function drawAllBuildingsComplete() {
  const winGlow = (timePhase === "NIGHT" || timePhase === "DUSK") ? "#ffd166" : "#8ecae6";

  for (let b of buildings) {
    const palMap = {
      b_lolita:    { O: "#2c1e26", Y: "#ffd166", R: "#ff758f", W: "#ffffff", B: winGlow, D: "#6f4e37" },
      b_princess:  { O: "#2c1e26", Y: "#ffd166", R: "#ff8fab", W: "#fff3b0", B: winGlow, D: "#8c5832" },
      b_knight:    { O: "#2c1e26", Y: "#e5e9f0", R: "#3b6ea5", W: "#f8f9fa", B: winGlow, D: "#2e3440" },
      b_mage:      { O: "#2c1e26", Y: "#ffd166", P: "#7b5294", W: "#e0aaff", D: "#241e30" },
      b_healer:    { O: "#2c1e26", Y: "#ffffff", R: "#ffd166", W: "#ffffff", B: winGlow, D: "#8c5832" },
      b_archer:    { O: "#2c1e26", Y: "#a3be8c", R: "#2d6a4f", W: "#f4e1d2", B: winGlow, D: "#5c3a21" },
      b_alchemist: { O: "#2c1e26", Y: "#90e0ef", R: "#ff70a6", W: "#f8f9fa", B: winGlow, D: "#2b2d42" },
      b_thief:     { O: "#2c1e26", Y: "#ffd166", R: "#5a3d7a", W: "#e5e9f0", B: winGlow, D: "#241734" }
    };
    const spriteMap = {
      b_lolita: BUILDING_PAGODA_CASTLE,
      b_princess: BUILDING_PAGODA_CASTLE,
      b_knight: BUILDING_TOWN_HOUSE,
      b_mage: BUILDING_MAGIC_TOWER,
      b_healer: BUILDING_TOWN_HOUSE,
      b_archer: BUILDING_TOWN_HOUSE,
      b_alchemist: BUILDING_TOWN_HOUSE,
      b_thief: BUILDING_PAGODA_CASTLE
    };
    drawPixelGrid(spriteMap[b.id], palMap[b.id], b.x, b.y, b.scale);
  }

  for (let b of buildings) {
    let isNearDoor = dist(player.x, player.y, b.door.x, b.door.y) < 95;
    if (isNearDoor) {
      drawInteractHalo(b.door.x, b.door.y + 4, "#ffd166", 84, 32);
    }
    fill("#2c1e26");
    rect(b.door.x - 18, b.door.y - 6, 36, 12);
    fill("#ffd166");
    rect(b.door.x - 16, b.door.y - 4, 32, 8);

    if (isNearDoor) {
      let promptY = b.gateSide === "NORTH" ? (b.door.y - 36) : (b.door.y - 44);
      fill("#2c1e26");
      rect(b.door.x - 92, promptY - 13, 184, 26);
      stroke("#ffd166"); strokeWeight(2); noFill();
      rect(b.door.x - 92, promptY - 13, 184, 26); noStroke();
      fill("#ffd166");
      textAlign(CENTER, CENTER);
      textSize(12);
      text(`按下 E 進入${b.buildingName}`, b.door.x, promptY);
    }
  }
}

function drawStarPolygon(cx, cy, rOuter, rInner, rotAngle = -HALF_PI) {
  beginShape();
  for (let i = 0; i < 10; i++) {
    let r = (i % 2 === 0) ? rOuter : rInner;
    let a = rotAngle + (TWO_PI / 10) * i;
    vertex(cx + cos(a) * r, cy + sin(a) * r);
  }
  endShape(CLOSE);
}

function drawCentralPlaza() {
  const cx = 1600;
  const cy = 1130;

  fill("#ffffff");
  rect(1480, 1020, 240, 220);
  stroke("#e9ecef"); strokeWeight(3); noFill();
  rect(1488, 1028, 224, 204); noStroke();

  let pulse = sin(frameCount * 0.08) * 6;
  fill(157, 78, 221, portalUnlocked ? 48 : 24);
  ellipse(cx, cy, 176 + pulse, 176 + pulse);

  noFill();
  stroke(portalUnlocked ? "#9d4edd" : "#b8a1d9");
  strokeWeight(1.6);
  ellipse(cx, cy, 168, 168);

  stroke(portalUnlocked ? "#c77dff" : "#cdb4db");
  strokeWeight(1.2);
  ellipse(cx, cy, 148, 148);

  let rot = frameCount * (portalUnlocked ? 0.018 : 0.006);
  fill(portalUnlocked ? "#9d4edd" : "#b8a1d9");
  noStroke();
  for (let i = 0; i < 8; i++) {
    let a = rot + (TWO_PI / 8) * i;
    ellipse(cx + cos(a) * 79, cy + sin(a) * 79, 5, 5);
  }

  fill(portalUnlocked ? "#9d4edd" : "#b583d6");
  stroke(portalUnlocked ? "#ffd166" : "#7b2cbf");
  strokeWeight(1.5);
  drawStarPolygon(cx, cy, 46 + pulse * 0.4, 20 + pulse * 0.2, -HALF_PI + rot * 0.5);

  noStroke();
  fill(portalUnlocked ? "#e0aaff" : "#d8bbff");
  drawStarPolygon(cx, cy, 24, 10, -HALF_PI + rot * 0.5);

  if (portalUnlocked) {
    if (dist(player.x, player.y, cx, cy) < 110) {
      drawInteractHalo(cx, cy, "#c77dff", 130, 52);
    }
    fill("#2c1e26"); rect(1505, 1018, 190, 24);
    fill("#e0aaff"); textAlign(CENTER, CENTER); textSize(12);
    text("🔥 按 [E] 挑戰薔薇女王！", cx, 1030);
  } else {
    let count = relics.filter(r => r.collected).length;
    fill("#2e273d"); rect(1515, 1212, 170, 24);
    stroke("#9d4edd"); strokeWeight(1.5); noFill();
    rect(1515, 1212, 170, 24); noStroke();
    fill("#e0aaff"); textAlign(CENTER, CENTER); textSize(11);
    text(`封印魔法陣・聖物 ${count}/${relics.length}`, cx, 1224);
  }
}

// === 11.5 集齊八聖物時的「八芒星陣覺醒動畫」 ===
function updateRelicAwaken() {
  relicAwakenAnimTimer--;
  if (relicAwakenAnimTimer % 18 === 0) {
    spawnParticles(width / 2, height / 2, 1, ["#c77dff", "#ffd166"], { shape: "ring", maxR: 480, life: 45, space: "SCREEN" });
  }
  if (relicAwakenAnimTimer <= 0) {
    gameState = "PLAYING";
    portalAnimTimer = 140;
  }
}

function drawRelicAwakenScreen() {
  background("#1e122b");
  noStroke();

  let elapsed = 190 - relicAwakenAnimTimer;
  let cx = width / 2;
  let cy = height / 2;

  for (let i = 0; i < 40; i++) {
    let ang = i * 0.7 + frameCount * 0.02;
    let rad = (i * 14 + frameCount * 2) % (max(width, height) * 0.6);
    fill(i % 2 === 0 ? "#e0aaff" : "#ffd166");
    rect(cx + cos(ang) * rad, cy + sin(ang) * rad, 5, 5);
  }

  let ringScale = min(1, elapsed / 45);
  noFill();
  stroke("#c77dff"); strokeWeight(2);
  ellipse(cx, cy, 320 * ringScale, 320 * ringScale);
  stroke("#ffd166"); strokeWeight(1.5);
  ellipse(cx, cy, 270 * ringScale, 270 * ringScale);
  noStroke();

  let starR = (75 + sin(frameCount * 0.25) * 10) * ringScale;
  fill("#9d4edd");
  stroke("#ffd166"); strokeWeight(2);
  drawStarPolygon(cx, cy, starR, starR * 0.44, -HALF_PI + frameCount * 0.03);
  noStroke();
  fill("#f3d5ff");
  drawStarPolygon(cx, cy, starR * 0.5, starR * 0.22, -HALF_PI - frameCount * 0.03);

  for (let i = 0; i < relics.length; i++) {
    let a = (TWO_PI / 8) * i + frameCount * 0.05;
    let orbitR = 148 * ringScale;
    let rx = cx + cos(a) * orbitR;
    let ry = cy + sin(a) * orbitR;
    fill(relics[i].color);
    rect(rx - 14, ry - 14, 28, 28);
    stroke("#ffffff"); strokeWeight(2); noFill();
    rect(rx - 14, ry - 14, 28, 28); noStroke();
  }

  updateAndDrawFX("SCREEN");

  fill("#1c1824"); rect(cx - 250, height * 0.12, 500, 68);
  stroke("#ffd166"); strokeWeight(3); noFill();
  rect(cx - 250, height * 0.12, 500, 68); noStroke();
  textAlign(CENTER, CENTER);
  fill("#ffd166"); textSize(18);
  text("✨ 八大職業聖物共鳴・星陣覺醒！ ✨", cx, height * 0.12 + 22);
  fill("#e0aaff"); textSize(13);
  text("中央紫色星辰魔法陣的封印已完全解除！", cx, height * 0.12 + 48);
}

// === 12. 建築物獨立豪華室內探索系統 ===
function enterBuilding(b) {
  AudioEngine.door();
  clickNav.active = false;
  spawnParticles(b.door.x, b.door.y, 18, ["#ffd166", "#ffffff", "#ff8fab"], { speedMax: 4, life: 36, shape: "star" });
  activeBuilding = b;
  returnOutdoorPos = { x: player.x, y: player.y };
  indoorPlayer = { x: 400, y: 450 };
  gameState = "INDOOR";
  AudioEngine.setTrack(b.track);
  spawnParticles(400, 450, 18, ["#ffd166", "#ffffff", "#ff8fab"], { speedMax: 4, life: 36, shape: "star", space: "INDOOR" });
}

function exitBuilding() {
  AudioEngine.door();
  clickNav.active = false;
  player.x = returnOutdoorPos.x;
  player.y = returnOutdoorPos.y;
  cam.x = player.x;
  cam.y = player.y;
  spawnParticles(player.x, player.y, 18, ["#ffd166", "#ffffff", "#ff8fab"], { speedMax: 4, life: 36, shape: "star" });
  activeBuilding = null;
  gameState = "PLAYING";
}

function updateIndoor() {
  let spd = 4.6;
  let inputVec = getMoveInputVector();
  player.isMoving = (inputVec.x !== 0 || inputVec.y !== 0);

  if (player.isMoving) {
    let mag = Math.hypot(inputVec.x, inputVec.y) || 1;
    let nx = indoorPlayer.x + (inputVec.x / mag) * spd;
    let ny = indoorPlayer.y + (inputVec.y / mag) * spd;

    nx = constrain(nx, 140, 660);
    ny = constrain(ny, 185, 485);

    if (!(nx > 325 && nx < 475 && ny > 250 && ny < 310)) {
      indoorPlayer.x = nx;
      indoorPlayer.y = ny;
    } else if (clickNav.active) {
      clickNav.active = false;
    }

    if (inputVec.x < -0.1) player.facing = -1;
    if (inputVec.x > 0.1) player.facing = 1;
    player.walkCycle += 0.32;
    stepSoundTimer++;
    if (stepSoundTimer % 12 === 0) {
      spawnParticles(indoorPlayer.x, indoorPlayer.y + 30, 2, ["#ffffff", "#ffd166"], { speedMin: 0.3, speedMax: 1.0, size: 4, life: 16, gravity: -0.02, upBias: 0.3, space: "INDOOR" });
    }
    if (stepSoundTimer % 16 === 0) AudioEngine.step();
  } else {
    player.walkCycle = 0;
  }
}

function drawIndoorThemedFurniture(b) {
  noStroke();
  fill("#5c3a21");
  rect(118, 185, 48, 36);
  rect(634, 185, 48, 36);
  fill("#52b788");
  rect(126, 162, 32, 24);
  rect(642, 162, 32, 24);
  fill("#ff8fab");
  rect(134, 168, 8, 8);
  rect(650, 168, 8, 8);

  if (b.id === "b_lolita") {
    fill("#ffffff"); rect(190, 315, 50, 14);
    fill("#ffc2d1"); rect(196, 301, 38, 14);
    fill("#ffffff"); rect(203, 289, 24, 12);
    fill("#ff4d6d"); rect(211, 281, 8, 8);
    fill("#ff4d6d"); rect(545, 365, 80, 36);
    fill("#ff8fab"); rect(551, 375, 68, 22);
    fill("#ffffff"); rect(555, 367, 16, 10); rect(599, 367, 16, 10);
  } else if (b.id === "b_knight") {
    fill("#5c3a21"); rect(185, 275, 50, 42);
    fill("#e5e9f0"); rect(195, 265, 6, 46); rect(210, 265, 6, 46);
    fill("#3b6ea5"); rect(222, 280, 18, 24);
    fill("#ffd166"); rect(227, 286, 8, 12);
    fill("#6f4e37"); rect(545, 368, 80, 38);
    fill("#80ed99"); rect(553, 374, 64, 24);
    fill("#e04868"); rect(568, 380, 8, 8);
    fill("#3b6ea5"); rect(596, 384, 8, 8);
  } else if (b.id === "b_alchemist") {
    fill("#2b2d42"); rect(186, 294, 48, 34);
    fill("#ff70a6"); rect(192, 288, 36, 8);
    let bub = (frameCount * 1.2) % 24;
    fill("#ffd166"); rect(206, 284 - bub, 8, 8);
    fill("#4a4e69"); rect(545, 375, 80, 34);
    fill("#90e0ef"); rect(558, 355, 12, 20);
    fill("#ff70a6"); rect(580, 358, 12, 17);
    fill("#a8e6cf"); rect(602, 352, 12, 23);
  } else if (b.id === "b_thief") {
    fill("#ffd166"); rect(550, 302, 70, 24); rect(562, 290, 46, 12);
    fill("#ff4d6d"); rect(572, 296, 8, 8);
    fill("#90e0ef"); rect(596, 304, 8, 8);
    fill("#5c3a21"); rect(178, 370, 74, 36);
    fill("#f4e1d2"); rect(188, 376, 54, 22);
    fill("#e04868"); rect(218, 384, 8, 8);
  } else if (b.id === "b_princess") {
    fill("#ffd166"); rect(568, 272, 8, 52); rect(568, 272, 34, 8); rect(594, 278, 8, 46);
    stroke("#ffffff"); strokeWeight(1.5);
    line(578, 280, 578, 320); line(584, 280, 584, 320); line(590, 280, 590, 320);
    noStroke();
    fill("#ffffff"); rect(182, 370, 66, 32);
    fill("#ff8fab"); rect(188, 364, 54, 8);
    fill("#ffd166"); rect(196, 356, 12, 8);
  } else if (b.id === "b_mage") {
    fill("#7b5294"); rect(572, 306, 26, 20);
    let orbY = sin(frameCount * 0.08) * 4;
    fill("#c77dff"); ellipse(585, 290 + orbY, 24, 24);
    stroke("#ffd166"); strokeWeight(2); noFill();
    ellipse(585, 290 + orbY, 36, 12); noStroke();
    fill("#4a3b52"); rect(180, 360, 70, 48);
    fill("#ff758f"); rect(188, 368, 12, 14);
    fill("#ffd166"); rect(206, 368, 12, 14);
    fill("#90e0ef"); rect(224, 368, 12, 14);
  } else if (b.id === "b_healer") {
    fill("#8c5832"); rect(178, 306, 74, 28);
    fill("#ffd166"); rect(182, 302, 66, 6);
    fill("#b07d4f"); rect(556, 376, 58, 26);
    fill("#52b788"); rect(562, 366, 46, 14);
    fill("#ffffff"); rect(574, 362, 8, 8); rect(592, 364, 8, 8);
  } else if (b.id === "b_archer") {
    fill("#5c3a21"); rect(562, 275, 46, 48);
    stroke("#a3be8c"); strokeWeight(3); noFill();
    arc(582, 298, 28, 38, -HALF_PI, HALF_PI);
    stroke("#ffffff"); strokeWeight(1.5);
    line(582, 279, 582, 317); noStroke();
    fill("#52b788"); rect(180, 368, 70, 36);
    fill("#ffd166"); rect(192, 376, 10, 10);
    fill("#ff8fab"); rect(214, 382, 10, 10);
    fill("#90e0ef"); rect(232, 374, 10, 10);
  }
}

function triggerIndoorPropInteract(ip) {
  AudioEngine.petHappy();
  spawnParticles(ip.x, ip.y - 12, 18, ["#ffd166", "#ff8fab", "#a8e6cf", "#ffffff"], { speedMax: 4, life: 42, shape: "star", space: "INDOOR" });
  spawnFloatingText(ip.x, ip.y - 38, ip.msg, "#ffd166", "INDOOR");

  if (ip.effect === "HEAL") {
    hp = min(maxHp, hp + 1);
    AudioEngine.heal();
  } else if (ip.effect === "FULL_HEAL") {
    hp = maxHp;
    AudioEngine.heal();
  } else if (ip.effect === "SPEED") {
    speedBoostTimer = 600;
  } else if (ip.effect === "COIN") {
    coins += 15;
    AudioEngine.collect();
  } else if (ip.effect === "SCORE") {
    score += 25;
  }
}

function drawIndoorScreen() {
  background("#16131c");
  const b = activeBuilding;
  const th = b.indoorTheme;
  const npc = npcs.find(n => n.id === b.npcId);
  const relic = relics.find(r => r.id === npc.relicId);

  push();
  translate(width / 2 - 400, height / 2 - 300);
  noStroke();

  fill(th.wall); rect(100, 80, 600, 100);
  fill(th.floor); rect(100, 180, 600, 340);

  fill(th.carpet); rect(240, 220, 320, 260);
  stroke(th.accent); strokeWeight(4); noFill();
  rect(248, 228, 304, 244); noStroke();

  fill("#5c3a21"); rect(120, 110, 90, 75); rect(590, 110, 90, 75);
  fill(th.accent);
  rect(130, 125, 70, 8); rect(130, 148, 70, 8);
  rect(600, 125, 70, 8); rect(600, 148, 70, 8);

  fill("#ffd166"); rect(270, 105, 56, 56); rect(474, 105, 56, 56);
  let flame = (floor(frameCount / 8) % 2 === 0) ? 8 : 6;
  fill("#e5e9f0"); rect(230, 145, 10, 30); rect(560, 145, 10, 30);
  fill("#ff758f"); rect(231, 145 - flame, 8, flame); rect(561, 145 - flame, 8, flame);

  drawIndoorThemedFurniture(b);

  if (b.indoorProps) {
    for (let ip of b.indoorProps) {
      let nearProp = dist(indoorPlayer.x, indoorPlayer.y, ip.x, ip.y) < 62;
      if (nearProp) {
        drawInteractHalo(ip.x, ip.y, "#a8e6cf", 76, 34);
        fill("#2c1e26"); rect(ip.x - 84, ip.y - 46, 168, 22);
        stroke("#a8e6cf"); strokeWeight(1.5); noFill();
        rect(ip.x - 84, ip.y - 46, 168, 22); noStroke();
        fill("#a8e6cf"); textAlign(CENTER, CENTER); textSize(10);
        text(`按 [E] ${ip.hint}`, ip.x, ip.y - 35);
      }
    }
  }

  fill("#6f4e37"); rect(340, 260, 120, 44);
  fill(th.accent); rect(348, 266, 104, 12);

  if (!b.chest.opened) {
    let nearChest = dist(indoorPlayer.x, indoorPlayer.y, b.chest.x, b.chest.y) < 65;
    if (nearChest) {
      drawInteractHalo(b.chest.x, b.chest.y + 14, "#ffd166", 68, 26);
    }
    drawPixelGrid(SPRITE_CHEST, { O: "#2c1e26", T: "#8c5832", Y: "#ffd166" }, b.chest.x, b.chest.y + 20, 4);
    if (nearChest) {
      fill("#2c1e26"); rect(b.chest.x - 75, b.chest.y - 42, 150, 22);
      fill("#ffd166"); textAlign(CENTER, CENTER); textSize(11);
      text(`按 [E] 開啟${b.chest.label}`, b.chest.x, b.chest.y - 31);
    }
  }

  let nearNPC = dist(indoorPlayer.x, indoorPlayer.y, npc.indoorX, npc.indoorY + 50) < 95;
  if (nearNPC) {
    drawInteractHalo(npc.indoorX, npc.indoorY + 28, "#ff8fab", 72, 26);
  }

  drawPixelGrid(npc.sprite, npc.palette, npc.indoorX, npc.indoorY + 34, P, 1);
  fill("#2c1e26"); rect(npc.indoorX - 58, npc.indoorY - 62, 116, 20);
  fill("#ffd166"); textAlign(CENTER, CENTER); textSize(11);
  text(`${npc.name} (${npc.role})`, npc.indoorX, npc.indoorY - 52);

  if (!relic.collected) {
    let floatY = sin(frameCount * 0.08) * 5;
    fill(relic.color); rect(400 - 10, 250 + floatY, 20, 20);
    fill("#ffffff"); rect(400 - 4, 256 + floatY, 8, 8);
  }

  if (nearNPC) {
    fill("#ff4d6d"); rect(npc.indoorX - 72, npc.indoorY - 88, 144, 22);
    fill("#ffffff"); textAlign(CENTER, CENTER); textSize(11);
    text(npc.solved ? "按 [E] 聆聽角色故事" : "按 [E] 接受聖物委託", npc.indoorX, npc.indoorY - 77);
  }

  if (clickNav.active && clickNav.space === "INDOOR") {
    let r = 22 + sin(frameCount * 0.2) * 5;
    stroke("#ffd166"); strokeWeight(2); noFill();
    ellipse(clickNav.x, clickNav.y + 18, r, r * 0.55);
    noStroke();
  }

  let walkOffset = player.isMoving ? floor(abs(sin(player.walkCycle)) * 2) * P : 0;
  drawPlayerAvatar(indoorPlayer.x, indoorPlayer.y + 34 - walkOffset, P, player.facing, player.isMoving, false);

  let nearExit = (indoorPlayer.y > 435 && abs(indoorPlayer.x - 400) < 85);
  if (nearExit) {
    drawInteractHalo(400, 502, "#ffd166", 110, 34);
  }
  fill("#ffd166"); rect(350, 488, 100, 28);
  fill("#2c1e26"); textAlign(CENTER, CENTER); textSize(11);
  text("EXIT 出口", 400, 502);

  if (nearExit) {
    fill("#2c1e26"); rect(310, 430, 180, 26);
    stroke("#ffd166"); strokeWeight(2); noFill();
    rect(310, 430, 180, 26); noStroke();
    fill("#ffd166"); textAlign(CENTER, CENTER); textSize(12);
    text("按下 E 離開建築", 400, 443);
  }

  updateAndDrawFX("INDOOR");

  fill("#2c1e26"); rect(240, 44, 320, 32);
  stroke(th.accent); strokeWeight(3); noFill();
  rect(240, 44, 320, 32); noStroke();
  fill("#ffffff"); textAlign(CENTER, CENTER); textSize(15);
  text(`🏠 ${b.buildingName} — 室內場景`, 400, 60);

  pop();
  drawHUD();
}

function drawRelicUnlockBanner(relic) {
  if (!relic) return;
  let boxW = 460, boxH = 120;
  let bx = width / 2 - boxW / 2, by = height * 0.18;
  fill(28, 24, 36, 240);
  rect(bx, by, boxW, boxH);
  stroke("#ffd166"); strokeWeight(4); noFill();
  rect(bx, by, boxW, boxH); noStroke();

  fill(relic.color);
  rect(bx + 36, by + 36, 48, 48);
  fill("#ffffff");
  rect(bx + 48, by + 48, 24, 24);

  textAlign(LEFT, TOP);
  fill("#ffd166"); textSize(16);
  text(`✨ 獲得專屬聖物：【${relic.name}】！`, bx + 104, by + 20);
  fill("#fae6ec"); textSize(12);
  text(relic.desc, bx + 104, by + 48, boxW - 120);
  fill("#a3be8c"); textSize(11);
  text("※ 已永久登錄至 [B] 聖物收藏圖鑑！", bx + 104, by + 88);
}

// === 13. 統一主角與 6 種寵物繪製 ===
function drawPlayerAvatar(centerX, bottomY, scaleUnit, facing, isWalking = false, isSitting = false) {
  const walkFrame = isWalking && floor(frameCount / 7) % 2 === 1;
  if (player.outfit === "lolita") {
    const sprite = isSitting ? BEAD_LOLITA_SIT : (walkFrame ? BEAD_LOLITA_WALK : BEAD_LOLITA_IDLE);
    const pal = {
      O: "#3d2616", H: "#ffca3a", L: "#fff3b0", S: "#ffe8d6",
      E: "#3d2616", B: "#ff9ebb", W: "#ffffff", R: "#ff4d6d",
      C: "#ff758f", A: "#ffc2d1", K: "#582f0e"
    };
    drawPixelGrid(sprite, pal, centerX, bottomY, scaleUnit, facing);
  } else if (player.outfit === "princess") {
    const pal = {
      O: "#1d263b", H: "#adb5bd", L: "#f8f9fa", S: "#ffe8d6",
      E: "#1d263b", B: "#ff9ebb", W: "#ffffff", R: "#3a86ff",
      C: "#2b2d42", A: "#ffffff", K: "#1d263b"
    };
    drawPixelGrid(BEAD_PRINCESS, pal, centerX, bottomY, scaleUnit, facing);
  } else if (player.outfit === "healer") {
    const pal = {
      O: "#3d2616", H: "#9c6644", L: "#ddb892", S: "#ffe8d6",
      E: "#3d2616", B: "#ff9ebb", W: "#ffffff", Y: "#ffd166",
      R: "#ff9f1c", C: "#fff3b0", A: "#ffd166", K: "#582f0e"
    };
    drawPixelGrid(BEAD_HEALER, pal, centerX, bottomY, scaleUnit, facing);
  } else if (player.outfit === "mage") {
    const pal = {
      O: "#241734", H: "#7b2cbf", L: "#c77dff", S: "#ffe8d6",
      E: "#241734", B: "#ff9ebb", W: "#ffffff", R: "#e04868",
      Y: "#ffd166", C: "#ff4d6d", A: "#ffccd5", K: "#4a1c40"
    };
    drawPixelGrid(BEAD_MAGE, pal, centerX, bottomY, scaleUnit, facing);
  }

  const headTopY = bottomY - (isSitting ? 17 : 19) * scaleUnit;
  if (player.hat === "crown") drawPixelGrid(SPRITE_HAT_CROWN, { O: "#2c1e26", Y: "#ffd166" }, centerX, headTopY, scaleUnit, facing);
  else if (player.hat === "foxMask") drawPixelGrid(SPRITE_HAT_FOX, { O: "#2c1e26", W: "#ffffff", R: "#d94141" }, centerX, headTopY + 5 * scaleUnit, scaleUnit, facing);
  else if (player.hat === "witchHat") drawPixelGrid(SPRITE_HAT_WITCH, { O: "#2c1e26", P: "#7b5294", Y: "#ffd166" }, centerX, headTopY + 3 * scaleUnit, scaleUnit, facing);
}

function drawPetById(petId, centerX, bottomY, scaleUnit, facing) {
  if (petId === "shiba") {
    drawPixelGrid(SPRITE_SHIBA, { O: "#d98a3c", E: "#1c1824", W: "#ffffff", C: "#fff5e4", N: "#1c1824" }, centerX, bottomY, scaleUnit, facing);
  } else if (petId === "cat") {
    drawPixelGrid(SPRITE_CAT, { W: "#f8f9fa", P: "#f4b8c8", E: "#1c1824", Y: "#ffdf6b", B: "#f28b9c", R: "#d94141" }, centerX, bottomY, scaleUnit, facing);
  } else if (petId === "fairy") {
    drawPixelGrid(SPRITE_FAIRY, { C: "#a8e6cf", Y: "#ffdf6b", E: "#1c1824", W: "#ffffff" }, centerX, bottomY - 12, scaleUnit, facing);
  } else if (petId === "bunny") {
    drawPixelGrid(SPRITE_BUNNY, { P: "#ff8fab", W: "#ffffff", E: "#2c1e26", B: "#ffc2d1", R: "#ff4d6d" }, centerX, bottomY, scaleUnit, facing);
  } else if (petId === "lamb") {
    drawPixelGrid(SPRITE_LAMB, { C: "#e9ecef", W: "#ffffff", E: "#2c1e26", B: "#ff9ebb", K: "#5c3a21" }, centerX, bottomY, scaleUnit, facing);
  } else if (petId === "unicorn") {
    drawPixelGrid(SPRITE_UNICORN, { Y: "#ffd166", P: "#c77dff", W: "#ffffff", E: "#2c1e26", B: "#ff8fab" }, centerX, bottomY, scaleUnit, facing);
  }
}

// === 14. 頂部狀態列 (HUD) 與手機觸控介面 ===
function drawHUD() {
  fill("#1c1824");
  noStroke();
  rect(0, 0, width, 58);
  fill("#f4b8c8");
  rect(0, 54, width, 4);

  textAlign(LEFT, CENTER);
  textSize(14);
  fill("#ff758f");
  let hearts = "";
  for (let i = 0; i < maxHp; i++) hearts += i < hp ? "♥" : "♡";
  text(`HP:${hearts}`, 14, 18);

  let relicCount = relics.filter(r => r.collected).length;
  fill("#fae6ec");
  textSize(13);
  text(`●金幣:${coins}  ✨聖物:${relicCount}/${relics.length}  ${getFormattedTime()}`, 135, 18);

  fill("#d8b4c0");
  textSize(11);
  text("滑鼠點擊地面自動移動 | 進出室內/互動:[E] | 摸寵物:[F] | 寵物樂園:[P] | 圖鑑:[B]", 14, 40);

  let volPct = Math.round(AudioEngine.volume * 100);
  fill("#3b334d"); rect(width - 555, 10, 26, 32);
  fill("#ffffff"); textAlign(CENTER, CENTER); textSize(13); text("-", width - 542, 26);

  fill("#2e273d"); rect(width - 527, 10, 46, 32);
  fill("#a8e6cf"); textSize(11); text(`${volPct}%`, width - 504, 26);

  fill("#3b334d"); rect(width - 479, 10, 26, 32);
  fill("#ffffff"); textSize(13); text("+", width - 466, 26);

  fill("#3b334d"); rect(width - 446, 10, 72, 32);
  fill("#ffd166"); textSize(11);
  text(AudioEngine.bgmEnabled ? "🎵音樂開" : "🔇音樂關", width - 410, 26);

  fill("#3b334d"); rect(width - 368, 10, 74, 32);
  fill("#a8e6cf"); textSize(11);
  text(cam.viewPreset === "CLOSE" ? "🔭遠景[V]" : "🔍近景[V]", width - 331, 26);

  fill("#7b5294"); rect(width - 288, 10, 114, 32);
  fill("#ffffff"); textSize(11);
  text("🐾 寵物樂園 [P]", width - 231, 26);

  fill("#c44d69"); rect(width - 166, 10, 152, 32);
  fill("#ffffff"); textSize(12);
  text("📖 圖鑑與轉蛋 [B]", width - 90, 26);
}

function drawMobileTouchControls() {
  touchJoy.baseX = 88;
  touchJoy.baseY = height - 88;

  noStroke();
  fill(28, 24, 36, 130);
  ellipse(touchJoy.baseX, touchJoy.baseY, touchJoy.maxR * 2.2, touchJoy.maxR * 2.2);
  stroke(244, 184, 200, 180);
  strokeWeight(2.5);
  noFill();
  ellipse(touchJoy.baseX, touchJoy.baseY, touchJoy.maxR * 2, touchJoy.maxR * 2);
  noStroke();

  let knobX = touchJoy.baseX + touchJoy.dx;
  let knobY = touchJoy.baseY + touchJoy.dy;
  fill(255, 117, 143, 215);
  ellipse(knobX, knobY, 44, 44);
  fill(255, 255, 255, 200);
  ellipse(knobX - 5, knobY - 5, 12, 12);

  let actX = width - 252;
  let actY = height - 74;
  fill(255, 209, 102, 225);
  rect(actX, actY, 64, 54, 10);
  stroke("#2c1e26"); strokeWeight(2); noFill();
  rect(actX, actY, 64, 54, 10); noStroke();
  fill("#2c1e26"); textAlign(CENTER, CENTER); textSize(12);
  text("互動\n[E]", actX + 32, actY + 27);

  let act2X = width - 326;
  fill(199, 125, 255, 225);
  rect(act2X, actY, 64, 54, 10);
  stroke("#2c1e26"); strokeWeight(2); noFill();
  rect(act2X, actY, 64, 54, 10); noStroke();
  fill("#ffffff"); textSize(11);
  text(gameState === "BOSS_FIGHT" ? (boss.vulnerable ? "淨化\n[F]" : "跳躍\n[跳]") : "摸寵\n[F]", act2X + 32, actY + 27);
}

function drawMinimap() {
  let mapW = 160, mapH = 120;
  let mapX = width - mapW - 14, mapY = height - mapH - 14;
  fill(28, 24, 36, 215); rect(mapX, mapY, mapW, mapH);
  stroke("#f4b8c8"); strokeWeight(2); noFill();
  rect(mapX, mapY, mapW, mapH); noStroke();

  for (let b of buildings) {
    fill("#ffd166");
    rect(mapX + (b.door.x / WORLD_W) * mapW - 2, mapY + (b.door.y / WORLD_H) * mapH - 2, 5, 5);
  }
  fill(portalUnlocked ? "#c77dff" : "#9d4edd");
  rect(mapX + (1600 / WORLD_W) * mapW - 3, mapY + (1130 / WORLD_H) * mapH - 3, 6, 6);

  fill("#ffffff");
  rect(mapX + (player.x / WORLD_W) * mapW - 3, mapY + (player.y / WORLD_H) * mapH - 3, 6, 6);
}

// === 14.5 專屬寵物樂園互動介面 (PET_PANEL) ===
function interactWithPet(actionType) {
  if (player.pet === "none") {
    systemMsg = "請先選擇一隻跟隨寵物喔！";
    return;
  }
  let st = petStats[player.pet];
  let info = petCatalog.find(p => p.id === player.pet);
  if (!st || !info) return;

  if (actionType === "FEED") {
    if (coins < 10) {
      AudioEngine.hurt();
      systemMsg = "金幣不足 10 枚，無法購買寵物點心！";
      return;
    }
    coins -= 10;
    st.hunger = min(100, st.hunger + 25);
    st.exp += 20;
    if (st.exp >= 60) { st.exp = 0; st.affection++; }
    petAnim.jumpTimer = 45;
    petAnim.heartTimer = 80;
    petAnim.emoteMsg = "好好吃！飽食度 UP ♥";
    AudioEngine.petHappy();
    systemMsg = `餵食了【${info.name}】草莓點心！親密度 Lv.${st.affection}`;
  } else if (actionType === "PET") {
    st.exp += 15;
    if (st.exp >= 60) { st.exp = 0; st.affection++; }
    petAnim.jumpTimer = 40;
    petAnim.spinTimer = 36;
    petAnim.heartTimer = 80;
    petAnim.emoteMsg = "好開心～蹭蹭你 ♥";
    AudioEngine.petHappy();
    spawnParticles(petPos.x, petPos.y - 20, 12, ["#ff758f", "#ffc2d1", "#ffd166"], { speedMax: 3, life: 40, shape: "heart" });
    systemMsg = `輕輕撫摸了【${info.name}】！親密度 Lv.${st.affection}`;
  } else if (actionType === "SKILL") {
    if (st.hunger < 20) {
      AudioEngine.hurt();
      systemMsg = `【${info.name}】肚子餓了，先餵食點心再施展特技吧！`;
      return;
    }
    st.hunger = max(0, st.hunger - 20);
    speedBoostTimer = 600;
    if (hp < maxHp) hp++;
    petAnim.spinTimer = 50;
    petAnim.heartTimer = 90;
    petAnim.emoteMsg = `發動：${info.skillName} ✨`;
    AudioEngine.heal();
    spawnParticles(player.x, player.y - 20, 26, ["#ffd166", "#ff8fab", "#c77dff", "#a8e6cf"], { speedMax: 5, life: 48, shape: "star" });
    systemMsg = `【${info.name}】施展了「${info.skillName}」！回復愛心並獲得加速祝福！`;
  }
}

function drawPetPanelModal() {
  fill(0, 0, 0, 175); rect(0, 0, width, height);

  let boxW = min(width * 0.92, 680), boxH = 450;
  let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

  fill("#1c1824"); rect(boxX, boxY, boxW, boxH);
  stroke("#ffd166"); strokeWeight(4); noFill(); rect(boxX, boxY, boxW, boxH); noStroke();

  fill("#ffd166"); textAlign(LEFT, CENTER); textSize(17);
  text("🐾 櫻花村寵物樂園・夥伴互動小屋", boxX + 22, boxY + 34);

  fill("#5c4d73"); rect(boxX + boxW - 56, boxY + 18, 36, 36);
  fill("#ffffff"); textAlign(CENTER, CENTER); textSize(14);
  text("✕", boxX + boxW - 38, boxY + 36);

  let stageX = boxX + 20, stageY = boxY + 68, stageW = 220, stageH = 360;
  fill("#2e273d"); rect(stageX, stageY, stageW, stageH);

  let curPetInfo = petCatalog.find(p => p.id === player.pet) || petCatalog[0];
  let curSt = petStats[curPetInfo.id] || { hunger: 80, affection: 1, exp: 0 };

  fill("#a8e6cf"); textAlign(CENTER, TOP); textSize(14);
  text(`${curPetInfo.name} (Lv.${curSt.affection})`, stageX + stageW / 2, stageY + 14);

  fill("#80ed99"); rect(stageX + 24, stageY + 150, stageW - 48, 22);
  let bounce = (petAnim.jumpTimer > 0) ? abs(sin(petAnim.jumpTimer * 0.35)) * 16 : abs(sin(frameCount * 0.08)) * 4;
  drawPetById(curPetInfo.id, stageX + stageW / 2, stageY + 162 - bounce, 6, 1);

  fill("#fae6ec"); textAlign(LEFT, TOP); textSize(11);
  text(`飽食度：${curSt.hunger}/100`, stageX + 16, stageY + 184);
  fill("#16131c"); rect(stageX + 16, stageY + 200, stageW - 32, 12);
  fill("#ff8fab"); rect(stageX + 16, stageY + 200, (stageW - 32) * (curSt.hunger / 100), 12);

  fill("#d8b4c0"); textSize(11);
  text(curPetInfo.desc, stageX + 16, stageY + 220, stageW - 32);

  fill("#c44d69"); rect(stageX + 16, stageY + 266, 90, 36);
  fill("#ffffff"); textAlign(CENTER, CENTER); textSize(11);
  text("🍖 餵食(10金)", stageX + 61, stageY + 284);

  fill("#3b6ea5"); rect(stageX + 114, stageY + 266, 90, 36);
  fill("#ffffff");
  text("💕 摸頭玩耍", stageX + 159, stageY + 284);

  fill("#7b5294"); rect(stageX + 16, stageY + 310, stageW - 32, 36);
  fill("#ffd166");
  text(`✨ 施展特技：${curPetInfo.skillName}`, stageX + stageW / 2, stageY + 328);

  let rightX = stageX + stageW + 16;
  let rightW = boxW - stageW - 56;
  fill("#ffd166"); textAlign(LEFT, TOP); textSize(12);
  text(systemMsg, rightX, stageY + 4, rightW);

  for (let i = 0; i < petCatalog.length; i++) {
    let p = petCatalog[i];
    let owned = inventory.some(it => it.type === "pet" && it.id === p.id);
    let isEquipped = (player.pet === p.id);
    let itemY = stageY + 42 + i * 50;

    fill(isEquipped ? "#4b6e58" : (owned ? "#2e273d" : "#221d2b"));
    rect(rightX, itemY, rightW, 42);

    drawPetById(p.id, rightX + 26, itemY + 36, 2.5, 1);

    fill(owned ? "#ffffff" : "#888888");
    textAlign(LEFT, TOP); textSize(12);
    text(owned ? `${p.name} — ${p.trait}` : `${p.name} (神社轉蛋解鎖)`, rightX + 52, itemY + 8, rightW - 120);

    fill(owned ? "#a3be8c" : "#666666");
    textSize(10);
    text(`專屬特技：${p.skillName}`, rightX + 52, itemY + 25);

    textAlign(RIGHT, CENTER); textSize(11);
    fill(isEquipped ? "#ffd166" : (owned ? "#a8e6cf" : "#777777"));
    text(isEquipped ? "[跟隨中]" : (owned ? "[切換]" : "[未解鎖]"), rightX + rightW - 10, itemY + 21);
  }
}

// === 15. Boss 戰前「櫻花女神祝福」、限時三階段 Boss 戰與光束淨化 ===
function triggerBossEntryHeal() {
  AudioEngine.heal();
  clickNav.active = false;
  hp = maxHp;
  invulnTimer = 0;
  healAnimTimer = 170;
  gameState = "BOSS_HEAL";
  spawnParticles(width / 2, height / 2, 35, ["#ff758f", "#ffc2d1", "#ffd166", "#ffffff"], { speedMax: 6, life: 55, shape: "heart", space: "SCREEN" });
}

function updateBossHeal() {
  healAnimTimer--;
  if (healAnimTimer % 16 === 0) {
    spawnParticles(width / 2, height / 2, 1, ["#ff8fab", "#ffd166"], { shape: "ring", maxR: 380, life: 36, space: "SCREEN" });
  }
  if (healAnimTimer <= 0) startBossFight();
}

function drawBossHealScreen() {
  background("#2e182d");
  noStroke();

  let cx = width / 2;
  let cy = height / 2;

  for (let i = 0; i < 36; i++) {
    let ang = frameCount * 0.08 + i * 0.35;
    let rad = 70 + sin(i * 0.5 + frameCount * 0.05) * 85;
    let px = cx + cos(ang) * rad;
    let py = cy + 60 - (i * 6) + sin(ang) * 24;
    fill(i % 2 === 0 ? "#ff8fab" : "#ffc2d1");
    rect(px, py, 8, 8);
  }

  noFill();
  stroke("#ffd166"); strokeWeight(2);
  ellipse(cx, cy + 40, 220, 90);
  stroke("#ff8fab"); strokeWeight(1.5);
  ellipse(cx, cy + 40, 160, 64);
  noStroke();

  for (let i = 0; i < 10; i++) {
    let hx = cx - 160 + i * 36;
    let hy = cy + 70 - ((frameCount * 3.5 + i * 25) % 210);
    fill("#ff758f");
    textAlign(CENTER, CENTER);
    textSize(22);
    text("♥", hx, hy);
  }

  drawPlayerAvatar(cx, cy + 52, 5, 1, false, false);
  updateAndDrawFX("SCREEN");

  textAlign(CENTER, CENTER);
  fill("#ffd166");
  textSize(24);
  text("🌸 櫻花祝福降臨！準備好迎接最終試煉了嗎？ 🌸", cx, height * 0.18);

  fill("#ff8fab");
  textSize(20);
  text("✨ 生命值已完全恢復！(HP 5/5) ✨", cx, height * 0.26);

  drawHUD();
}

function startBossFight() {
  gameState = "BOSS_FIGHT";
  AudioEngine.setTrack("boss");
  hp = maxHp;
  invulnTimer = 0;
  clickNav.active = false;

  player.x = width / 2;
  player.y = height * 0.76;
  player.z = 0;
  player.vz = 0;

  boss.x = width / 2;
  boss.y = height * 0.32;
  boss.phase = 1;
  boss.phaseTimer = 0;
  boss.vulnerable = false;
  boss.lasers = [];
  boss.vines = [];
  boss.safeZones = [];

  boss.runes = [
    { id: 0, label: "☀ 晨曦之星", x: width * 0.25, y: height * 0.56, lit: false },
    { id: 1, label: "🌙 暮夜之月", x: width * 0.75, y: height * 0.56, lit: false }
  ];

  boss.gemOrder = shuffle([0, 1, 2, 3]);
  boss.gemStep = 0;
  boss.gemTimeLimit = 1500;
  boss.gemTimer = 1500;

  const colors = [
    { name: "紅寶石", clue: "薔薇花瓣的熱情之色", hex: "#e04868" },
    { name: "藍水晶", clue: "騎士盾牌的澄澈之色", hex: "#5e81ac" },
    { name: "翡翠綠", clue: "精靈森林的生機之色", hex: "#a3be8c" },
    { name: "黃金光", clue: "王國皇冠的閃耀之色", hex: "#ffd166" }
  ];
  boss.pillars = colors.map((c, idx) => ({
    id: idx, name: c.name, clue: c.clue, color: c.hex,
    x: width * (0.2 + idx * 0.2), y: height * 0.64, activated: false
  }));
}

function updateBossFight() {
  if (invulnTimer > 0) invulnTimer--;
  boss.phaseTimer++;

  let spd = 5.4;
  let inputVec = getMoveInputVector();
  player.isMoving = (inputVec.x !== 0 || inputVec.y !== 0);
  if (player.isMoving) {
    let mag = Math.hypot(inputVec.x, inputVec.y) || 1;
    player.x += (inputVec.x / mag) * spd;
    player.y += (inputVec.y / mag) * spd;
    if (inputVec.x < -0.1) player.facing = -1;
    if (inputVec.x > 0.1) player.facing = 1;
    player.walkCycle += 0.32;
  }

  if (player.z > 0 || player.vz > 0) {
    player.z += player.vz;
    player.vz -= 0.7;
    if (player.z <= 0) {
      player.z = 0;
      player.vz = 0;
      spawnParticles(player.x, player.y + 30, 8, ["#ffffff", "#ffd166"], { speedMax: 3, life: 22, space: "SCREEN" });
    }
  }

  player.x = constrain(player.x, 60, width - 60);
  player.y = constrain(player.y, height * 0.44, height - 60);

  if (boss.phase === 1) {
    if (boss.phaseTimer % 260 === 20) {
      let side = random(["LEFT", "RIGHT"]);
      let targetY = constrain(player.y + random(-30, 30), height * 0.48, height - 70);
      boss.lasers.push({ side, y: targetY, state: "warn", timer: 190 });
    }
    for (let i = boss.lasers.length - 1; i >= 0; i--) {
      let l = boss.lasers[i];
      l.timer--;
      if (l.timer <= 0 && l.state === "warn") {
        l.state = "fire"; l.timer = 32; AudioEngine.laser();
      } else if (l.timer <= 0 && l.state === "fire") {
        boss.lasers.splice(i, 1); continue;
      }
      if (l.state === "fire") {
        let hitX = l.side === "LEFT" ? (player.x < width * 0.55) : (player.x > width * 0.45);
        if (hitX && abs(player.y - l.y) < 34) bossTakePlayerDamage();
      }
    }
    if (boss.phaseTimer > 820) {
      boss.phase = 2; boss.phaseTimer = 0; boss.lasers = []; AudioEngine.heal();
      spawnParticles(boss.x, boss.y, 24, ["#ffd166", "#ff758f", "#ffffff"], { speedMax: 5, life: 45, shape: "star", space: "SCREEN" });
    }
  } else if (boss.phase === 2) {
    if (boss.phaseTimer % 310 === 25) {
      let safeX = random(width * 0.22, width * 0.78);
      let safeY = random(height * 0.54, height * 0.82);
      boss.safeZones = [{ x: safeX, y: safeY, r: 68 }];
      boss.vines = [{ state: "warn", timer: 230, safeX, safeY, r: 68 }];
    }
    for (let i = boss.vines.length - 1; i >= 0; i--) {
      let v = boss.vines[i];
      v.timer--;
      if (v.timer <= 0 && v.state === "warn") {
        v.state = "active"; v.timer = 38; AudioEngine.laser();
      } else if (v.timer <= 0 && v.state === "active") {
        boss.vines.splice(i, 1); boss.safeZones = []; continue;
      }
      if (v.state === "active") {
        let inSafe = dist(player.x, player.y, v.safeX, v.safeY) < v.r;
        let isJumpingHigh = player.z > 18;
        if (!inSafe && !isJumpingHigh) bossTakePlayerDamage();
      }
    }
    if (boss.runes.every(r => r.lit)) {
      boss.phase = 3;
      boss.phaseTimer = 0;
      boss.gemTimer = boss.gemTimeLimit;
      boss.vines = [];
      boss.safeZones = [];
      AudioEngine.heal();
      spawnParticles(boss.x, boss.y, 30, ["#ffd166", "#ff758f", "#b48ead"], { speedMax: 6, life: 50, shape: "star", space: "SCREEN" });
    }
  } else if (boss.phase === 3 && !boss.vulnerable) {
    boss.gemTimer--;
    if (boss.gemTimer <= 0) {
      bossTakePlayerDamage();
      boss.gemStep = 0;
      boss.gemOrder = shuffle([0, 1, 2, 3]);
      boss.pillars.forEach(pl => pl.activated = false);
      boss.gemTimer = boss.gemTimeLimit;
      spawnFloatingText(width / 2, height * 0.52, "⏰ 限時已到！女王重置寶石結界 -1 HP！", "#ff4d6d", "SCREEN");
      return;
    }

    for (let p of boss.pillars) {
      if (!p.activated && dist(player.x, player.y, p.x, p.y) < 44) {
        if (p.id === boss.gemOrder[boss.gemStep]) {
          p.activated = true; boss.gemStep++; AudioEngine.collect();
          spawnParticles(p.x, p.y, 18, [p.color, "#ffffff", "#ffd166"], { speedMax: 5, life: 40, shape: "star", space: "SCREEN" });
          spawnParticles(p.x, p.y, 1, ["#ffffff"], { shape: "ring", maxR: 110, life: 24, space: "SCREEN" });
          spawnFloatingText(p.x, p.y - 36, `✔ ${p.name}共鳴成功！`, "#a3be8c", "SCREEN");
          if (boss.gemStep >= 4) {
            boss.vulnerable = true;
            AudioEngine.heal();
            spawnParticles(boss.x, boss.y, 35, ["#ffd166", "#ff758f", "#ffffff"], { speedMax: 6.5, life: 55, shape: "star", space: "SCREEN" });
          }
        } else {
          boss.gemStep = 0; boss.pillars.forEach(pl => pl.activated = false); AudioEngine.hurt();
          spawnParticles(p.x, p.y, 14, ["#ff4d6d", "#2c1e26"], { speedMax: 4, life: 30, space: "SCREEN" });
          spawnFloatingText(p.x, p.y - 36, "✖ 順序錯誤，請依女王頭頂順序踩亮！", "#ff4d6d", "SCREEN");
        }
      }
    }
  }
}

function bossTakePlayerDamage() {
  if (invulnTimer > 0) return;
  hp -= 1;
  invulnTimer = 65;
  AudioEngine.hurt();
  spawnParticles(player.x, player.y, 16, ["#ff4d6d", "#ffffff"], { speedMax: 4.5, life: 35, space: "SCREEN" });
  if (hp <= 0) {
    hp = 0;
    gameState = "GAMEOVER";
  }
}

function drawBossFightScreen() {
  background("#241426");
  noStroke();

  fill("#381d3b"); rect(40, height * 0.44, width - 80, height * 0.50);
  stroke("#e04868"); strokeWeight(4); noFill();
  rect(40, height * 0.44, width - 80, height * 0.50); noStroke();

  if (clickNav.active && clickNav.space === "BOSS") {
    let r = 24 + sin(frameCount * 0.2) * 5;
    stroke("#ffd166"); strokeWeight(2); noFill();
    ellipse(clickNav.x, clickNav.y + 20, r, r * 0.55);
    noStroke();
  }

  for (let l of boss.lasers) {
    let startX = l.side === "LEFT" ? 40 : width * 0.45;
    let beamW = width * 0.52 - 40;
    if (l.state === "warn") {
      let sec = (l.timer / 60).toFixed(1);
      fill(224, 72, 104, 85); rect(startX, l.y - 28, beamW, 56);
      stroke("#ffd166"); strokeWeight(2); noFill();
      rect(startX, l.y - 28, beamW, 56); noStroke();
      fill("#ffd166"); textAlign(CENTER, CENTER); textSize(13);
      text(`⚠ 薔薇光波警示 (${sec}s)！快往反方向閃避！`, startX + beamW / 2, l.y);
    } else {
      fill("#ff758f"); rect(startX, l.y - 28, beamW, 56);
      fill("#ffffff"); rect(startX, l.y - 10, beamW, 20);
    }
  }

  for (let v of boss.vines) {
    if (v.state === "warn") {
      let sec = (v.timer / 60).toFixed(1);
      fill(224, 72, 104, 65); rect(44, height * 0.45, width - 88, height * 0.48);
      fill("#ffd166"); textAlign(CENTER, CENTER); textSize(14);
      text(`⚠ 藤蔓即將爆發 (${sec}s)！快躲進綠色安全圈！`, width / 2, height * 0.48);
    } else {
      fill("#8c2d45"); rect(44, height * 0.45, width - 88, height * 0.48);
      fill("#ff758f");
      for (let vx = 60; vx < width - 70; vx += 48) {
        for (let vy = height * 0.48; vy < height * 0.90; vy += 48) {
          if (dist(vx, vy, v.safeX, v.safeY) > v.r) rect(vx, vy, 16, 16);
        }
      }
    }
    fill("#a3be8c"); rect(v.safeX - v.r, v.safeY - v.r, v.r * 2, v.r * 2);
    stroke("#ffffff"); strokeWeight(2); noFill();
    rect(v.safeX - v.r, v.safeY - v.r, v.r * 2, v.r * 2); noStroke();
    fill("#1c1824"); textAlign(CENTER, CENTER); textSize(12);
    text("安全區域\n或按[SPACE]跳躍", v.safeX, v.safeY);
  }

  if (boss.phase === 2) {
    for (let r of boss.runes) {
      let nearRune = !r.lit && dist(player.x, player.y, r.x, r.y) < 70;
      if (nearRune) drawInteractHalo(r.x, r.y, "#ffd166", 68, 68);
      fill(r.lit ? "#ffd166" : "#4a4e69");
      rect(r.x - 22, r.y - 26, 44, 52);
      stroke(r.lit ? "#ffffff" : "#b8c0ff"); strokeWeight(3); noFill();
      rect(r.x - 22, r.y - 26, 44, 52); noStroke();
      fill("#ffffff"); textAlign(CENTER, CENTER); textSize(12);
      text(r.lit ? `✔ ${r.label}` : r.label, r.x, r.y + 38);
      if (nearRune) {
        fill("#ff4d6d"); rect(r.x - 56, r.y - 54, 112, 22);
        fill("#ffffff"); text("按 [E] 點亮符文", r.x, r.y - 43);
      }
    }
  }

  if (boss.phase === 3) {
    let curTargetId = !boss.vulnerable ? boss.gemOrder[boss.gemStep] : -1;
    for (let p of boss.pillars) {
      let isNext = (p.id === curTargetId);
      if (!p.activated && (isNext || dist(player.x, player.y, p.x, p.y) < 70)) {
        drawInteractHalo(p.x, p.y, isNext ? "#ffffff" : p.color, 68, 68);
      }
      fill(p.activated ? "#ffffff" : p.color);
      rect(p.x - 24, p.y - 24, 48, 48);
      stroke(isNext ? "#ffd166" : "#ffffff"); strokeWeight(isNext ? 4 : 2); noFill();
      rect(p.x - 24, p.y - 24, 48, 48); noStroke();
      fill("#ffffff"); textAlign(CENTER, CENTER); textSize(12);
      text(p.activated ? "✔已解除" : p.name, p.x, p.y + 38);
      if (isNext) {
        fill("#ffd166");
        text("▲ 踩亮此寶石", p.x, p.y + 56);
      }
    }
  }

  let bossFloat = sin(frameCount * 0.06) * 8;
  const rosaliaPalette = {
    P: "#f7c6d4", R: "#c92a42", Y: "#ffd166", S: "#fff0e5",
    H: "#eceff4", E: "#e04868", B: "#ff8fa3", K: "#2b1622",
    G: "#e6b89c", W: "#ffffff"
  };
  drawPixelGrid(SPRITE_ROSALIA, rosaliaPalette, boss.x, boss.y + 70 + bossFloat, 5, 1);

  if (boss.phase === 3 && !boss.vulnerable) {
    stroke("#ffd166"); strokeWeight(4); noFill();
    rect(boss.x - 95, boss.y - 95 + bossFloat, 190, 180); noStroke();

    boss.gemOrder.forEach((pillarId, stepIdx) => {
      let p = boss.pillars[pillarId];
      let bx = boss.x - 74 + stepIdx * 42;
      let by = boss.y - 124 + bossFloat;
      let isCurrent = (stepIdx === boss.gemStep);

      fill(p.activated ? "#4a4e69" : p.color);
      rect(bx, by, 22, 22);
      if (p.activated) {
        fill("#a3be8c"); textAlign(CENTER, CENTER); textSize(11);
        text("✔", bx + 11, by + 11);
      }
      if (isCurrent) {
        stroke("#ffffff"); strokeWeight(3); noFill();
        rect(bx - 3, by - 3, 28, 28); noStroke();
        fill("#ffd166"); textAlign(CENTER, CENTER); textSize(11);
        text("▼", bx + 11, by - 11);
      }
    });
  }

  let walkOffset = player.isMoving ? floor(abs(sin(player.walkCycle)) * 2) * P : 0;
  fill(0, 0, 0, 100); rect(player.x - 20, player.y + 30, 40, 10);
  if (invulnTimer === 0 || floor(invulnTimer / 4) % 2 === 0) {
    drawPlayerAvatar(player.x, player.y + 36 - walkOffset - player.z, P, player.facing, player.isMoving, false);
  }
  if (invulnTimer > 30) {
    fill("#ff4d6d"); textAlign(CENTER, CENTER); textSize(14);
    text("💔 受到攻擊 -1 HP!", player.x, player.y - 80);
  }

  updateAndDrawFX("SCREEN");

  drawHUD();

  let panelH = (boss.phase === 3 && !boss.vulnerable) ? 74 : 56;
  fill("#1c1824"); rect(width / 2 - 340, 62, 680, panelH);
  stroke("#e04868"); strokeWeight(3); noFill();
  rect(width / 2 - 340, 62, 680, panelH); noStroke();
  textAlign(CENTER, CENTER); fill("#ff758f"); textSize(14);
  text(`♛ 薔薇女王 Rosalia — 第 ${boss.phase} 階段 ♛`, width / 2, 76);
  fill("#ffd166"); textSize(12);
  if (boss.phase === 1) {
    text("觀察紅色警示區與倒數計時，點擊或移動閃避薔薇光波！", width / 2, 100);
  } else if (boss.phase === 2) {
    let litCount = boss.runes.filter(r => r.lit).length;
    text(`【解謎】躲避藤蔓並走近兩座星象石碑按 [E] 點亮 (${litCount}/2)！`, width / 2, 100);
  } else if (boss.phase === 3 && !boss.vulnerable) {
    let curTarget = boss.pillars[boss.gemOrder[boss.gemStep]];
    let remainSec = max(0, boss.gemTimer / 60).toFixed(1);
    let ratio = constrain(boss.gemTimer / boss.gemTimeLimit, 0, 1);
    text(`【限時 ${remainSec}s・順序 ${boss.gemStep + 1}/4】依頭頂順序踩亮：【${curTarget.name}】（${curTarget.clue}）`, width / 2, 98);

    fill("#2e273d"); rect(width / 2 - 260, 114, 520, 12);
    fill(ratio < 0.3 ? "#ff4d6d" : "#ffd166");
    rect(width / 2 - 260, 114, 520 * ratio, 12);
  } else if (boss.vulnerable) {
    fill("#a3be8c");
    text("✨ 女王結界已完全破解！快按 [F] 或點擊右下 [淨化] 發射光束！ ✨", width / 2, 100);
  }
}

// === 15.5 打倒魔王時的聖光巨型光束淨化動畫演出 ===
function triggerBossPurifyBeam() {
  AudioEngine.purifyBeam();
  purifyAnimTimer = 180;
  gameState = "BOSS_PURIFY";
  spawnParticles(player.x, player.y - 40, 40, ["#ffd166", "#ff758f", "#ffffff", "#c77dff"], {
    speedMax: 7, life: 60, shape: "star", space: "SCREEN"
  });
}

function updateBossPurify() {
  purifyAnimTimer--;

  if (purifyAnimTimer < 140 && purifyAnimTimer > 20 && frameCount % 2 === 0) {
    spawnParticles(boss.x + random(-50, 50), boss.y + random(-40, 40), 4, ["#ffffff", "#ffd166", "#ff8fab", "#a8e6cf", "#c77dff"], {
      speedMin: 2, speedMax: 8, size: 8, life: 36, shape: "star", space: "SCREEN"
    });
    if (purifyAnimTimer % 18 === 0) {
      spawnParticles(boss.x, boss.y, 1, ["#ffffff"], { shape: "ring", maxR: 260, life: 28, space: "SCREEN" });
    }
  }

  if (purifyAnimTimer <= 0) {
    AudioEngine.victory();
    endingTimer = 0;
    confetti = [];
    gameState = "ENDING";
  }
}

function drawBossPurifyScreen() {
  background("#241426");
  noStroke();

  let elapsed = 180 - purifyAnimTimer;
  let shakeX = (elapsed > 35 && elapsed < 155) ? random(-6, 6) : 0;
  let shakeY = (elapsed > 35 && elapsed < 155) ? random(-6, 6) : 0;

  push();
  translate(shakeX, shakeY);

  fill("#381d3b"); rect(40, height * 0.44, width - 80, height * 0.50);
  stroke("#ffd166"); strokeWeight(4); noFill();
  rect(40, height * 0.44, width - 80, height * 0.50); noStroke();

  let bossFloat = sin(frameCount * 0.12) * 6;
  const rosaliaPalette = (elapsed > 115) ? {
    P: "#ffffff", R: "#ff8fa3", Y: "#ffd166", S: "#fff0e5",
    H: "#ffffff", E: "#ff758f", B: "#ffb3c1", K: "#f7c6d4",
    G: "#ffd166", W: "#ffffff"
  } : {
    P: "#f7c6d4", R: "#c92a42", Y: "#ffd166", S: "#fff0e5",
    H: "#eceff4", E: "#e04868", B: "#ff8fa3", K: "#2b1622",
    G: "#e6b89c", W: "#ffffff"
  };
  drawPixelGrid(SPRITE_ROSALIA, rosaliaPalette, boss.x, boss.y + 70 + bossFloat, 5, 1);

  drawPlayerAvatar(player.x, player.y + 36, P, player.facing, false, false);

  let orbCenterX = player.x;
  let orbCenterY = player.y - 54;
  let gatherRatio = min(1, elapsed / 35);
  for (let i = 0; i < relics.length; i++) {
    let ang = (TWO_PI / relics.length) * i + frameCount * 0.15;
    let rad = lerp(140, 34, gatherRatio);
    let rx = orbCenterX + cos(ang) * rad;
    let ry = orbCenterY + sin(ang) * rad * 0.65;
    fill(relics[i].color);
    rect(rx - 8, ry - 8, 16, 16);
    fill("#ffffff");
    rect(rx - 3, ry - 3, 6, 6);
  }

  if (elapsed >= 30) {
    let beamProgress = min(1, (elapsed - 30) / 14);
    let targetX = lerp(orbCenterX, boss.x, beamProgress);
    let targetY = lerp(orbCenterY, boss.y, beamProgress);
    let pulseW = sin(frameCount * 0.45) * 14;

    stroke(199, 125, 255, 140);
    strokeWeight(88 + pulseW);
    line(orbCenterX, orbCenterY, targetX, targetY);

    stroke(255, 209, 102, 210);
    strokeWeight(52 + pulseW * 0.6);
    line(orbCenterX, orbCenterY, targetX, targetY);

    stroke(255, 255, 255, 250);
    strokeWeight(24 + pulseW * 0.3);
    line(orbCenterX, orbCenterY, targetX, targetY);
    noStroke();

    fill(255, 255, 255, 220);
    ellipse(orbCenterX, orbCenterY, 54 + pulseW, 54 + pulseW);
    if (beamProgress >= 0.95) {
      fill(255, 209, 102, 160);
      ellipse(boss.x, boss.y, 170 + pulseW * 2, 170 + pulseW * 2);
      fill(255, 255, 255, 230);
      ellipse(boss.x, boss.y, 110 + pulseW, 110 + pulseW);
    }
  }

  updateAndDrawFX("SCREEN");
  pop();

  if (elapsed > 140) {
    let flashAlpha = map(elapsed, 140, 180, 0, 255);
    fill(255, 250, 252, flashAlpha);
    rect(0, 0, width, height);
  }

  fill("#1c1824"); rect(width / 2 - 260, 66, 520, 44);
  stroke("#ffd166"); strokeWeight(3); noFill();
  rect(width / 2 - 260, 66, 520, 44); noStroke();
  fill("#ffd166"); textAlign(CENTER, CENTER); textSize(16);
  text("✨ 八聖物共鳴・究極星光淨化光束發動！ ✨", width / 2, 88);
}

function drawGameOverScreen() {
  background("#1c1118");
  noStroke();
  textAlign(CENTER, CENTER);

  fill("#ff4d6d");
  textSize(min(width * 0.06, 44));
  text("OH NO! 再試一次吧！", width / 2, height * 0.34);

  fill("#fae6ec");
  textSize(16);
  text("愛心已經全部消耗完畢了，重新調整節奏再挑戰薔薇女王吧！", width / 2, height * 0.44);

  let btnW = 240, btnH = 54;
  let btnX = width / 2 - btnW / 2, btnY = height * 0.56;
  let hover = mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH;

  fill(hover ? "#ff758f" : "#e04868");
  rect(btnX, btnY, btnW, btnH);
  stroke("#ffffff"); strokeWeight(3); noFill();
  rect(btnX, btnY, btnW, btnH); noStroke();

  fill("#ffffff"); textSize(18);
  text("↻ 重新挑戰 Boss 戰", width / 2, btnY + btnH / 2);
}

// === 16. 夢幻勝利結局 ===
function updateEnding() {
  endingTimer++;
  if (endingTimer % 4 === 0) {
    confetti.push({
      x: random(width), y: -10, size: random([6, 10]),
      color: random(["#ff758f", "#ffd166", "#a8e6cf", "#b48ead", "#ffffff"]),
      vy: random(2, 4.5), vx: random(-1.5, 1.5)
    });
  }
  for (let i = confetti.length - 1; i >= 0; i--) {
    let c = confetti[i];
    c.x += c.vx; c.y += c.vy;
    if (c.y > height) confetti.splice(i, 1);
  }
}

function drawEndingScreen() {
  background("#ffeef2");
  noStroke();
  fill("#fff5f7"); rect(0, height * 0.25, width, height * 0.35);
  fill("#c7e8ca"); rect(0, height * 0.60, width, height * 0.40);

  for (let c of confetti) {
    fill(c.color);
    rect(floor(c.x / 4) * 4, floor(c.y / 4) * 4, c.size, c.size);
  }

  textAlign(CENTER, CENTER);
  fill("#e04868"); textSize(min(width * 0.065, 46));
  text("CONGRATULATIONS!", width / 2, height * 0.14);

  fill("#5c3a21"); textSize(min(width * 0.032, 20));
  text("薔薇女王已被聖光淨化，你完成了這場奇幻冒險！", width / 2, height * 0.22);

  let danceBounce = abs(sin(endingTimer * 0.14)) * 14;
  const purifiedRosalia = {
    P: "#ffffff", R: "#ff8fa3", Y: "#ffd166", S: "#fff0e5",
    H: "#ffffff", E: "#ff758f", B: "#ffb3c1", K: "#f7c6d4",
    G: "#ffd166", W: "#ffffff"
  };
  drawPixelGrid(SPRITE_ROSALIA, purifiedRosalia, width * 0.5, height * 0.56 - danceBounce, 4, 1);

  drawPlayerAvatar(width * 0.5 - 95, height * 0.65 - abs(sin(endingTimer * 0.16 + 1)) * 12, 4, 1, true, false);
  npcs.forEach((npc, idx) => {
    let offset = (idx < 4) ? (-175 - idx * 66) : (105 + (idx - 4) * 66);
    let px = width * 0.5 + offset;
    if (px > 40 && px < width - 40) {
      let b = abs(sin(endingTimer * 0.15 + idx)) * 12;
      drawPixelGrid(npc.sprite, npc.palette, px, height * 0.65 - b, 3.5, 1);
    }
  });

  let btnW = 230, btnH = 50;
  let btn1X = width / 2 - btnW - 16, btnY = height * 0.78;
  let btn2X = width / 2 + 16;

  let hover1 = mouseX > btn1X && mouseX < btn1X + btnW && mouseY > btnY && mouseY < btnY + btnH;
  fill(hover1 ? "#ff758f" : "#e04868"); rect(btn1X, btnY, btnW, btnH);
  stroke("#ffffff"); strokeWeight(3); noFill(); rect(btn1X, btnY, btnW, btnH); noStroke();
  fill("#ffffff"); textSize(16); text("再玩一次 PLAY AGAIN", btn1X + btnW / 2, btnY + btnH / 2);

  let hover2 = mouseX > btn2X && mouseX < btn2X + btnW && mouseY > btnY && mouseY < btnY + btnH;
  fill(hover2 ? "#6e5c78" : "#4a3b52"); rect(btn2X, btnY, btnW, btnH);
  stroke("#ffffff"); strokeWeight(3); noFill(); rect(btn2X, btnY, btnW, btnH); noStroke();
  fill("#ffffff"); textSize(16); text("返回主選單 MAIN MENU", btn2X + btnW / 2, btnY + btnH / 2);
}

// === 17. 對話故事與教育委託視窗、聖物收藏圖鑑與轉蛋衣櫃 ===
function drawQuizModal() {
  fill(0, 0, 0, 175); rect(0, 0, width, height);

  let boxW = min(width * 0.88, 560), boxH = 380;
  let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

  fill("#fcf6f0"); rect(boxX, boxY, boxW, boxH);
  stroke("#5c3a21"); strokeWeight(4); noFill(); rect(boxX, boxY, boxW, boxH); noStroke();

  fill("#3d2c2e"); textAlign(LEFT, TOP); textSize(16);
  text(`${activeNPC.name}（${activeNPC.role}）：`, boxX + 24, boxY + 18, boxW - 48);

  fill("#f0e2d5"); rect(boxX + 24, boxY + 46, boxW - 48, 56);
  fill("#5c3a21"); textSize(12);
  text(`【角色故事】${activeNPC.story}`, boxX + 32, boxY + 52, boxW - 64);

  if (activeNPC.solved) {
    fill("#2d6a4f"); textSize(14);
    text("✔ 你已經完成委託並獲得了專屬聖物！祝你在櫻花村冒險順利！", boxX + 24, boxY + 125, boxW - 48);
    fill("#c44d69"); rect(boxX + boxW / 2 - 80, boxY + 280, 160, 42);
    fill("#ffffff"); textAlign(CENTER, CENTER); textSize(14);
    text("關閉對話 [ESC]", boxX + boxW / 2, boxY + 301);
    return;
  }

  fill("#1c1824"); textSize(14);
  text(activeNPC.question, boxX + 24, boxY + 114, boxW - 48);

  for (let i = 0; i < activeNPC.options.length; i++) {
    let optY = boxY + 178 + i * 52;
    let isHover = mouseX > boxX + 24 && mouseX < boxX + boxW - 24 && mouseY > optY && mouseY < optY + 40;
    fill(isHover ? "#d9c2ad" : "#e8d8c8"); rect(boxX + 24, optY, boxW - 48, 40);
    fill("#1c1824"); textAlign(LEFT, CENTER); textSize(14);
    text(activeNPC.options[i], boxX + 36, optY + 20, boxW - 72);
  }
}

function drawWardrobeModal() {
  fill(0, 0, 0, 175); rect(0, 0, width, height);

  let boxW = min(width * 0.92, 680), boxH = 450;
  let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

  fill("#1c1824"); rect(boxX, boxY, boxW, boxH);
  stroke("#f4b8c8"); strokeWeight(4); noFill(); rect(boxX, boxY, boxW, boxH); noStroke();

  fill(shopTab === "GACHA" ? "#c44d69" : "#3b334d"); rect(boxX + 20, boxY + 18, 130, 36);
  fill(shopTab === "CLOSET" ? "#c44d69" : "#3b334d"); rect(boxX + 158, boxY + 18, 150, 36);
  fill(shopTab === "RELICS" ? "#c44d69" : "#3b334d"); rect(boxX + 316, boxY + 18, 170, 36);

  fill("#ffffff"); textAlign(CENTER, CENTER); textSize(12);
  text("⛩ 神社轉蛋", boxX + 85, boxY + 36);
  text(`🎒 衣櫃 (${inventory.length})`, boxX + 233, boxY + 36);
  let rCount = relics.filter(r => r.collected).length;
  text(`✨ 聖物圖鑑 (${rCount}/8)`, boxX + 401, boxY + 36);

  fill("#5c4d73"); rect(boxX + boxW - 56, boxY + 18, 36, 36);
  fill("#ffffff"); text("✕", boxX + boxW - 38, boxY + 36);

  let stageX = boxX + 20, stageY = boxY + 72, stageW = 180, stageH = 350;
  fill("#2e273d"); rect(stageX, stageY, stageW, stageH);

  fill("#ffd166"); textAlign(CENTER, TOP); textSize(13);
  text("✨ 當前拼豆娃娃預覽 ✨", stageX + stageW / 2, stageY + 14);

  fill("#80ed99"); rect(stageX + 24, stageY + 215, stageW - 48, 24);
  drawPlayerAvatar(stageX + stageW / 2 + 16, stageY + 225, 5, 1, false, false);
  if (player.pet !== "none") drawPetById(player.pet, stageX + 46, stageY + 225, 4, 1);

  fill("#fae6ec"); textAlign(LEFT, TOP); textSize(12);
  let curOutfit = inventory.find(i => i.id === player.outfit)?.name || "金粉長捲髮蝴蝶結裝";
  let curHat = inventory.find(i => i.id === player.hat)?.name || "專屬蝴蝶結髮飾";
  let curPet = petCatalog.find(p => p.id === player.pet)?.name || "無跟隨寵物";

  text(`造型：${curOutfit}`, stageX + 12, stageY + 252, stageW - 24);
  text(`頭飾：${curHat}`, stageX + 12, stageY + 286, stageW - 24);
  text(`寵物：${curPet}`, stageX + 12, stageY + 318, stageW - 24);

  let rightX = stageX + stageW + 16;
  let rightW = boxW - stageW - 56;

  if (shopTab === "GACHA") {
    fill("#fae6ec"); textAlign(LEFT, TOP); textSize(14);
    text(`目前持有金幣：${coins} 枚 (每次轉蛋 50 金幣)`, rightX, stageY + 8);
    fill("#ffd166"); textSize(13);
    text(systemMsg, rightX, stageY + 36, rightW);

    let gBtnX = rightX + rightW / 2 - 110, gBtnY = stageY + 265;
    fill(coins >= 50 ? "#e04868" : "#555555"); rect(gBtnX, gBtnY, 220, 52);
    stroke("#ffffff"); strokeWeight(3); noFill(); rect(gBtnX, gBtnY, 220, 52); noStroke();
    fill("#ffffff"); textAlign(CENTER, CENTER); textSize(16);
    text("🎰 轉動和風轉蛋 (50金)", gBtnX + 110, gBtnY + 26);

  } else if (shopTab === "CLOSET") {
    fill("#ffd166"); textAlign(LEFT, TOP); textSize(13);
    text(systemMsg, rightX, stageY + 4, rightW);

    let cols = 2;
    let cardW = (rightW - 10) / cols;
    let cardH = 44;

    for (let i = 0; i < inventory.length; i++) {
      let item = inventory[i];
      let col = i % cols;
      let row = floor(i / cols);
      let cx = rightX + col * (cardW + 10);
      let cy = stageY + 36 + row * (cardH + 8);
      if (cy + cardH > stageY + stageH) break;

      let isEquipped = (item.type === "outfit" && player.outfit === item.id) ||
                       (item.type === "hat" && player.hat === item.id) ||
                       (item.type === "pet" && player.pet === item.id);

      fill(isEquipped ? "#4b6e58" : "#2e273d"); rect(cx, cy, cardW, cardH);

      fill(isEquipped ? "#a3be8c" : "#fae6ec");
      textAlign(LEFT, TOP); textSize(11);
      text(item.name, cx + 8, cy + 6, cardW - 16);

      textAlign(RIGHT, BOTTOM); textSize(10);
      fill(isEquipped ? "#ffd166" : "#f4b8c8");
      text(item.type === "item" ? "[點擊使用]" : (isEquipped ? "[穿戴中]" : "[裝備]"), cx + cardW - 8, cy + cardH - 5);
    }

  } else if (shopTab === "RELICS") {
    fill("#ffd166"); textAlign(LEFT, TOP); textSize(13);
    text("集齊八大領地專屬聖物，即可開啟中央紫色魔法陣！", rightX, stageY + 4, rightW);

    let cols = 2;
    let cardW = (rightW - 10) / cols;
    let cardH = 72;

    for (let i = 0; i < relics.length; i++) {
      let r = relics[i];
      let col = i % cols;
      let row = floor(i / cols);
      let cx = rightX + col * (cardW + 10);
      let cy = stageY + 34 + row * (cardH + 6);

      fill(r.collected ? "#2e273d" : "#221d2b");
      rect(cx, cy, cardW, cardH);

      fill(r.collected ? r.color : "#4a4e69");
      rect(cx + 10, cy + 16, 28, 28);
      if (r.collected) {
        fill("#ffffff");
        rect(cx + 18, cy + 24, 12, 12);
      }

      textAlign(LEFT, TOP);
      fill(r.collected ? "#ffd166" : "#888888");
      textSize(12);
      text(r.collected ? r.name : "？？？(未獲得)", cx + 46, cy + 8, cardW - 54);

      fill(r.collected ? "#fae6ec" : "#666666");
      textSize(10);
      text(r.collected ? r.desc : `持有者：${r.owner}`, cx + 46, cy + 26, cardW - 54);
    }
  }
}

// === 18. 鍵盤、滑鼠點擊導航、相機縮放旋轉與手機觸控事件 ===
function performInteractAction() {
  if (gameState === "PLAYING") {
    // 1. 優先檢查：是否站在建築物門口（進出室內）
    for (let b of buildings) {
      if (dist(player.x, player.y, b.door.x, b.door.y) < 105) {
        enterBuilding(b);
        return;
      }
    }

    // 2. 檢查：中央魔王傳送門
    if (portalUnlocked && dist(player.x, player.y, 1600, 1130) < 110) {
      triggerBossEntryHeal();
      return;
    }

    // 3. 檢查：領地互動設施（鞦韆、下午茶座、噴泉、木人樁、水晶球、祭壇、標靶、大釜、轉盤）
    for (let pr of territoryProps) {
      if (dist(player.x, player.y, pr.x, pr.y) < 72) {
        interactWithTerritoryProp(pr);
        return;
      }
    }

    // 4. 檢查：戶外散步 NPC 聊天
    for (let npc of npcs) {
      let sched = npc.outdoorSchedule[timePhase];
      if (dist(player.x, player.y, sched.x, sched.y) < 85) {
        AudioEngine.talk();
        spawnParticles(sched.x, sched.y - 20, 10, ["#ff8fab", "#ffd166", "#ffffff"], { speedMax: 2.5, life: 32, shape: "heart" });
        activeNPC = {
          name: npc.name,
          role: npc.role,
          story: sched.chat + "（進入建築物室內可以正式接受聖物委託喔！）",
          solved: true
        };
        gameState = "QUIZ";
        return;
      }
    }
  } else if (gameState === "INDOOR") {
    const b = activeBuilding;
    const npc = npcs.find(n => n.id === b.npcId);

    // 1. 優先檢查：是否站在室內出口（離開建築）
    if (indoorPlayer.y > 430 && abs(indoorPlayer.x - 400) < 95) {
      exitBuilding();
      return;
    }

    // 2. 檢查：與室內領主對話接任務
    if (dist(indoorPlayer.x, indoorPlayer.y, npc.indoorX, npc.indoorY + 50) < 95) {
      AudioEngine.talk();
      spawnParticles(npc.indoorX, npc.indoorY, 12, ["#ffd166", "#ff8fab"], { speedMax: 3, life: 36, shape: "star", space: "INDOOR" });
      activeNPC = npc;
      gameState = "QUIZ";
      return;
    }

    // 3. 檢查：開啟室內寶箱
    if (!b.chest.opened && dist(indoorPlayer.x, indoorPlayer.y, b.chest.x, b.chest.y) < 70) {
      b.chest.opened = true;
      coins += b.chest.rewardCoins;
      score += 50;
      AudioEngine.collect();
      spawnParticles(b.chest.x, b.chest.y, 24, ["#ffd166", "#ffffff", "#ff8fab"], { speedMax: 5, life: 45, shape: "star", space: "INDOOR" });
      spawnFloatingText(b.chest.x, b.chest.y - 24, `+${b.chest.rewardCoins} 金幣！`, "#ffd166", "INDOOR");
      return;
    }

    // 4. 檢查：室內專屬家具互動
    if (b.indoorProps) {
      for (let ip of b.indoorProps) {
        if (dist(indoorPlayer.x, indoorPlayer.y, ip.x, ip.y) < 68) {
          triggerIndoorPropInteract(ip);
          return;
        }
      }
    }
  } else if (gameState === "BOSS_FIGHT") {
    if (boss.phase === 2) {
      for (let r of boss.runes) {
        if (!r.lit && dist(player.x, player.y, r.x, r.y) < 75) {
          r.lit = true; AudioEngine.collect();
          spawnParticles(r.x, r.y, 22, ["#ffd166", "#ffffff", "#b8c0ff"], { speedMax: 5, life: 42, shape: "star", space: "SCREEN" });
          spawnParticles(r.x, r.y, 1, ["#ffd166"], { shape: "ring", maxR: 120, life: 26, space: "SCREEN" });
          spawnFloatingText(r.x, r.y - 38, `✨ ${r.label} 已點亮！`, "#ffd166", "SCREEN");
          return;
        }
      }
    }
  }
}

function performSecondaryAction() {
  if (gameState === "BOSS_FIGHT") {
    if (boss.phase === 3 && boss.vulnerable) {
      triggerBossPurifyBeam();
    } else if (player.z === 0) {
      player.vz = 13.5;
      AudioEngine.jump();
    }
  } else if (gameState === "PLAYING") {
    interactWithPet("PET");
  }
}

function keyPressed() {
  AudioEngine.init();
  if (keyCode === 32 && ["PLAYING", "INDOOR", "BOSS_FIGHT"].includes(gameState)) {
    if (gameState === "BOSS_FIGHT" && player.z === 0) {
      player.vz = 13.5;
      AudioEngine.jump();
    }
    return false;
  }

  if (gameState === "TITLE" && keyCode === ENTER) {
    startGameFromTitle();
  } else if (key === "v" || key === "V") {
    toggleCameraPreset();
  } else if (key === "c" || key === "C") {
    cam.freePanMode = false;
    cam.targetX = player.x;
    cam.targetY = player.y;
    cam.targetAngle = 0;
    AudioEngine.click();
  } else if (key === "p" || key === "P") {
    if (["PLAYING", "INDOOR"].includes(gameState)) {
      AudioEngine.click();
      gameState = "PET_PANEL";
    } else if (gameState === "PET_PANEL") {
      AudioEngine.click();
      gameState = activeBuilding ? "INDOOR" : "PLAYING";
    }
  } else if (key === "b" || key === "B") {
    if (["PLAYING", "INDOOR"].includes(gameState)) {
      AudioEngine.click();
      gameState = "WARDROBE";
    } else if (gameState === "WARDROBE") {
      AudioEngine.click();
      gameState = activeBuilding ? "INDOOR" : "PLAYING";
    }
  } else if (keyCode === ESCAPE) {
    if (["QUIZ", "WARDROBE", "PET_PANEL"].includes(gameState)) {
      AudioEngine.click();
      gameState = activeBuilding ? "INDOOR" : "PLAYING";
    }
  } else if (key === "e" || key === "E") {
    performInteractAction();
  } else if (key === "f" || key === "F") {
    performSecondaryAction();
  }
}

function toggleCameraPreset() {
  AudioEngine.click();
  if (cam.viewPreset === "CLOSE") {
    cam.viewPreset = "FAR";
    cam.targetZoom = 0.55;
  } else {
    cam.viewPreset = "CLOSE";
    cam.targetZoom = 1.0;
  }
}

function mouseWheel(event) {
  if (gameState === "PLAYING") {
    cam.targetZoom = constrain(cam.targetZoom - event.delta * 0.0008, 0.45, 1.8);
    cam.viewPreset = cam.targetZoom < 0.78 ? "FAR" : "CLOSE";
    return false;
  }
}

function startGameFromTitle() {
  AudioEngine.init();
  AudioEngine.click();
  let typed = nameInput.value().trim();
  if (typed.length > 0) playerName = typed;
  gameState = "PLAYING";
  AudioEngine.setTrack("lolita");
}

function handleHUDAndButtonsClick(mx, my) {
  if (["PLAYING", "INDOOR", "BOSS_FIGHT"].includes(gameState)) {
    let actX = width - 252, actY = height - 74;
    if (mx > actX && mx < actX + 64 && my > actY && my < actY + 54) {
      performInteractAction();
      return true;
    }
    let act2X = width - 326;
    if (mx > act2X && mx < act2X + 64 && my > actY && my < actY + 54) {
      performSecondaryAction();
      return true;
    }
    if (dist(mx, my, 88, height - 88) < 62) {
      return true;
    }
  }

  if (["PLAYING", "INDOOR", "BOSS_FIGHT", "BOSS_HEAL"].includes(gameState)) {
    if (mx > width - 555 && mx < width - 529 && my > 10 && my < 42) {
      AudioEngine.volume = max(0, round((AudioEngine.volume - 0.1) * 10) / 10);
      AudioEngine.click();
      return true;
    }
    if (mx > width - 479 && mx < width - 453 && my > 10 && my < 42) {
      AudioEngine.volume = min(1, round((AudioEngine.volume + 0.1) * 10) / 10);
      AudioEngine.click();
      return true;
    }
    if (mx > width - 446 && mx < width - 374 && my > 10 && my < 42) {
      AudioEngine.bgmEnabled = !AudioEngine.bgmEnabled;
      AudioEngine.click();
      return true;
    }
    if (mx > width - 368 && mx < width - 294 && my > 10 && my < 42) {
      toggleCameraPreset();
      return true;
    }
    if (mx > width - 288 && mx < width - 174 && my > 10 && my < 42) {
      AudioEngine.click();
      gameState = "PET_PANEL";
      return true;
    }
    if (mx > width - 166 && mx < width - 14 && my > 10 && my < 42) {
      AudioEngine.click();
      gameState = "WARDROBE";
      return true;
    }
  }
  return false;
}

function handleClickNavigation(mx, my) {
  if (my <= 58) return;
  if (gameState === "PLAYING") {
    let sx = (mx - width / 2) / cam.zoom;
    let sy = (my - height / 2) / cam.zoom;
    let cosA = cos(-cam.angle);
    let sinA = sin(-cam.angle);
    let wx = constrain(cam.x + sx * cosA - sy * sinA, 70, WORLD_W - 70);
    let wy = constrain(cam.y + sx * sinA + sy * cosA, 70, WORLD_H - 70);
    clickNav = { active: true, x: wx, y: wy, space: "WORLD" };
    spawnParticles(wx, wy + 12, 8, ["#ffd166", "#ff758f", "#ffffff"], { speedMax: 2.5, life: 24, shape: "star", space: "WORLD" });
  } else if (gameState === "INDOOR") {
    let ix = constrain(mx - (width / 2 - 400), 140, 660);
    let iy = constrain(my - (height / 2 - 300), 185, 485);
    clickNav = { active: true, x: ix, y: iy, space: "INDOOR" };
    spawnParticles(ix, iy + 12, 8, ["#ffd166", "#ffffff"], { speedMax: 2.5, life: 24, shape: "star", space: "INDOOR" });
  } else if (gameState === "BOSS_FIGHT") {
    let bx = constrain(mx, 60, width - 60);
    let by = constrain(my, height * 0.46, height - 60);
    clickNav = { active: true, x: bx, y: by, space: "BOSS" };
    spawnParticles(bx, by + 12, 8, ["#ffd166", "#ff758f"], { speedMax: 2.5, life: 24, shape: "star", space: "SCREEN" });
  }
}

function mousePressed() {
  AudioEngine.init();
  pressStartPos = { x: mouseX, y: mouseY, moved: false };

  if (gameState === "TITLE") {
    let btnW = 240, btnH = 52;
    let btnX = width / 2 - btnW / 2, btnY = height * 0.76;
    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      startGameFromTitle();
    }
    return;
  }

  if (handleHUDAndButtonsClick(mouseX, mouseY)) return;

  if (gameState === "PLAYING") {
    if (mouseButton === LEFT && mouseY > 58) {
      cam.isDragging = true;
      cam.dragStartX = mouseX;
      cam.dragStartY = mouseY;
      cam.camStartX = cam.x;
      cam.camStartY = cam.y;
    }
  } else if (gameState === "QUIZ") {
    let boxW = min(width * 0.88, 560), boxH = 380;
    let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

    if (activeNPC.solved) {
      if (mouseX > boxX + boxW / 2 - 80 && mouseX < boxX + boxW / 2 + 80 && mouseY > boxY + 280 && mouseY < boxY + 322) {
        AudioEngine.click();
        gameState = activeBuilding ? "INDOOR" : "PLAYING";
      }
      return;
    }

    for (let i = 0; i < activeNPC.options.length; i++) {
      let optY = boxY + 178 + i * 52;
      if (mouseX > boxX + 24 && mouseX < boxX + boxW - 24 && mouseY > optY && mouseY < optY + 40) {
        if (i === activeNPC.answer) {
          activeNPC.solved = true;
          coins += activeNPC.reward;
          score += 100;
          AudioEngine.collect();

          let relic = relics.find(r => r.id === activeNPC.relicId);
          if (relic && !relic.collected) {
            relic.collected = true;
            relicUnlockPopup = { active: true, timer: 210, relic };
            spawnParticles(width / 2, height * 0.25, 32, [relic.color, "#ffd166", "#ffffff"], { speedMax: 6, life: 55, shape: "star", space: "SCREEN" });
          }
          gameState = activeBuilding ? "INDOOR" : "PLAYING";
        } else {
          AudioEngine.hurt();
          activeNPC.story = "哎呀，這個答案好像不太對喔！再仔細想想並選選看吧！";
        }
        return;
      }
    }
  } else if (gameState === "PET_PANEL") {
    let boxW = min(width * 0.92, 680), boxH = 450;
    let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

    if (mouseX > boxX + boxW - 56 && mouseX < boxX + boxW - 20 && mouseY > boxY + 18 && mouseY < boxY + 54) {
      AudioEngine.click();
      gameState = activeBuilding ? "INDOOR" : "PLAYING";
      return;
    }

    let stageX = boxX + 20, stageY = boxY + 68, stageW = 220;
    if (mouseX > stageX + 16 && mouseX < stageX + 106 && mouseY > stageY + 266 && mouseY < stageY + 302) {
      interactWithPet("FEED");
      return;
    }
    if (mouseX > stageX + 114 && mouseX < stageX + 204 && mouseY > stageY + 266 && mouseY < stageY + 302) {
      interactWithPet("PET");
      return;
    }
    if (mouseX > stageX + 16 && mouseX < stageX + stageW - 16 && mouseY > stageY + 310 && mouseY < stageY + 346) {
      interactWithPet("SKILL");
      return;
    }

    let rightX = stageX + stageW + 16;
    let rightW = boxW - stageW - 56;
    for (let i = 0; i < petCatalog.length; i++) {
      let p = petCatalog[i];
      let itemY = stageY + 42 + i * 50;
      if (mouseX > rightX && mouseX < rightX + rightW && mouseY > itemY && mouseY < itemY + 42) {
        let owned = inventory.some(it => it.type === "pet" && it.id === p.id);
        if (owned) {
          player.pet = p.id;
          AudioEngine.petHappy();
          systemMsg = `已切換為【${p.name}】跟隨冒險！`;
        } else {
          AudioEngine.hurt();
          systemMsg = `尚未解鎖【${p.name}】，請前往 [B] 神社轉蛋抽取！`;
        }
        return;
      }
    }
  } else if (gameState === "WARDROBE") {
    let boxW = min(width * 0.92, 680), boxH = 450;
    let boxX = width / 2 - boxW / 2, boxY = height / 2 - boxH / 2;

    if (mouseX > boxX + boxW - 56 && mouseX < boxX + boxW - 20 && mouseY > boxY + 18 && mouseY < boxY + 54) {
      AudioEngine.click();
      gameState = activeBuilding ? "INDOOR" : "PLAYING";
      return;
    }
    if (mouseX > boxX + 20 && mouseX < boxX + 150 && mouseY > boxY + 18 && mouseY < boxY + 54) {
      AudioEngine.click(); shopTab = "GACHA"; return;
    }
    if (mouseX > boxX + 158 && mouseX < boxX + 308 && mouseY > boxY + 18 && mouseY < boxY + 54) {
      AudioEngine.click(); shopTab = "CLOSET"; return;
    }
    if (mouseX > boxX + 316 && mouseX < boxX + 486 && mouseY > boxY + 18 && mouseY < boxY + 54) {
      AudioEngine.click(); shopTab = "RELICS"; return;
    }

    let stageX = boxX + 20, stageY = boxY + 72, stageW = 180;
    let rightX = stageX + stageW + 16;
    let rightW = boxW - stageW - 56;

    if (shopTab === "GACHA") {
      let gBtnX = rightX + rightW / 2 - 110, gBtnY = stageY + 265;
      if (mouseX > gBtnX && mouseX < gBtnX + 220 && mouseY > gBtnY && mouseY < gBtnY + 52) {
        if (coins >= 50) {
          coins -= 50;
          AudioEngine.gacha();
          let reward = random(gachaPool);
          if (reward.type === "item" || !inventory.some(i => i.id === reward.id)) {
            inventory.push({ ...reward });
          }
          if (reward.type === "outfit") player.outfit = reward.id;
          if (reward.type === "hat") player.hat = reward.id;
          if (reward.type === "pet") player.pet = reward.id;
          systemMsg = `🎉 抽中【${reward.name}】！已自動為你穿戴！`;
        } else {
          AudioEngine.hurt();
          systemMsg = "金幣不足 50 枚！可開啟室內寶箱或撿取金幣獲得。";
        }
      }
    } else if (shopTab === "CLOSET") {
      let cols = 2;
      let cardW = (rightW - 10) / cols;
      let cardH = 44;

      for (let i = 0; i < inventory.length; i++) {
        let item = inventory[i];
        let col = i % cols;
        let row = floor(i / cols);
        let cx = rightX + col * (cardW + 10);
        let cy = stageY + 36 + row * (cardH + 8);
        if (mouseX > cx && mouseX < cx + cardW && mouseY > cy && mouseY < cy + cardH) {
          AudioEngine.click();
          if (item.type === "outfit") {
            player.outfit = item.id;
            systemMsg = `已換上造型：【${item.name}】`;
          } else if (item.type === "hat") {
            player.hat = (player.hat === item.id) ? "none" : item.id;
            systemMsg = player.hat === "none" ? "已取下頭飾" : `已戴上頭飾：【${item.name}】`;
          } else if (item.type === "pet") {
            player.pet = (player.pet === item.id) ? "none" : item.id;
            systemMsg = player.pet === "none" ? "已讓寵物休息" : `已召喚寵物：【${item.name}】`;
          } else if (item.type === "item") {
            if (item.id === "potion") {
              hp = min(maxHp, hp + 2);
              AudioEngine.heal();
              systemMsg = "飲用生命回復藥水！回復了 2 顆愛心 ♥";
            } else if (item.id === "dango") {
              speedBoostTimer = 900;
              AudioEngine.heal();
              systemMsg = "食用加速三色糰子！移動速度大幅提升 15 秒！";
            }
            inventory.splice(i, 1);
          }
          break;
        }
      }
    }
  } else if (gameState === "GAMEOVER") {
    let btnW = 240, btnH = 54;
    let btnX = width / 2 - btnW / 2, btnY = height * 0.56;
    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      triggerBossEntryHeal();
    }
  } else if (gameState === "ENDING") {
    let btnW = 230, btnH = 50;
    let btn1X = width / 2 - btnW - 16, btnY = height * 0.78;
    let btn2X = width / 2 + 16;

    if (mouseX > btn1X && mouseX < btn1X + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      AudioEngine.click();
      transition = { active: true, alpha: 0, targetState: "PLAYING" };
    } else if (mouseX > btn2X && mouseX < btn2X + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      AudioEngine.click();
      transition = { active: true, alpha: 0, targetState: "TITLE" };
    }
  }
}

function mouseDragged() {
  if (dist(mouseX, mouseY, pressStartPos.x, pressStartPos.y) > 10) {
    pressStartPos.moved = true;
  }
  if (gameState === "PLAYING" && cam.isDragging && pressStartPos.moved) {
    cam.freePanMode = true;
    clickNav.active = false;
    let dx = (mouseX - cam.dragStartX) / cam.zoom;
    let dy = (mouseY - cam.dragStartY) / cam.zoom;
    let cosA = cos(-cam.angle);
    let sinA = sin(-cam.angle);
    cam.targetX = constrain(cam.camStartX - (dx * cosA - dy * sinA), 200, WORLD_W - 200);
    cam.targetY = constrain(cam.camStartY - (dx * sinA + dy * cosA), 200, WORLD_H - 200);
  }
}

function mouseReleased() {
  cam.isDragging = false;
  if (!pressStartPos.moved && ["PLAYING", "INDOOR", "BOSS_FIGHT"].includes(gameState)) {
    handleClickNavigation(mouseX, mouseY);
  }
}

// === 19. 手機與平板多點觸控支援 (虛擬搖桿 + 互動按鈕 + 點擊地面移動) ===
function touchStarted() {
  AudioEngine.init();
  for (let t of touches) {
    if (["PLAYING", "INDOOR", "BOSS_FIGHT"].includes(gameState)) {
      if (dist(t.x, t.y, 88, height - 88) < 65 && !touchJoy.active) {
        touchJoy.active = true;
        touchJoy.touchId = t.id;
        touchJoy.dx = constrain(t.x - 88, -touchJoy.maxR, touchJoy.maxR);
        touchJoy.dy = constrain(t.y - (height - 88), -touchJoy.maxR, touchJoy.maxR);
        return false;
      }
    }
  }
  if (touches.length > 0) {
    mouseX = touches[0].x;
    mouseY = touches[0].y;
    mousePressed();
  }
  return false;
}

function touchMoved() {
  for (let t of touches) {
    if (touchJoy.active && t.id === touchJoy.touchId) {
      let rawX = t.x - 88;
      let rawY = t.y - (height - 88);
      let d = Math.hypot(rawX, rawY);
      if (d > touchJoy.maxR) {
        touchJoy.dx = (rawX / d) * touchJoy.maxR;
        touchJoy.dy = (rawY / d) * touchJoy.maxR;
      } else {
        touchJoy.dx = rawX;
        touchJoy.dy = rawY;
      }
      return false;
    }
  }
  if (touches.length > 0) {
    mouseX = touches[0].x;
    mouseY = touches[0].y;
    mouseDragged();
  }
  return false;
}

function touchEnded() {
  let stillTouchingJoy = false;
  for (let t of touches) {
    if (t.id === touchJoy.touchId) stillTouchingJoy = true;
  }
  if (!stillTouchingJoy) {
    touchJoy.active = false;
    touchJoy.touchId = null;
    touchJoy.dx = 0;
    touchJoy.dy = 0;
  }
  mouseReleased();
  return false;
}