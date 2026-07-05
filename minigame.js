class SoundManager {
    constructor() {
        this.ctx = null;
        this.enabled = true;
    }
    
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
    
    playTick() {
        if (!this.enabled) return;
        this.init();
        
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.02);
        
        gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.02);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.02);
    }
    
    playSuccess() {
        if (!this.enabled) return;
        this.init();
        
        let now = this.ctx.currentTime;
        
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(659.25, now); // E5
        osc.frequency.setValueAtTime(880.00, now + 0.08); // A5
        
        gain.gain.setValueAtTime(0.0, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
        gain.gain.setValueAtTime(0.12, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        
        osc.start(now);
        osc.stop(now + 0.25);
    }
    
    playFail() {
        if (!this.enabled) return;
        this.init();
        
        let now = this.ctx.currentTime;
        
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(70, now + 0.25);
        
        gain.gain.setValueAtTime(0.0, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        
        osc.start(now);
        osc.stop(now + 0.25);
    }
}

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
let degrees = 0;
let time = 0;
let color = "#ff3860"; // Vermelho neon premium
let txtcolor = "#ffffff";
let bgcolor = "rgba(255, 255, 255, 0.08)";
let bgcolor2 = "#41a491"; // Alvo verde/azul
let bgcolor3 = "#00ff88"; // Cor de flash do sucesso
let key_to_press;
let g_start, g_end;
let animationFrameId;

let streak = 0;
let max_streak = 0;
let lastTickDegree = 0;

let isRoundActive = false;
let isFeedbackState = false;
let roundStartTime = 0;
let roundDuration = 0;
let currentDifficulty = 'medium';
let isPaused = false;
let pausedElapsed = 0;

const soundManager = new SoundManager();

const gameCard = document.getElementById("game-card");
const statusText = document.getElementById("status-text");
const streakVal = document.getElementById("streak");
const maxStreakVal = document.getElementById("max-streak");
const soundToggleBtn = document.getElementById("sound-toggle");
const pauseBtn = document.getElementById("pause-btn");
const difficultySelect = document.getElementById("difficulty");

function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1) + min);
}

function getRandomFloat(min, max) {
    return Math.random() * (max - min) + min;
}

function initAudio() {
    soundManager.init();
    document.removeEventListener("click", initAudio);
    document.removeEventListener("keydown", initAudio);
    document.removeEventListener("pointerdown", initAudio);
}
document.addEventListener("click", initAudio);
document.addEventListener("keydown", initAudio);
document.addEventListener("pointerdown", initAudio);

function initDraw(isFeedback) {
    ctx.clearRect(0, 0, W, H);

    // Círculo de fundo
    ctx.beginPath();
    ctx.strokeStyle = bgcolor;
    ctx.lineWidth = 20;
    ctx.arc(W / 2, H / 2, 100, 0, Math.PI * 2, false);
    ctx.stroke();

    // Zona alvo (verde/azul)
    ctx.beginPath();
    if (isFeedback) {
        ctx.strokeStyle = gameCard.classList.contains('success-glow') ? bgcolor3 : "#ff3860";
    } else {
        ctx.strokeStyle = bgcolor2;
    }
    ctx.lineWidth = 20;
    ctx.arc(W / 2, H / 2, 100, g_start - 90 * Math.PI / 180, g_end - 90 * Math.PI / 180, false);
    ctx.stroke();

    // Agulha indicadora giratória
    let radians = degrees * Math.PI / 180;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 40;
    ctx.arc(W / 2, H / 2, 90, radians - 0.1 - 90 * Math.PI / 180, radians - 90 * Math.PI / 180, false);
    ctx.stroke();

    // Texto da tecla no centro
    ctx.fillStyle = txtcolor;
    ctx.font = "bold 100px 'Share Tech Mono', monospace";
    let text_width = ctx.measureText(key_to_press).width;
    ctx.fillText(key_to_press, W / 2 - text_width / 2, H / 2 + 35);
}

function setStatus(text, type) {
    statusText.textContent = text;
    gameCard.classList.remove('success-glow', 'fail-glow');
    if (type === 'success') {
        gameCard.classList.add('success-glow');
    } else if (type === 'fail') {
        gameCard.classList.add('fail-glow');
    }
}

function correct() {
    soundManager.playSuccess();
    streak++;
    if (streak > max_streak) {
        max_streak = streak;
    }
    updateStreakDisplay();
}

function wrong() {
    soundManager.playFail();
    streak = 0;
    updateStreakDisplay();
}

function updateStreakDisplay() {
    streakVal.textContent = streak;
    maxStreakVal.textContent = max_streak;
}

function loop() {
    if (!isRoundActive) return;

    let now = performance.now();
    let elapsed = now - roundStartTime;

    if (elapsed >= roundDuration) {
        isRoundActive = false;
        isFeedbackState = true;
        setStatus('TEMPO ESGOTADO!', 'fail');
        wrong();
        initDraw(true);
        setTimeout(function() {
            isFeedbackState = false;
            startNewRound();
        }, 500);
        return;
    }

    degrees = (elapsed / roundDuration) * 360;

    // Dispara som de clique a cada 45 graus
    if (Math.floor(degrees / 45) > Math.floor(lastTickDegree / 45)) {
        soundManager.playTick();
        lastTickDegree = degrees;
    }

    initDraw(false);
    animationFrameId = requestAnimationFrame(loop);
}

