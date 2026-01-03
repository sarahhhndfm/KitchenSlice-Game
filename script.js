// Deklarasi variabel global
let canvas, ctx;

// Audio Manager
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.muted = false;
        this.bgMusicGain = null;
        this.sfxGain = null;
        this.bgMusicOscillator = null;
        this.bgMusicInterval = null;
        this.bgMusicAudio = null; // HTML5 Audio untuk custom music
        this.customMusicPath = null; // Path ke file musik custom
        this.useCustomMusic = false;
        this.init();
        this.loadCustomMusic();
    }
    
    loadCustomMusic() {
        // Load selected music ID from localStorage
        const selectedMusicId = localStorage.getItem('selectedMusicId');
        if (selectedMusicId) {
            const selectedMusic = availableMusic.find(m => m.id === selectedMusicId);
            if (selectedMusic && selectedMusic.path) {
                this.customMusicPath = selectedMusic.path;
                this.useCustomMusic = true;
                this.initCustomMusic();
            }
        }
    }
    
    setMusicById(musicId) {
        const music = availableMusic.find(m => m.id === musicId);
        if (!music) return;
        
        if (music.path) {
            // Use custom music file
            this.setCustomMusic(music.path);
        } else {
            // Use default generated music
            this.removeCustomMusic();
        }
        
        localStorage.setItem('selectedMusicId', musicId);
    }
    
    initCustomMusic() {
        if (this.customMusicPath && this.useCustomMusic) {
            this.bgMusicAudio = new Audio(this.customMusicPath);
            this.bgMusicAudio.loop = true;
            this.bgMusicAudio.volume = 0.5;
            
            // Handle errors
            this.bgMusicAudio.onerror = () => {
                console.warn('Failed to load custom music, using default music');
                this.useCustomMusic = false;
                this.customMusicPath = null;
            };
        }
    }
    
    setCustomMusic(filePath) {
        this.customMusicPath = filePath;
        this.useCustomMusic = true;
        
        // Stop current music
        if (this.bgMusicAudio) {
            this.bgMusicAudio.pause();
            this.bgMusicAudio = null;
        }
        if (this.bgMusicInterval) {
            this.stopBackgroundMusic();
        }
        
        // Load new music
        this.initCustomMusic();
        
        // Start new music if not muted
        if (!this.muted) {
            this.startBackgroundMusic();
        }
    }
    
    removeCustomMusic() {
        this.useCustomMusic = false;
        this.customMusicPath = null;
        
        if (this.bgMusicAudio) {
            this.bgMusicAudio.pause();
            this.bgMusicAudio = null;
        }
        
        // Restart default music if not muted
        if (!this.muted) {
            this.startBackgroundMusic();
        }
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.bgMusicGain = this.audioContext.createGain();
            this.sfxGain = this.audioContext.createGain();
            this.bgMusicGain.connect(this.audioContext.destination);
            this.sfxGain.connect(this.audioContext.destination);
            this.bgMusicGain.gain.value = 0.15; // Volume background music
            this.sfxGain.gain.value = 0.3; // Volume sound effects
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    playTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.audioContext || this.muted) return;
        
        // Resume audio context jika suspended (diperlukan untuk beberapa browser)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(this.sfxGain);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playSliceSound() {
        if (!this.audioContext || this.muted) return;
        // Modern slice sound - crisp and clean
        const baseFreq = 600 + Math.random() * 400;
        
        // Main slice - short and punchy
        this.playModernTone(baseFreq, 0.06, 'square', 0.2, true);
        // Quick high pitch pop
        setTimeout(() => {
            if (!this.muted && this.audioContext) {
                this.playModernTone(baseFreq * 1.8, 0.04, 'sine', 0.15, false);
            }
        }, 15);
        // Subtle whoosh
        setTimeout(() => {
            if (!this.muted && this.audioContext) {
                this.playSweep(baseFreq * 0.8, baseFreq * 0.5, 0.08, 0.1);
            }
        }, 25);
    }

    playModernTone(frequency, duration, type = 'sine', volume = 0.2, useFilter = false) {
        if (!this.audioContext || this.muted) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        let nodeToConnect = gainNode;
        
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        
        if (useFilter) {
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 4000;
            filter.Q.value = 2;
            oscillator.connect(filter);
            filter.connect(gainNode);
            nodeToConnect = filter;
        } else {
            oscillator.connect(gainNode);
        }
        
        const now = this.audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + 0.005);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        gainNode.connect(this.sfxGain);
        
        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    playSweep(startFreq, endFreq, duration, volume = 0.15) {
        if (!this.audioContext || this.muted) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(startFreq, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(endFreq, this.audioContext.currentTime + duration);
        
        const now = this.audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.sfxGain);
        
        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    playBombSound(level = 1) {
        if (!this.audioContext || this.muted) return;
        
        // Modern explosion sound - powerful and impactful, varies by level
        const levelMultiplier = 1 + (level - 1) * 0.15; // Higher level = more intense
        
        // Deep rumble with frequency sweep
        this.playSweep(60 * levelMultiplier, 40 * levelMultiplier, 0.3, 0.4 * levelMultiplier);
        // Mid explosion burst
        setTimeout(() => {
            if (!this.muted && this.audioContext) {
                this.playSweep(150 * levelMultiplier, 80 * levelMultiplier, 0.25, 0.35 * levelMultiplier);
            }
        }, 30);
        // High crack
        setTimeout(() => {
            if (!this.muted && this.audioContext) {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                const now = this.audioContext.currentTime;
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(400 * levelMultiplier, now);
                osc.frequency.exponentialRampToValueAtTime(200 * levelMultiplier, now + 0.15);
                
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.3 * levelMultiplier, now + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
                
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.15);
            }
        }, 60);
    }

    playGoldSound() {
        // Modern coin/collect sound - sparkly and rewarding
        const arpeggio = [523.25, 659.25, 783.99, 987.77, 1318.51]; // C5, E5, G5, B5, E6
        
        arpeggio.forEach((freq, i) => {
            setTimeout(() => {
                if (!this.muted && this.audioContext) {
                    // Play with slight vibrato effect
                    const osc = this.audioContext.createOscillator();
                    const gain = this.audioContext.createGain();
                    const lfo = this.audioContext.createOscillator();
                    const lfoGain = this.audioContext.createGain();
                    
                    lfo.type = 'sine';
                    lfo.frequency.value = 5;
                    lfoGain.gain.value = freq * 0.02; // 2% vibrato
                    
                    lfo.connect(lfoGain);
                    lfoGain.connect(osc.frequency);
                    
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    
                    const now = this.audioContext.currentTime;
                    const duration = 0.12 - (i * 0.01);
                    gain.gain.setValueAtTime(0, now);
                    gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
                    
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    
                    osc.start(now);
                    lfo.start(now);
                    osc.stop(now + duration);
                    lfo.stop(now + duration);
                }
            }, i * 35);
        });
    }

    playComboSound(combo) {
        // Sound untuk combo - semakin tinggi combo, semakin epic nadanya
        const baseFreq = 400 + (combo * 30);
        // Main combo tone
        this.playTone(baseFreq, 0.15, 'sine', 0.25);
        // Higher harmony
        setTimeout(() => {
            this.playTone(baseFreq * 1.5, 0.12, 'sine', 0.2);
        }, 30);
        // Power up effect untuk combo tinggi
        if (combo >= 5) {
            setTimeout(() => {
                this.playTone(baseFreq * 2, 0.1, 'sine', 0.2);
            }, 60);
            setTimeout(() => {
                this.playTone(baseFreq * 2.5, 0.1, 'sine', 0.15);
            }, 90);
        }
        // Epic finish untuk combo sangat tinggi
        if (combo >= 10) {
            setTimeout(() => {
                this.playTone(baseFreq * 3, 0.15, 'sine', 0.2);
            }, 120);
        }
    }

    startBackgroundMusic() {
        if (this.muted) return;
        
        // Use custom music if available
        if (this.useCustomMusic && this.bgMusicAudio) {
            this.bgMusicAudio.play().catch(err => {
                console.warn('Could not play custom music:', err);
                // Fallback to default music
                this.useCustomMusic = false;
                this.startBackgroundMusic();
            });
            return;
        }
        
        // Default generated music
        if (!this.audioContext || this.bgMusicInterval) return;
        
        // Resume audio context jika suspended (diperlukan untuk beberapa browser)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        let beatIndex = 0;
        // Modern chord progression: Am - F - C - G (i - VI - III - VII)
        const chords = [
            [220, 261.63, 329.63], // Am (A, C, E)
            [174.61, 220, 261.63], // F (F, A, C)
            [261.63, 329.63, 392], // C (C, E, G)
            [196, 246.94, 293.66], // G (G, B, D)
        ];
        
        // Modern bass line
        const bassLine = [110, 130.81, 164.81, 98]; // A2, C3, E3, G2

        const playBeat = () => {
            if (this.muted || !this.audioContext) return;
            
            const chordIndex = beatIndex % chords.length;
            const chord = chords[chordIndex];
            const bassNote = bassLine[chordIndex];
            
            // Play bass note (deeper, fuller)
            this.playChordTone(bassNote, 0.25, 'sine', 0.08, 0.05);
            
            // Play chord tones with slight delay for richness
            chord.forEach((freq, i) => {
                setTimeout(() => {
                    if (!this.muted && this.audioContext) {
                        this.playChordTone(freq, 0.35, 'triangle', 0.06, 0.02);
                    }
                }, i * 30);
            });
            
            beatIndex++;
        };

        // Play first beat immediately
        playBeat();
        
        // Then play every 500ms for modern tempo
        this.bgMusicInterval = setInterval(playBeat, 500);
    }

    playChordTone(frequency, duration, type = 'sine', volume = 0.1, attack = 0.01) {
        if (!this.audioContext || this.muted) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();
        
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        
        // Low-pass filter for warmer sound
        filter.type = 'lowpass';
        filter.frequency.value = 3000;
        filter.Q.value = 1;
        
        // ADSR envelope for modern sound
        const now = this.audioContext.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + attack); // Attack
        gainNode.gain.linearRampToValueAtTime(volume * 0.8, now + attack + 0.05); // Decay
        gainNode.gain.setValueAtTime(volume * 0.8, now + duration - 0.05); // Sustain
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration); // Release
        
        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.bgMusicGain);
        
        oscillator.start(now);
        oscillator.stop(now + duration);
    }

    stopBackgroundMusic() {
        // Stop custom music
        if (this.bgMusicAudio) {
            this.bgMusicAudio.pause();
            this.bgMusicAudio.currentTime = 0;
        }
        
        // Stop generated music
        if (this.bgMusicInterval) {
            clearInterval(this.bgMusicInterval);
            this.bgMusicInterval = null;
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        
        if (this.muted) {
            this.stopBackgroundMusic();
            if (this.bgMusicAudio) {
                this.bgMusicAudio.volume = 0;
            }
        } else {
            if (this.bgMusicAudio) {
                this.bgMusicAudio.volume = 0.5;
            }
            this.startBackgroundMusic();
        }
        return this.muted;
    }
}

