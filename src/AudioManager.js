/* ═══════════════════════════════════════════════════════
   AudioManager.js — Procedural Web Audio API sounds
   ═══════════════════════════════════════════════════════ */
'use strict';

GPE.AudioManager = class {
  constructor() {
    this._ctx       = null;
    this._master    = null;
    this._musicGain = null;
    this._sfxGain   = null;
    this.musicVol   = 0.35;
    this.sfxVol     = 0.6;
    this._currentTrack = null;
    this._loopTimers   = [];
    this._enabled      = false;
    this._init();
  }

  _init() {
    try {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._master    = this._ctx.createGain(); this._master.connect(this._ctx.destination);
      this._musicGain = this._ctx.createGain(); this._musicGain.gain.value = this.musicVol; this._musicGain.connect(this._master);
      this._sfxGain   = this._ctx.createGain(); this._sfxGain.gain.value   = this.sfxVol;   this._sfxGain.connect(this._master);
      this._enabled = true;
      console.log('[Audio] Web Audio API ready');
    } catch(e) {
      console.warn('[Audio] Unavailable:', e.message);
    }
  }

  resume() { if (this._ctx?.state === 'suspended') this._ctx.resume(); }
  setMusicVol(v) { this.musicVol = v; if (this._musicGain) this._musicGain.gain.value = v; }
  setSfxVol(v)   { this.sfxVol   = v; if (this._sfxGain)   this._sfxGain.gain.value   = v; }

  // ─── LOW-LEVEL TONE ──────────────────────────────────────────
  _tone(freq, type, dur, vol=0.3, freqEnd=null, dest=null) {
    if (!this._enabled) return null;
    const ctx = this._ctx, now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(dest || this._sfxGain);
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20,freqEnd), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.start(now); osc.stop(now + dur + 0.02);
    return osc;
  }

  _noise(dur, vol=0.2, freq=800, bw=2) {
    if (!this._enabled) return;
    const ctx = this._ctx, now = ctx.currentTime;
    const len = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random()*2-1;
    const src  = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = bw;
    const gain = ctx.createGain(); gain.gain.setValueAtTime(vol,now); gain.gain.exponentialRampToValueAtTime(0.0001,now+dur);
    src.connect(filt); filt.connect(gain); gain.connect(this._sfxGain);
    src.start(now);
  }

  // ─── SFX LIBRARY ─────────────────────────────────────────────
  sfx = {
    // ── Combat ──
    attack: ()      => { this._tone(220,'sawtooth',.09,.4,90); },
    attackChain2:() => { this._tone(260,'sawtooth',.09,.45,100); setTimeout(()=>this._tone(300,'sawtooth',.06,.3,120),40); },
    attackChain3:() => { this._tone(180,'sawtooth',.15,.5,70); setTimeout(()=>this._tone(340,'square',.12,.35,80),60); },
    heavy: ()       => { this._tone(100,'sawtooth',.22,.6,50); setTimeout(()=>this._noise(.15,.3,300,1),30); },
    hit:   ()       => { this._tone(320,'square',.08,.5,160); },
    hitCrit:()      => { this._tone(640,'square',.05,.55,300); setTimeout(()=>this._tone(900,'sawtooth',.1,.4,200),35); },
    hitFlesh:()     => { this._noise(.08,.4,250,1.5); },
    miss:  ()       => { this._tone(200,'sine',.06,.15,180); },
    block: ()       => { this._tone(350,'square',.1,.4,300); this._noise(.06,.2,400,3); },
    dodge: ()       => { this._tone(440,'sine',.18,.25,680); },
    death: ()       => { this._tone(180,'sawtooth',.6,.5,35); setTimeout(()=>this._noise(.4,.3,120,0.5),100); },
    enemyDeath: ()  => { this._tone(140,'square',.25,.35,45); },

    // ── Skills ──
    fireball:  () => { this._tone(200,'sawtooth',.3,.4,55); this._noise(.2,.3,600,2); },
    iceBlast:  () => { this._tone(1300,'sine',.06,.3); setTimeout(()=>this._tone(950,'triangle',.25,.25,350),55); },
    thunder:   () => { this._noise(.12,.6,3000,1); setTimeout(()=>this._noise(.2,.4,800,.5),40); },
    voidPulse: () => { this._tone(80,'sawtooth',.4,.5,30); setTimeout(()=>this._tone(1200,'sine',.08,.2),200); },
    heal:      () => { [528,660,792].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.3,.3),i*80)); },
    echoBurst: () => { [200,400,800,1600].forEach((f,i)=>setTimeout(()=>this._tone(f,'sawtooth',.3,.4,f*.1),i*60)); },
    dashStrike:() => { this._tone(400,'sine',.1,.25,700); setTimeout(()=>this._tone(220,'sawtooth',.12,.4,80),90); },
    poisonCloud:()=> { this._noise(.3,.3,250,3); setTimeout(()=>this._tone(180,'triangle',.3,.15,120),50); },

    // ── UI / World ──
    pickup:  ()  => { [880,1108,1320].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.18,.28),i*70)); },
    levelUp: ()  => { [523,659,784,1047].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.35,.38),i*90)); },
    menu:    ()  => { this._tone(680,'sine',.07,.18); },
    menuSel: ()  => { this._tone(880,'sine',.08,.22); setTimeout(()=>this._tone(1100,'sine',.06,.18),55); },
    menuBack:()  => { this._tone(440,'sine',.08,.18); setTimeout(()=>this._tone(330,'sine',.06,.12),50); },
    door:    ()  => { this._tone(440,'sine',.2,.25,220); },
    chest:   ()  => { [440,550,660,880].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.2,.3),i*60)); },
    save:    ()  => { [440,550,660].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.22,.3),i*100)); },
    error:   ()  => { this._tone(160,'square',.18,.35,130); setTimeout(()=>this._tone(130,'square',.15,.3,110),120); },
    questAccept:()=>{ [523,659].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.28,.35),i*80)); },
    questDone: ()=>{ [523,659,784,523,659,1047].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.25,.4),i*75)); },
    waypoint:  ()=>{ [880,1100,1320,1760].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.3,.3),i*80)); },
    bossRoar:  ()=>{ [60,80,100].forEach((f,i)=>{ this._tone(f,'sawtooth',.8,.3*(.9**i),f*.3); }); },
    achiev:    ()=>{ [659,784,880,1047].forEach((f,i)=>setTimeout(()=>this._tone(f,'sine',.4,.4),i*100)); },
    footstep:  ()=>{ const f=GPE.rand.int(60,90); this._tone(f,'square',.04,.07); },
    teleport:  ()=>{ this._tone(220,'sine',.15,.3,880); setTimeout(()=>this._tone(1760,'sine',.15,.25,440),120); },
    echoFuse:  ()=>{ [440,550,660,880,1100].forEach((f,i)=>setTimeout(()=>this._tone(f,'triangle',.3,.3),i*90)); },
  };

  // ─── PROCEDURAL MUSIC ENGINE ─────────────────────────────────
  stopMusic() {
    this._loopTimers.forEach(id => clearInterval(id));
    this._loopTimers = [];
    this._currentTrack = null;
  }

  playMusic(key) {
    if (this._currentTrack === key) return;
    this.stopMusic();
    this._currentTrack = key;
    if (!this._enabled) return;
    const tracks = {
      menu:    ()=>this._musicMenu(),
      forest:  ()=>this._musicForest(),
      desert:  ()=>this._musicDesert(),
      frost:   ()=>this._musicFrost(),
      nyzul:   ()=>this._musicNyzul(),
      void:    ()=>this._musicVoid(),
      battle:  ()=>this._musicBattle(),
      boss:    ()=>this._musicBoss(),
    };
    if (tracks[key]) tracks[key]();
  }

  /** Build a repeating melodic pattern. Returns an interval id. */
  _loopPattern(notes, baseHz, waveform, bpm, gainVol=0.1, dest=null) {
    if (!this._enabled) return null;
    const beatMs  = (60000 / bpm);
    const loopMs  = beatMs * notes.length;
    const gainNode = this._ctx.createGain(); gainNode.gain.value = gainVol; gainNode.connect(dest || this._musicGain);

    const play = () => {
      if (this._currentTrack === null) return;
      const now = this._ctx.currentTime;
      notes.forEach((ratio, i) => {
        if (!ratio) return;
        const freq = baseHz * ratio;
        const osc  = this._ctx.createOscillator();
        osc.type   = waveform;
        osc.frequency.value = freq;
        osc.connect(gainNode);
        const t   = now + (i * beatMs / 1000);
        const dur = (beatMs * 0.88) / 1000;
        osc.start(t); osc.stop(t + dur);
      });
    };
    play();
    const id = setInterval(play, loopMs);
    this._loopTimers.push(id);
    return id;
  }

  _musicMenu() {
    this._loopPattern([1,0,1.25,0,1.5,0,1.25,1,0,1,1.5,0,2,0,1.5,1.25], 264, 'sine', 58, .12);
    this._loopPattern([1,0,0,0,0.75,0,0,0,1,0,0,0,0.5,0,0,0],            66,  'sine', 58, .06);
  }

  _musicForest() {
    this._loopPattern([1,1.25,1.5,1.25,1,0,0.75,1,1.25,1.5,2,1.5,1.25,1,0,0.75], 220, 'triangle', 60, .11);
    this._loopPattern([1,0,0,0,0.75,0,0,0,1,0,0,0,0.5,0,0,0],                     55,  'sine',     60, .08);
    this._loopPattern([0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1],                          110, 'triangle', 60, .04);
  }

  _musicDesert() {
    this._loopPattern([1,0,0,1.25,0,1.5,0,0,1.25,0,1,0,0.75,0,1,0],   180, 'sawtooth', 78, .09);
    this._loopPattern([1,0,0,0,1,0,0,0,0.75,0,0,0,1,0,0,0],             45, 'sine',     78, .07);
  }

  _musicFrost() {
    this._loopPattern([1,1.5,0,2,1.5,1,0,1.25,1,1.5,2,1.5,1.25,1,0,1], 196, 'sine',     50, .10);
    this._loopPattern([1,0,0,0,0.75,0,0,0,0.5,0,0,0,0.75,0,0,0],         49, 'triangle', 50, .06);
  }

  _musicNyzul() {
    this._loopPattern([1,0.8,1.2,0,0.9,1.4,0,1.2,0.8,1,0,1.3,0.9,0,1.1,0.8], 165, 'triangle', 68, .10);
    this._loopPattern([1,0,1,0,0.8,0,1,0,0.6,0,1,0,0.8,0,0.6,0],               41, 'sine',     68, .07);
  }

  _musicVoid() {
    this._loopPattern([1,0,0.7,0,1.4,0,0.6,0,1.2,0,0.8,0,0.5,0,1,0],   120, 'sawtooth', 44, .09);
    this._loopPattern([1,0,0,0.7,0,0,1.4,0,0,0.6,0,0,0.8,0,0,0.5],      30,  'sawtooth', 44, .08);
    this._loopPattern([0,0,1,0,0,1,0,0,0,1,0,0,0,1,0,0],                 60,  'square',   44, .04);
  }

  _musicBattle() {
    this._loopPattern([1,1.2,1,0.8,1.2,1.5,1.2,1,0.8,1,1.4,1.2,1,0.8,1.2,1.5], 174, 'square',   108, .09);
    this._loopPattern([1,0,1,0,0.8,0,1,0,0.75,0,1,0,0.8,0,0.75,0],               43,  'sawtooth', 108, .08);
    this._loopPattern([1,1,0,1,0,1,1,0,1,1,0,1,0,1,1,0],                         174, 'square',   108, .05);
  }

  _musicBoss() {
    this._loopPattern([1,0,0.8,0,1.2,0,0.7,1.5,0,1,0.6,0,1.4,0,0.8,0], 110, 'sawtooth', 128, .10);
    this._loopPattern([1,1,0,1,0,0,1,0,1,1,0,0,1,0,1,0],                 27,  'square',   128, .08);
    this._loopPattern([0,0,1,0,0,1,0,0,1,0,0,0,1,0,0,1],                 55,  'sawtooth', 128, .06);
  }
};

GPE.audio = new GPE.AudioManager();