function startNewRound() {
    gameCard.classList.remove('success-glow', 'fail-glow');
    if (!isFeedbackState) {
        statusText.textContent = "JOGANDO...";
    }

    degrees = 0;
    lastTickDegree = 0;

    // Alvos em radianos
    g_start = getRandomInt(20, 40) / 10;
    
    let targetSize = getRandomInt(3, 5) / 10;
    g_end = g_start + targetSize;

    key_to_press = '' + getRandomInt(1, 4);

    if (currentDifficulty === 'hard') {
        time = 6;
    } else {
        time = 12;
    }

    roundDuration = 180 * time;

    isRoundActive = true;
    roundStartTime = performance.now();

    cancelAnimationFrame(animationFrameId);
    animationFrameId = requestAnimationFrame(loop);
}

function handleInput(key_pressed) {
    if (isPaused || !isRoundActive || isFeedbackState) return;

    let valid_keys = ['1', '2', '3', '4'];
    if (!valid_keys.includes(key_pressed)) return;

    isFeedbackState = true;
    isRoundActive = false;
    cancelAnimationFrame(animationFrameId);

    // Piscar botão ativo
    const btn = document.querySelector(`.key-btn[data-key="${key_pressed}"]`);
    if (btn) {
        btn.classList.add('active');
        setTimeout(() => btn.classList.remove('active'), 150);
    }

    if (key_pressed === key_to_press) {
        let d_start = (180 / Math.PI) * g_start;
        let d_end = (180 / Math.PI) * g_end;

        if (degrees < d_start) {
            setStatus('MUITO CEDO!', 'fail');
            wrong();
        } else if (degrees > d_end) {
            setStatus('MUITO TARDE!', 'fail');
            wrong();
        } else {
            setStatus('SUCESSO!', 'success');
            correct();
        }
    } else {
        setStatus(`FALHOU: PRESSIONOU ${key_pressed}`, 'fail');
        wrong();
    }

    initDraw(true);

    setTimeout(function() {
        isFeedbackState = false;
        startNewRound();
    }, 500);
}

// Ouvinte do alternador de som
soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundManager.enabled;
    soundManager.enabled = soundEnabled;
    if (soundEnabled) {
        soundToggleBtn.classList.remove("muted");
        soundToggleBtn.innerHTML = '<span class="sound-icon">🔊</span> Som: Ligado';
        soundManager.init();
        soundManager.playTick();
    } else {
        soundToggleBtn.classList.add("muted");
        soundToggleBtn.innerHTML = '<span class="sound-icon">🔇</span> Som: Mudo';
    }
});

// Ouvinte da seleção de dificuldade
difficultySelect.addEventListener("change", (e) => {
    currentDifficulty = e.target.value;
    if (isPaused) {
        isPaused = false;
        pauseBtn.innerHTML = '<span class="pause-icon">⏸️</span> Pausar';
        pauseBtn.classList.remove("paused-active");
    }
    streak = 0;
    updateStreakDisplay();
    startNewRound();
});

// Ouvinte do teclado
document.addEventListener("keydown", function(ev) {
    let key_pressed = ev.key;
    let valid_keys = ['1', '2', '3', '4'];

    if (valid_keys.includes(key_pressed)) {
        ev.preventDefault();
        handleInput(key_pressed);
    } else if (key_pressed === ' ' || key_pressed === 'Spacebar') {
        ev.preventDefault();
        togglePause();
    }
});

// Ouvintes de toque e ponteiro para teclas virtuais
const keyButtons = document.querySelectorAll(".key-btn");
keyButtons.forEach(btn => {
    btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const key = btn.getAttribute("data-key");
        handleInput(key);
    });
});

// Ouvinte de visibilidade da aba
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        if (isRoundActive && !isPaused) {
            isRoundActive = false;
            cancelAnimationFrame(animationFrameId);
        }
    } else {
        if (!isPaused) {
            isRoundActive = false;
            isFeedbackState = false;
            startNewRound();
        }
    }
});

function togglePause() {
    if (isFeedbackState) return;
    
    isPaused = !isPaused;
    if (isPaused) {
        isRoundActive = false;
        cancelAnimationFrame(animationFrameId);
        pausedElapsed = performance.now() - roundStartTime;
        
        pauseBtn.innerHTML = '<span class="pause-icon">▶️</span> Retomar';
        pauseBtn.classList.add("paused-active");
        setStatus('PAUSADO', 'normal');
    } else {
        pauseBtn.innerHTML = '<span class="pause-icon">⏸️</span> Pausar';
        pauseBtn.classList.remove("paused-active");
        setStatus('JOGANDO...', 'normal');
        
        roundStartTime = performance.now() - pausedElapsed;
        isRoundActive = true;
        
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(loop);
    }
}

pauseBtn.addEventListener("click", togglePause);

// Inicia o jogo
updateStreakDisplay();
startNewRound();