// Konfigurasi musik yang tersedia (developer menambahkan file musik di sini)
const availableMusic = [
    { id: 'default', name: 'Musik Default (Generated)', path: null }, // null = use generated music
    { id: 'music1', name: 'Sorai - Nadin Amizah', path: 'assets/music1.mp3' },
    { id: 'music2', name: 'Duka - Last Child', path: 'assets/music2.mp3' },
    { id: 'music3', name: 'Ngapain Repot', path: 'assets/music3.mp3' },
    // Tambahkan lebih banyak musik di sini:
    // { id: 'music4', name: 'Musik TikTok 4', path: 'assets/music4.mp3' },
];

// Inisialisasi Audio Manager
const audioManager = new AudioManager();

// Daily Challenge System
function getDailyChallenge() {
    const today = new Date().toDateString();
    const saved = localStorage.getItem('dailyChallenge');
    
    if (saved) {
        const challenge = JSON.parse(saved);
        if (challenge.date === today) {
            return challenge;
        }
    }
    
    // Generate new daily challenge
    const challenges = [
        { type: 'score', target: 1000, reward: 200, description: '🎯 Dapatkan 1000 poin dalam satu permainan' },
        { type: 'score', target: 2000, reward: 400, description: '🎯 Dapatkan 2000 poin dalam satu permainan' },
        { type: 'combo', target: 10, reward: 300, description: '🔥 Capai combo tertinggi 10 kali' },
        { type: 'level', target: 3, reward: 250, description: '⭐ Capai level 3 dalam satu permainan' },
        { type: 'missed', target: 5, reward: 150, description: '🎪 Jangan lewatkan lebih dari 5 item (max missed: 5)' },
        { type: 'survive', target: 60, reward: 350, description: '⏱️ Bertahan bermain selama 60 detik' }
    ];
    
    const challenge = challenges[Math.floor(Math.random() * challenges.length)];
    challenge.date = today;
    challenge.completed = false;
    challenge.progress = 0;
    
    localStorage.setItem('dailyChallenge', JSON.stringify(challenge));
    return challenge;
}

function updateDailyChallenge() {
    const challenge = getDailyChallenge();
    if (challenge.completed) return challenge;
    
    let progress = 0;
    switch (challenge.type) {
        case 'score':
            progress = gameState.score;
            break;
        case 'combo':
            progress = gameState.maxCombo;
            break;
        case 'level':
            progress = gameState.level;
            break;
        case 'missed':
            progress = 10 - gameState.missed; // Inverted
            break;
        case 'survive':
            progress = Math.floor((Date.now() - gameState.startTime) / 1000);
            break;
    }
    
    challenge.progress = progress;
    
    if (progress >= challenge.target) {
        challenge.completed = true;
        playerPoints += challenge.reward;
        savePlayerData();
        showChallengeComplete(challenge);
    }
    
    localStorage.setItem('dailyChallenge', JSON.stringify(challenge));
    return challenge;
}

function showChallengeComplete(challenge) {
    // Show notification
    const feedback = document.getElementById('themeFeedback');
    if (feedback) {
        feedback.textContent = `🎉 Daily Challenge Complete! +${challenge.reward} poin!`;
        feedback.classList.remove('error', 'success');
        feedback.classList.add('success');
        setTimeout(() => {
            feedback.textContent = '';
            feedback.classList.remove('success');
        }, 5000);
    }
    updateDailyChallengeUI();
}

function updateDailyChallengeUI() {
    const challenge = getDailyChallenge();
    const descEl = document.getElementById('challengeDescription');
    const progressFillEl = document.getElementById('challengeProgressFill');
    const progressTextEl = document.getElementById('challengeProgressText');
    const rewardEl = document.getElementById('challengeReward');
    
    if (!descEl || !progressFillEl || !progressTextEl || !rewardEl) return;
    
    descEl.textContent = challenge.description;
    rewardEl.textContent = challenge.reward;
    
    let progress = 0;
    let target = challenge.target;
    
    switch (challenge.type) {
        case 'score':
            progress = gameState.running ? gameState.score : 0;
            break;
        case 'combo':
            progress = gameState.running ? gameState.maxCombo : 0;
            break;
        case 'level':
            progress = gameState.running ? gameState.level : 0;
            break;
        case 'missed':
            progress = gameState.running ? Math.max(0, 10 - gameState.missed) : 0;
            target = 10;
            break;
        case 'survive':
            if (gameState.running && gameState.startTime > 0) {
                progress = Math.floor((Date.now() - gameState.startTime) / 1000);
            } else {
                progress = 0;
            }
            break;
    }
    
    const percentage = Math.min(100, (progress / target) * 100);
    progressFillEl.style.width = `${percentage}%`;
    progressTextEl.textContent = `${progress} / ${target}`;
    
    if (challenge.completed) {
        progressFillEl.style.background = 'linear-gradient(90deg, #10b981, #059669)';
        descEl.textContent = '✅ Challenge selesai! Kembali besok untuk challenge baru.';
    } else {
        progressFillEl.style.background = 'linear-gradient(90deg, #3b82f6, #8b5cf6)';
    }
}

// Inisialisasi state game
let gameState = {
    running: false,
    paused: false,
    score: 0,
    combo: 0,
    maxCombo: 0, // Track highest combo
    missed: 0,
    knifeHits: 0,
    level: 1,
    items: [],
    particles: [],
    slices: [],
    powerUps: [],
    lastSliceTime: 0,
    slowMotion: false,
    slowMotionTime: 0,
    doublePoints: false,
    doublePointsTime: 0,
    shield: false,
    shieldTime: 0,
    speedBoost: false,
    speedBoostTime: 0,
    freeze: false,
    freezeTime: 0,
    currentThemeId: 'default',
    animationId: null,
    lastX: 0,
    lastY: 0,
    isSlicing: false,
    customCursor: null,
    startTime: 0
};

let playerPoints = 0;
let unlockedThemes = { default: true };
let cachedTime = 0;
let frameCount = 0;
const cachedFont = '50px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "EmojiOne Color", "Android Emoji", Arial, sans-serif';
let cachedGradient = null;
const bgImages = {};

// Fungsi untuk mengatur ukuran canvas
function resizeCanvas() {
    if (!canvas) return;
    
    const container = document.getElementById('gameContainer');
    if (container && container.offsetWidth > 0) {
        canvas.width = container.offsetWidth;
        canvas.height = 650; // Atur tinggi canvas sesuai kebutuhan
        
        // Re-apply optimization after resize
        if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        }
    }
}

// Fungsi untuk inisialisasi game
function initGame() {
    // Inisialisasi canvas
    canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas element not found!');
        return;
    }
    
    ctx = canvas.getContext('2d');
    if (!ctx) {
        console.error('Could not get 2D context!');
        return;
    }
    
    // Preload default theme background image
    const defaultTheme = themeConfigs.default;
    if (defaultTheme.backgroundImage && !bgImages['default']) {
        const img = new Image();
        img.onload = () => {
            bgImages['default'] = img;
            // Only log if not in file:// protocol
            if (window.location.protocol !== 'file:') {
                console.log('Default background image preloaded:', defaultTheme.backgroundImage);
            }
        };
        img.onerror = () => {
            bgImages['default'] = null;
            // Silent fail for file:// protocol (CORS issue is expected)
            if (window.location.protocol !== 'file:') {
                console.warn('Failed to preload default background image:', defaultTheme.backgroundImage);
            }
        };
        img.src = defaultTheme.backgroundImage;
    }
    
    // Reset game state
    Object.assign(gameState, {
    running: false,
    paused: false,
    score: 0,
    combo: 0,
    missed: 0,
        knifeHits: 0,
    level: 1,
        items: [],
    particles: [],
    slices: [],
        powerUps: [],
    lastSliceTime: 0,
    slowMotion: false,
    slowMotionTime: 0,
    doublePoints: false,
    doublePointsTime: 0,
    shield: false,
        shieldTime: 0,
        animationId: null,
        lastX: 0,
        lastY: 0,
        isSlicing: false,
        customCursor: null
    });
    
// Initialize player data
    const isFileProtocol = window.location.protocol === 'file:';
    const isGitHubPages = window.location.hostname.includes('github.io');
    playerPoints = isFileProtocol ? 0 : parseInt(localStorage.getItem('playerPoints') || '0', 10);
    if (isGitHubPages) {
        unlockedThemes = { default: true }; // Reset to default only for GitHub Pages
    } else {
        unlockedThemes = isFileProtocol ? { default: true } : JSON.parse(localStorage.getItem('unlockedThemes') || '{}');
    }
    // Load saved theme if exists
    const savedData = localStorage.getItem('kitchenSlice_save');
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            if (data.currentThemeId) {
                gameState.currentThemeId = data.currentThemeId;
            }
        } catch (e) {
            console.error('Error loading theme data:', e);
        }
    }
    
    // Set initial canvas size
    resizeCanvas();
    
    // Apply theme
    applyThemeCursor();
    applyThemeBackground();
    
    // Setup event listeners
    setupEventListeners();
    setupCanvasEvents();
    
    // Update UI
    updateStoreUI();
}

function updateUI() {
    const scoreEl = document.getElementById('score');
    const comboEl = document.getElementById('combo');
    const levelEl = document.getElementById('level');
    const missedEl = document.getElementById('missed');
    const knifeHitsEl = document.getElementById('knifeHits');
    const healthBar = document.getElementById('healthBar');
    
    if (scoreEl) scoreEl.textContent = gameState.score;
    if (comboEl) comboEl.textContent = gameState.combo;
    if (levelEl) levelEl.textContent = gameState.level;
    if (missedEl) missedEl.textContent = gameState.missed;
    if (knifeHitsEl) knifeHitsEl.textContent = gameState.knifeHits;
    
    if (healthBar) {
        const healthPercent = ((3 - gameState.knifeHits) / 3) * 100;
        healthBar.style.width = healthPercent + '%';
        
        if (gameState.knifeHits === 0) {
            healthBar.style.backgroundColor = '#10b981';
        } else if (gameState.knifeHits === 1) {
            healthBar.style.backgroundColor = '#fbbf24';
        } else {
            healthBar.style.backgroundColor = '#ef4444';
        }
    }
}

function updateDangerousItemInstructions() {
    const theme = getCurrentTheme();
    const dangerousItem = theme.dangerous;
    
    const dangerousItemIcon = document.getElementById('dangerousItemIcon');
    const dangerousItemText = document.getElementById('dangerousItemText');
    
    if (dangerousItemIcon && dangerousItemText) {
        dangerousItemIcon.textContent = dangerousItem.emoji;
        dangerousItemText.textContent = `HINDARI ${dangerousItem.name.toUpperCase()}! Terkena 3 kali = Game Over`;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Music selection functionality
    const musicSelect = document.getElementById('musicSelect');
    
    if (musicSelect) {
        // Populate music select options
        availableMusic.forEach(music => {
            const option = document.createElement('option');
            option.value = music.id;
            option.textContent = music.name;
            musicSelect.appendChild(option);
        });
        
        // Load saved selection
        const savedMusicId = localStorage.getItem('selectedMusicId') || 'default';
        musicSelect.value = savedMusicId;
        
        // Handle music selection change
        musicSelect.addEventListener('change', (e) => {
            const selectedMusicId = e.target.value;
            audioManager.setMusicById(selectedMusicId);
        });
    }
    // Start game button
    const startButton = document.getElementById('menuStartBtn');
    if (startButton) {
        startButton.addEventListener('click', startGame);
    }
    
    // Instructions button
    const instructionsButton = document.getElementById('menuInstructionsBtn');
    const instructionsModal = document.getElementById('instructionsModal');
    if (instructionsButton && instructionsModal) {
        instructionsButton.addEventListener('click', () => {
            instructionsModal.style.display = 'flex';
        });
    }
    
    // Close instructions button
    const closeInstructionsBtn = document.getElementById('closeInstructionsBtn');
    if (closeInstructionsBtn && instructionsModal) {
        closeInstructionsBtn.addEventListener('click', () => {
            instructionsModal.style.display = 'none';
        });
    }
    
    // Close modal when clicking outside
    if (instructionsModal) {
        window.addEventListener('click', (e) => {
            if (e.target === instructionsModal) {
                instructionsModal.style.display = 'none';
            }
        });
    }
    
    // Theme selection buttons
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
    e.preventDefault();
            e.stopPropagation();
            // Cari theme ID dari data-theme attribute pada tombol atau dari parent card
            const themeId = btn.getAttribute('data-theme') || 
                           btn.closest('.theme-card')?.id?.replace('theme-', '') ||
                           btn.closest('.theme-card')?.getAttribute('data-theme');
            if (themeId) {
                handleThemeAction(themeId);
            }
        });
    });
    
    // Window resize handler
    window.addEventListener('resize', () => {
        resizeCanvas();
        applyThemeBackground();
    });
    
    // Pause button
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', pauseGame);
    }
    
    // Menu button
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) {
        menuBtn.addEventListener('click', showMainMenu);
    }
    
    // Mute button
    const audioToggleBtn = document.getElementById('audioToggleBtn');
    if (audioToggleBtn) {
        audioToggleBtn.addEventListener('click', () => {
            const isMuted = audioManager.toggleMute();
            audioToggleBtn.textContent = isMuted ? '🔇' : '🔊';
            audioToggleBtn.title = isMuted ? 'Unmute Audio' : 'Mute Audio';
        });
    }
    
    // Restart button
    const restartBtn = document.getElementById('restartBtn');
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            document.getElementById('gameOver').classList.remove('show');
            startGame();
        });
    }
    
    // Back to menu button
    const backToMenuBtn = document.getElementById('backToMenuBtn');
    if (backToMenuBtn) {
        backToMenuBtn.addEventListener('click', () => {
            document.getElementById('gameOver').classList.remove('show');
            showMainMenu();
        });
    }
}

// Game functions
function startGame() {
    if (gameState.running) return;
    
    // Ensure current theme is unlocked; unlock default if not
    if (!isThemeUnlocked(gameState.currentThemeId)) {
        unlockedThemes.default = true;
        gameState.currentThemeId = 'default';
        savePlayerData();
        updateStoreUI();
    }
    
    // Reset game state
    gameState = {
        running: true,
        paused: false,
        score: 0,
        combo: 0,
        maxCombo: 0,
        missed: 0,
        knifeHits: 0,
        level: 1,
        items: [],
        particles: [],
        slices: [],
        powerUps: [],
        lastSliceTime: 0,
        slowMotion: false,
        slowMotionTime: 0,
        doublePoints: false,
        doublePointsTime: 0,
        shield: false,
        shieldTime: 0,
        currentThemeId: gameState.currentThemeId || 'default',
        animationId: null,
        lastX: 0,
        lastY: 0,
        isSlicing: false,
        customCursor: null,
        startTime: Date.now(),
        speedBoost: false,
        speedBoostTime: 0,
        freeze: false,
        freezeTime: 0
    };
    
    // Update UI
    document.getElementById('mainMenu').style.display = 'none';
    document.getElementById('gameContainer').style.display = 'block';
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) pauseBtn.style.display = 'block';
    
    // Update score displays
    const scoreEl = document.getElementById('score');
    const comboEl = document.getElementById('combo');
    if (scoreEl) scoreEl.textContent = '0';
    if (comboEl) comboEl.textContent = '0';
    
            updateUI();
            
    // Update dangerous item instructions based on current theme
    updateDangerousItemInstructions();
    
    // Resize canvas
    resizeCanvas();
    
    // Apply theme background (loads background image)
    applyThemeBackground();
    
    // Preload background image if not already loaded
    const theme = getCurrentTheme();
    if (theme.backgroundImage && (!bgImages[theme.id] || bgImages[theme.id] === 'loading')) {
        const img = new Image();
            img.onload = () => {
                bgImages[theme.id] = img;
                // Only log if not in file:// protocol
                if (window.location.protocol !== 'file:') {
                    console.log('Background image preloaded:', theme.backgroundImage);
                }
            };
            img.onerror = () => {
                bgImages[theme.id] = null;
                // Silent fail for file:// protocol (CORS issue is expected)
                if (window.location.protocol !== 'file:') {
                    console.warn('Failed to preload background image:', theme.backgroundImage);
                }
            };
        img.src = theme.backgroundImage;
    }
    
    // Start background music
    audioManager.startBackgroundMusic();
    
    // Start game loop
    gameLoop();
}

function gameLoop() {
    if (!gameState.running || gameState.paused) {
        if (gameState.running) {
            gameState.animationId = requestAnimationFrame(gameLoop);
        }
                return;
            }
            
    updateGame();
    drawGame();
    
    gameState.animationId = requestAnimationFrame(gameLoop);
}

function updateGame() {
    if (!gameState.running || gameState.paused) return;
    
    // Spawn new items - meningkatkan probabilitas untuk lebih banyak item
    if (Math.random() < 0.05 + (gameState.level * 0.02)) {
        createNewItem();
    }
    
    // Update items (freeze effect)
    const speedMultiplier = gameState.speedBoost ? 1.5 : 1.0;
    const isFrozen = gameState.freeze && (Date.now() - gameState.freezeTime) < 3000;
    
    gameState.items = gameState.items.filter(item => {
        if (!isFrozen) {
            item.y += item.speedY * speedMultiplier;
            item.rotation += 0.05;
        }
        
        // Remove if off screen (dari atas atau bawah)
        if (item.speedY > 0 && item.y > canvas.height + item.size) {
            if (!item.isDangerous) {
                gameState.missed++;
                gameState.combo = 0;
            }
            return false;
        }
        if (item.speedY < 0 && item.y < -item.size) {
            if (!item.isDangerous) {
                gameState.missed++;
                gameState.combo = 0;
            }
            return false;
        }
        
        return true;
    });
    
    // Update particles
    gameState.particles = gameState.particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.alpha -= 0.02;
        return p.alpha > 0 && p.y < canvas.height;
    });
    
    // Check game over conditions
    if (gameState.missed >= 10 || gameState.knifeHits >= 3) {
        gameOver();
    }
    
    // Update level
    const newLevel = Math.min(6, Math.floor(gameState.score / 1000) + 1);
    if (newLevel > gameState.level) {
        gameState.level = newLevel;
    }
    
    // Update power-up timers
    const now = Date.now();
    if (gameState.speedBoost && (now - gameState.speedBoostTime) > 5000) {
        gameState.speedBoost = false;
    }
    if (gameState.freeze && (now - gameState.freezeTime) > 3000) {
        gameState.freeze = false;
    }
    
    // Update daily challenge
    updateDailyChallenge();
    
            updateUI();
}

function createNewItem() {
    const theme = getCurrentTheme();
    const itemsPool = theme.items || defaultItems;
    const dangerType = theme.dangerous;
    
    const rand = Math.random();
    let itemType;
    
    if (rand < 0.03) {
        // 3% special items (Rainbow, Speed Boost, Freeze)
        const specialRand = Math.random();
        if (specialRand < 0.4) {
            itemType = rainbowItemType;
        } else if (specialRand < 0.7) {
            itemType = speedBoostItemType;
        } else {
            itemType = freezeItemType;
        }
    } else if (rand < 0.08) {
        // 5% gold item
        itemType = goldItemType;
    } else if (rand < Math.min(0.35, 0.08 + (gameState.level - 1) * 0.04)) {
        // Item berbahaya, peluang naik seiring level
        itemType = dangerType;
    } else {
        // Item biasa sesuai tema
        itemType = itemsPool[Math.floor(Math.random() * itemsPool.length)];
    }
    
    // Tentukan arah spawn: 50% dari atas, 50% dari bawah
    const fromTop = Math.random() < 0.5;
    const baseSpeed = 4 + (gameState.level * 0.8); // Meningkatkan kecepatan dasar
    
    const item = {
        x: Math.random() * (canvas.width - itemType.size),
        y: fromTop ? -itemType.size : canvas.height + itemType.size,
        speedY: fromTop ? baseSpeed : -baseSpeed,
        size: itemType.size,
        emoji: itemType.emoji,
        color: itemType.color,
        points: itemType.points,
        isDangerous: itemType.isDangerous || false,
        isGold: itemType.isGold || false,
        isRainbow: itemType.isRainbow || false,
        isSpeedBoost: itemType.isSpeedBoost || false,
        isFreeze: itemType.isFreeze || false,
        rotation: Math.random() * Math.PI * 2,
        sliced: false
    };
    
    gameState.items.push(item);
}

function drawGame() {
    if (!canvas || !ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background - always use pastel gradient
    const theme = getCurrentTheme();
    
    // Draw gradient background (biru pastel untuk semua tema)
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    const stops = theme.gradientStops || ['#E3F2FD', '#BBDEFB'];
    stops.forEach((stop, i) => {
        gradient.addColorStop(i / (stops.length - 1), stop);
    });
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw subtle pattern
    drawBackgroundPattern();
    
    // Draw items
    gameState.items.forEach(item => {
        if (item.sliced) return;
        
        ctx.save();
        ctx.translate(item.x + item.size / 2, item.y + item.size / 2);
        ctx.rotate(item.rotation);
        
        // Scale transform untuk memperbesar emoji secara visual
        const scaleFactor = 5.0; // Faktor skala untuk membuat emoji benar-benar jumbo
        ctx.scale(scaleFactor, scaleFactor);
        
        // Draw item with clear rendering - extra jumbo size for maximum visibility
        ctx.font = `${item.size * 1.2}px ${cachedFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 1.0;
        
        // Draw outline for contrast - extra thick for extra jumbo size
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
        ctx.lineWidth = 3;
        ctx.strokeText(item.emoji, 0, 0);
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 1.0)';
        ctx.lineWidth = 1.5;
        ctx.strokeText(item.emoji, 0, 0);
        
        // Draw emoji
        ctx.fillText(item.emoji, 0, 0);
        
        // Draw outline for dangerous items
        if (item.isDangerous) {
            ctx.strokeStyle = '#ff4d4d';
            ctx.lineWidth = 4;
            ctx.strokeText(item.emoji, 0, 0);
        }
        
        // Draw outline for gold items
        if (item.isGold) {
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 4;
            ctx.strokeText(item.emoji, 0, 0);
        }
        
        ctx.restore();
    });
    
    // Draw particles
    gameState.particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        
        // Add glow effect for touch trail particles (blue color)
        if (p.color === '#0ea5e9') {
            ctx.shadowColor = '#0ea5e9';
            ctx.shadowBlur = 10;
        }
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius || 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Reset shadow
        ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1.0;
    }
    
function drawBackgroundPattern() {
    if (!gameState.running || gameState.paused) return;
    
    const theme = getCurrentTheme();
    const icons = theme.icons || ['🍽️', '🔪', '🥣'];
    const patternColor = theme.patternColor || 'rgba(33, 150, 243, 0.3)';
    
        ctx.save();
    ctx.globalAlpha = 0.02; // Very subtle
    ctx.font = '40px ' + cachedFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const step = 120;
    for (let x = step / 2; x < canvas.width; x += step) {
        for (let y = step / 2; y < canvas.height; y += step) {
            const icon = icons[Math.floor(Math.random() * icons.length)];
            ctx.fillText(icon, x, y);
        }
    }
    
    ctx.restore();
}

function pauseGame() {
    if (!gameState.running) return;
    
    gameState.paused = !gameState.paused;
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
        pauseBtn.textContent = gameState.paused ? 'Resume' : 'Pause';
    }
}

function showMainMenu() {
    gameState.running = false;
    gameState.paused = false;
    
    // Cancel animation frame if exists
    if (gameState.animationId) {
        cancelAnimationFrame(gameState.animationId);
        gameState.animationId = null;
    }
    
    // Stop background music
    audioManager.stopBackgroundMusic();
    
    // Update UI
    document.getElementById('mainMenu').style.display = 'flex';
    document.getElementById('gameContainer').style.display = 'none';
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
        pauseBtn.style.display = 'none';
        pauseBtn.textContent = 'Pause';
    }
    const gameOverEl = document.getElementById('gameOver');
    if (gameOverEl) {
        gameOverEl.classList.remove('show');
    }
    
    // Update store UI
    updateStoreUI();
    
    // Update daily challenge UI
    updateDailyChallengeUI();
}

// Item dasar
const defaultItems = [
    { emoji: '🍽️', color: '#C0C0C0', points: 10, size: 280, name: 'Piring' },
    { emoji: '🥣', color: '#8B4513', points: 12, size: 290, name: 'Mangkuk' },
    { emoji: '☕', color: '#654321', points: 15, size: 275, name: 'Gelas' },
    { emoji: '🍴', color: '#C0C0C0', points: 18, size: 265, name: 'Sendok Garpu' },
    { emoji: '🥄', color: '#C0C0C0', points: 15, size: 270, name: 'Sendok' },
    { emoji: '🍯', color: '#FFD700', points: 20, size: 280, name: 'Toples' },
    { emoji: '🧂', color: '#FFFFFF', points: 8, size: 250, name: 'Garam' },
    { emoji: '🥘', color: '#8B4513', points: 25, size: 320, name: 'Panci' }
];

const cakeItems = [
    { emoji: '🍰', color: '#f2d7ee', points: 14, size: 290, name: 'Cake' },
    { emoji: '🧁', color: '#f1c40f', points: 16, size: 275, name: 'Cupcake' },
    { emoji: '🍩', color: '#f39c12', points: 18, size: 280, name: 'Donat' },
    { emoji: '🥧', color: '#e67e22', points: 20, size: 280, name: 'Pie' },
    { emoji: '🍪', color: '#d35400', points: 12, size: 265, name: 'Cookie' },
    { emoji: '🍫', color: '#8e44ad', points: 22, size: 275, name: 'Coklat' }
];

const veggieItems = [
    { emoji: '🥕', color: '#f97316', points: 14, size: 275, name: 'Wortel' },
    { emoji: '🥦', color: '#22c55e', points: 18, size: 280, name: 'Brokoli' },
    { emoji: '🌽', color: '#facc15', points: 16, size: 280, name: 'Jagung' },
    { emoji: '🍆', color: '#8b5cf6', points: 20, size: 280, name: 'Terong' },
    { emoji: '🧄', color: '#e5e7eb', points: 12, size: 260, name: 'Bawang Putih' },
    { emoji: '🧅', color: '#f97316', points: 15, size: 265, name: 'Bawang' }
];

// Gold item
const goldItemType = {
    emoji: '⭐', color: '#FFD700', points: 100, size: 340, name: 'Gold Item', isGold: true
};

// Special items
const rainbowItemType = {
    emoji: '🌈', color: '#FF6B9D', points: 200, size: 360, name: 'Rainbow Item', isRainbow: true
};

const speedBoostItemType = {
    emoji: '⚡', color: '#FFD700', points: 50, size: 320, name: 'Speed Boost', isSpeedBoost: true
};

const freezeItemType = {
    emoji: '❄️', color: '#00D4FF', points: 75, size: 330, name: 'Freeze Item', isFreeze: true
};

// Tema dan item berbahaya per tema
const themeConfigs = {
    default: {
        id: 'default',
        name: 'Tema Dapur',
        cost: 0,
        cursor: null, // Menggunakan emoji pisau sebagai cursor
        items: defaultItems,
        dangerous: { emoji: '💣', color: '#ff4d4d', points: 0, size: 300, name: 'Bom', isDangerous: true },
        background: 'linear-gradient(180deg, #E3F2FD 0%, #BBDEFB 100%)',
        gradientStops: ['#E3F2FD', '#BBDEFB'],
        patternColor: 'rgba(100, 181, 246, 0.15)',
        icons: ['🍽️', '🔪', '🥣'],
        backgroundImage: 'assets/bg-default.jpg',
        bodyBackgroundImage: 'assets/bg-default.jpg'
    },
    cake: {
        id: 'cake',
        name: 'Tema Kue',
        cost: 2500,
        cursor: null, // Menggunakan emoji garpu sebagai cursor
        items: cakeItems,
        dangerous: { emoji: '🧨', color: '#f97316', points: 0, size: 300, name: 'Petasan', isDangerous: true },
        background: 'linear-gradient(180deg, #FCE4EC 0%, #F8BBD0 100%)',
        gradientStops: ['#FCE4EC', '#F8BBD0'],
        patternColor: 'rgba(244, 114, 182, 0.15)',
        icons: ['🍰', '🧁', '🍩'],
        backgroundImage: 'assets/bg-cake.jpg',
        bodyBackgroundImage: 'assets/bg-cake.jpg'
    },
    veggie: {
        id: 'veggie',
        name: 'Tema Sayuran',
        cost: 3000,
        cursor: null, // Menggunakan emoji gunting sebagai cursor
        items: veggieItems,
        dangerous: { emoji: '🐛', color: '#16a34a', points: 0, size: 300, name: 'Hama', isDangerous: true },
        background: 'linear-gradient(180deg, #E8F5E9 0%, #C8E6C9 100%)',
        gradientStops: ['#E8F5E9', '#C8E6C9'],
        patternColor: 'rgba(76, 175, 80, 0.15)',
        icons: ['🥕', '🥦', '🌽'],
        backgroundImage: 'assets/bg-veggie.jpg',
        bodyBackgroundImage: 'assets/bg-veggie.jpg'
    }
};

function getCurrentTheme() {
    return themeConfigs[gameState.currentThemeId] || themeConfigs.default;
}

function isThemeUnlocked(themeId) {
    return !!unlockedThemes[themeId];
}

function savePlayerData() {
    const isFileProtocol = window.location.protocol === 'file:';
    if (isFileProtocol) return; // Skip saving in file:// protocol
    
    const saveData = {
        points: playerPoints,
        unlockedThemes: unlockedThemes,
        currentThemeId: gameState.currentThemeId
    };
    localStorage.setItem('kitchenSlice_save', JSON.stringify(saveData));
    localStorage.setItem('unlockedThemes', JSON.stringify(unlockedThemes));
}

function createEmojiCursor(emoji) {
    // Buat canvas kecil untuk emoji cursor
    const cursorCanvas = document.createElement('canvas');
    cursorCanvas.width = 32;
    cursorCanvas.height = 32;
    const cursorCtx = cursorCanvas.getContext('2d');
    
    // Background transparan
    cursorCtx.clearRect(0, 0, 32, 32);
    
    // Gambar emoji di tengah
    cursorCtx.font = '24px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", Arial, sans-serif';
    cursorCtx.textAlign = 'center';
    cursorCtx.textBaseline = 'middle';
    cursorCtx.fillText(emoji, 16, 16);
    
    // Convert ke data URL
    return cursorCanvas.toDataURL();
}

function applyThemeCursor() {
    const theme = getCurrentTheme();
    
    // Untuk tema default, gunakan emoji pisau sebagai cursor
    if (theme.id === 'default') {
        const knifeCursor = createEmojiCursor('🔪');
        canvas.style.cursor = `url('${knifeCursor}') 16 16, crosshair`;
    } else if (theme.id === 'cake') {
        // Untuk tema kue, gunakan emoji garpu sebagai cursor
        const forkCursor = createEmojiCursor('🍴');
        canvas.style.cursor = `url('${forkCursor}') 16 16, crosshair`;
    } else if (theme.id === 'veggie') {
        // Untuk tema sayuran, gunakan emoji gunting sebagai cursor
        const scissorsCursor = createEmojiCursor('✂️');
        canvas.style.cursor = `url('${scissorsCursor}') 16 16, crosshair`;
    } else if (theme.cursor) {
        // Untuk tema lain, cek apakah kursor tersedia, jika tidak gunakan fallback
        const cursorImg = new Image();
        cursorImg.onload = function() {
            // Set hot spot di tengah kursor untuk presisi
            canvas.style.cursor = `url('${theme.cursor}') 16 16, crosshair`;
        };
        cursorImg.onerror = function() {
            // Fallback ke kursor default jika gambar tidak ditemukan
            canvas.style.cursor = 'crosshair';
        };
        cursorImg.src = theme.cursor;
    } else {
        canvas.style.cursor = 'crosshair';
    }
}

function applyThemeBackground() {
    const theme = getCurrentTheme();
    if (theme.background) {
        canvas.style.background = theme.background;
    } else {
        canvas.style.background = 'linear-gradient(to bottom, #f9fbff 0%, #eef3fb 35%, #f9fbff 100%)';
    }

    // Load background image for theme
    if (theme.backgroundImage && !bgImages[theme.id]) {
        const img = new Image();
        bgImages[theme.id] = 'loading';
        img.onload = () => {
            bgImages[theme.id] = img;
            // Only log if not in file:// protocol to reduce console noise
            if (window.location.protocol !== 'file:') {
                console.log('Background image loaded:', theme.backgroundImage);
            }
        };
        img.onerror = () => {
            bgImages[theme.id] = null;
            // Silent fail for file:// protocol (CORS issue is expected)
            // Use console.warn instead of console.error to reduce noise
            if (window.location.protocol !== 'file:') {
                console.warn('Failed to load background image:', theme.backgroundImage, '- Using gradient fallback');
            }
        };
        img.src = theme.backgroundImage;
    }
    
    // Apply body background image based on theme
    applyBodyBackground(theme);
}

function applyBodyBackground(theme) {
    const body = document.body;
    if (!body) return;
    
    if (theme.bodyBackgroundImage) {
        // Try to load image with error handling
        const img = new Image();
        img.onload = () => {
            body.style.backgroundImage = `url('${theme.bodyBackgroundImage}')`;
            body.style.backgroundSize = 'cover';
            body.style.backgroundPosition = 'center center';
            body.style.backgroundRepeat = 'no-repeat';
            body.style.backgroundAttachment = 'fixed';
        };
        img.onerror = () => {
            // Fallback to gradient if image fails to load (CORS issue with file://)
            console.warn('Background image failed to load, using gradient fallback. Try running a local server.');
            body.style.backgroundImage = '';
            body.style.background = 'linear-gradient(180deg, #0a192f 0%, #071224 100%)';
        };
        img.src = theme.bodyBackgroundImage;
    } else {
        // Fallback to default
        body.style.background = 'linear-gradient(180deg, #0a192f 0%, #071224 100%)';
    }
}

function getThemeGradient() {
    const theme = getCurrentTheme();
    const stops = theme.gradientStops || ['#f9fbff', '#eef3fb', '#f9fbff'];
    return stops;
}

function updateStoreUI() {
    const pointsEl = document.getElementById('playerPoints');
    if (pointsEl) pointsEl.textContent = playerPoints;

    showThemeMessage('Pilih atau unlock tema untuk bermain.', 'info');

    const themeCards = [
        { id: 'default', el: document.getElementById('theme-default'), cost: 0 },
        { id: 'cake', el: document.getElementById('theme-cake'), cost: themeConfigs.cake.cost },
        { id: 'veggie', el: document.getElementById('theme-veggie'), cost: themeConfigs.veggie.cost }
    ];

    console.log('unlockedThemes:', unlockedThemes); // Debug log

    themeCards.forEach((card) => {
        if (!card.el) return;
        const statusEl = card.el.querySelector('.theme-status');
        const btn = card.el.querySelector('.theme-btn');
        const unlocked = isThemeUnlocked(card.id);
        console.log(`Theme ${card.id} unlocked:`, unlocked); // Debug log
        if (unlocked) {
            card.el.classList.remove('locked');
            if (statusEl) statusEl.textContent = 'Unlocked';
            if (btn) btn.textContent = (gameState.currentThemeId === card.id) ? 'In Use' : 'Use Theme';
    } else {
            card.el.classList.add('locked');
            if (statusEl) statusEl.textContent = `Locked`;
            if (btn) btn.textContent = `Unlock (${card.cost})`;
        }
    });
}

function handleThemeAction(themeId) {
    const theme = themeConfigs[themeId];
    if (!theme) return;

    // Jika tema sudah terbuka, langsung pilih
    if (isThemeUnlocked(themeId)) {
        gameState.currentThemeId = themeId;
        applyThemeCursor();
        applyThemeBackground();
        updateStoreUI();
        updateDangerousItemInstructions(); // Update instructions if game is running
        showThemeMessage(`Tema "${theme.name}" aktif. Selamat bermain!`, 'success');
        return;
    }
    
    // Jika tema terkunci, coba buka dengan poin
    if (playerPoints < theme.cost) {
        showThemeMessage(`Poin tidak cukup. Butuh ${theme.cost} poin.`, 'error');
                    return;
                }
    
    playerPoints -= theme.cost;
    unlockedThemes[themeId] = true;
    gameState.currentThemeId = themeId;
    savePlayerData();
    applyThemeCursor();
    applyThemeBackground();
    updateStoreUI();
    updateDangerousItemInstructions(); // Update instructions if game is running
    showThemeMessage(`Tema "${theme.name}" berhasil dibuka dan aktif!`, 'success');
}

function showThemeMessage(msg, type = 'info') {
    const feedback = document.getElementById('themeFeedback');
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.classList.remove('error', 'success');
    if (type === 'error') feedback.classList.add('error');
    if (type === 'success') feedback.classList.add('success');
}

// Load saved game data
function loadPlayerData() {
    const isFileProtocol = window.location.protocol === 'file:';
    if (isFileProtocol) return; // Skip loading in file:// protocol
    
    const savedData = localStorage.getItem('kitchenSlice_save');
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            playerPoints = data.points || 0;
            unlockedThemes = data.unlockedThemes || { default: true };
            if (data.currentThemeId) {
                gameState.currentThemeId = data.currentThemeId;
            }
        } catch (e) {
            console.error('Error loading player data:', e);
        }
    }
}

// Mouse/Touch event handlers for slicing
let isSlicing = false;
let lastSliceX = 0;
let lastSliceY = 0;

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX || (e.touches && e.touches[0].clientX) || 0) - rect.left,
        y: (e.clientY || (e.touches && e.touches[0].clientY) || 0) - rect.top
    };
}

function handleSliceStart(e) {
    if (!gameState.running || gameState.paused) return;
    e.preventDefault();
    isSlicing = true;
    const pos = getMousePos(e);
    lastSliceX = pos.x;
    lastSliceY = pos.y;
}

function handleSliceMove(e) {
    if (!isSlicing || !gameState.running || gameState.paused) return;
    e.preventDefault();
    const pos = getMousePos(e);
    
    // Add visual trail for touch devices
    if (e.touches) {
        gameState.particles.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            color: '#0ea5e9',
            alpha: 0.8,
            radius: 2 + Math.random() * 2
        });
    }
    
    checkSliceCollision(lastSliceX, lastSliceY, pos.x, pos.y);
    lastSliceX = pos.x;
    lastSliceY = pos.y;
}

function handleSliceEnd(e) {
    if (e) e.preventDefault();
    isSlicing = false;
}

// Screen shake effect
function screenShake(intensity = 0.3) {
    const gameContainer = document.getElementById('gameContainer');
    if (!gameContainer) return;
    
    const originalTransform = gameContainer.style.transform || '';
    const shakeDuration = 300;
    const shakeSteps = 10;
    let currentStep = 0;
    
    const shakeInterval = setInterval(() => {
        if (currentStep >= shakeSteps) {
            clearInterval(shakeInterval);
            gameContainer.style.transform = originalTransform;
            return;
        }
        
        const offsetX = (Math.random() - 0.5) * intensity * 20;
        const offsetY = (Math.random() - 0.5) * intensity * 20;
        gameContainer.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
        
        currentStep++;
    }, shakeDuration / shakeSteps);
}

function checkSliceCollision(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.ceil(distance / 5);
    
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const checkX = x1 + dx * t;
        const checkY = y1 + dy * t;
        
        gameState.items.forEach((item, index) => {
            if (item.sliced) return;
            
            const itemCenterX = item.x + item.size / 2;
            const itemCenterY = item.y + item.size / 2;
            const dist = Math.sqrt(
                Math.pow(checkX - itemCenterX, 2) + 
                Math.pow(checkY - itemCenterY, 2)
            );
            
            // Reduce collision radius untuk akurasi yang lebih baik
            // Menggunakan 25% dari size untuk collision yang lebih presisi
            const collisionRadius = item.size * 0.25;
            if (dist < collisionRadius) {
                sliceItem(item, index);
            }
        });
    }
}

function sliceItem(item, index) {
    if (item.sliced) return;
    
    item.sliced = true;
    
    // Check if dangerous
    if (item.isDangerous) {
        // Play bomb sound with level-based variation
        audioManager.playBombSound(gameState.level);
        gameState.knifeHits++;
        
        // Screen shake effect
        screenShake(0.5);
        
        if (gameState.knifeHits >= 3) {
            gameOver();
            return;
        }
    } else {
        // Handle special items
        if (item.isRainbow) {
            // Rainbow item: big points + combo boost
            audioManager.playGoldSound();
            gameState.combo += 3; // Boost combo
            if (gameState.combo > gameState.maxCombo) {
                gameState.maxCombo = gameState.combo;
            }
            const points = item.points * gameState.combo * 2; // Double multiplier
            gameState.score += points;
            
            // Special rainbow particles
            for (let i = 0; i < 20; i++) {
                gameState.particles.push({
                    x: item.x + item.size / 2,
                    y: item.y + item.size / 2,
                    vx: (Math.random() - 0.5) * 15,
                    vy: (Math.random() - 0.5) * 15,
                    color: ['#FF6B9D', '#FFD700', '#00D4FF', '#9B59B6', '#FF1493'][Math.floor(Math.random() * 5)],
                    alpha: 1.0,
                    radius: 4 + Math.random() * 4
                });
            }
        } else if (item.isSpeedBoost) {
            // Speed boost: increase item speed temporarily
            audioManager.playGoldSound();
            gameState.speedBoost = true;
            gameState.speedBoostTime = Date.now();
            const points = item.points * gameState.combo;
            gameState.score += points;
        } else if (item.isFreeze) {
            // Freeze: stop all items temporarily
            audioManager.playGoldSound();
            gameState.freeze = true;
            gameState.freezeTime = Date.now();
            const points = item.points * gameState.combo;
            gameState.score += points;
        } else {
            // Normal item or gold item
            // Play slice sound with level-based variation
            audioManager.playSliceSound(gameState.level);
            
            // Normal item - add score
            const timeSinceLastSlice = Date.now() - gameState.lastSliceTime;
            if (timeSinceLastSlice < 500) {
                gameState.combo++;
                // Update max combo
                if (gameState.combo > gameState.maxCombo) {
                    gameState.maxCombo = gameState.combo;
                }
                // Play combo sound if combo is high
                if (gameState.combo > 3) {
                    audioManager.playComboSound(gameState.combo);
                }
    } else {
                gameState.combo = 1;
            }
            
            // Play gold sound for gold items
            if (item.isGold) {
                audioManager.playGoldSound();
            }
            
            const points = item.points * gameState.combo;
            gameState.score += points;
            
            // Add particles
            for (let i = 0; i < 8; i++) {
                gameState.particles.push({
                    x: item.x + item.size / 2,
                    y: item.y + item.size / 2,
                    vx: (Math.random() - 0.5) * 10,
                    vy: (Math.random() - 0.5) * 10,
                    color: item.color,
                    alpha: 1.0,
                    radius: 3 + Math.random() * 3
                });
            }
        }
        
        gameState.lastSliceTime = Date.now();
    }
    
    // Remove item after short delay
    setTimeout(() => {
        const idx = gameState.items.indexOf(item);
        if (idx > -1) {
            gameState.items.splice(idx, 1);
        }
    }, 100);
}

// Setup canvas event listeners
function setupCanvasEvents() {
    if (!canvas) return;
    
    canvas.addEventListener('mousedown', handleSliceStart);
    canvas.addEventListener('mousemove', handleSliceMove);
    canvas.addEventListener('mouseup', handleSliceEnd);
    canvas.addEventListener('mouseleave', handleSliceEnd);
    
    // Touch events with passive: false for better mobile performance
    canvas.addEventListener('touchstart', handleSliceStart, { passive: false });
    canvas.addEventListener('touchmove', handleSliceMove, { passive: false });
    canvas.addEventListener('touchend', handleSliceEnd, { passive: false });
}

// Fungsi untuk menangani game over
// Pesan hukuman berdasarkan performa
const punishmentMessages = [
    { minScore: 0, maxScore: 100, icon: '😢', text: 'Wah, masih perlu latihan nih!' },
    { minScore: 101, maxScore: 500, icon: '😐', text: 'Lumayan, tapi bisa lebih baik!' },
    { minScore: 501, maxScore: 1000, icon: '😊', text: 'Bagus! Tapi jangan menyerah!' },
    { minScore: 1001, maxScore: 2000, icon: '👍', text: 'Keren! Skill kamu sudah meningkat!' },
    { minScore: 2001, maxScore: 5000, icon: '🔥', text: 'Wow! Kamu benar-benar jago!' },
    { minScore: 5001, maxScore: Infinity, icon: '👑', text: 'LEGENDARY! Kamu adalah master!' }
];

function getPunishmentMessage(score) {
    for (const msg of punishmentMessages) {
        if (score >= msg.minScore && score <= msg.maxScore) {
            return msg;
        }
    }
    return punishmentMessages[0];
}

function gameOver() {
    gameState.running = false;
    
    // Add game score to player points
    playerPoints += gameState.score;
    
    // Update high score
    const highScore = Math.max(gameState.score, parseInt(localStorage.getItem('highScore') || '0'));
    localStorage.setItem('highScore', highScore.toString());
    
    // Show game over screen
    const gameOverEl = document.getElementById('gameOver');
    const finalScoreEl = document.getElementById('finalScore');
    const maxComboEl = document.getElementById('maxCombo');
    const totalMissedEl = document.getElementById('totalMissed');
    const finalLevelEl = document.getElementById('finalLevel');
    const punishmentIconEl = document.getElementById('punishmentIcon');
    const punishmentTextEl = document.getElementById('punishmentText');
    const restartBtn = document.getElementById('restartBtn');
    const cooldownTimer = document.getElementById('cooldownTimer');
    const cooldownCount = document.getElementById('cooldownCount');
    
    // Update final score
    if (finalScoreEl) finalScoreEl.textContent = gameState.score;
    
    // Update stats
    if (maxComboEl) maxComboEl.textContent = gameState.maxCombo || gameState.combo || 0;
    if (totalMissedEl) totalMissedEl.textContent = gameState.missed || 0;
    if (finalLevelEl) finalLevelEl.textContent = gameState.level || 1;
    
    // Show punishment message based on score
    const punishment = getPunishmentMessage(gameState.score);
    if (punishmentIconEl) punishmentIconEl.textContent = punishment.icon;
    if (punishmentTextEl) punishmentTextEl.textContent = punishment.text;
    
    // Disable restart button and start cooldown
    if (restartBtn) {
        restartBtn.disabled = true;
        restartBtn.style.opacity = '0.5';
        restartBtn.style.cursor = 'not-allowed';
    }
    
    // Cooldown timer (3 seconds)
    let cooldown = 3;
    if (cooldownCount) cooldownCount.textContent = cooldown;
    if (cooldownTimer) cooldownTimer.style.display = 'block';
    
    const cooldownInterval = setInterval(() => {
        cooldown--;
        if (cooldownCount) cooldownCount.textContent = cooldown;
        
        if (cooldown <= 0) {
            clearInterval(cooldownInterval);
            if (cooldownTimer) cooldownTimer.style.display = 'none';
            if (restartBtn) {
                restartBtn.disabled = false;
                restartBtn.style.opacity = '1';
                restartBtn.style.cursor = 'pointer';
            }
        }
    }, 1000);
    
    if (gameOverEl) gameOverEl.classList.add('show');
    
    // Stop background music
    audioManager.stopBackgroundMusic();
    
    // Save player data (including updated points)
    savePlayerData();
    
    // Update store UI to reflect new points
    updateStoreUI();
}

// Initialize game when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initGame();
        updateDailyChallengeUI();
    });
} else {
    // DOM already loaded
    initGame();
    updateDailyChallengeUI();
}

// Update daily challenge UI periodically
setInterval(() => {
    if (gameState.running) {
        updateDailyChallenge();
        updateDailyChallengeUI();
    }
}, 1000);