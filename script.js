// Supabase Configuration
const SUPABASE_URL = 'https://hzyflpgnpwlheptdqhmk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6eWZscGducHdsaGVwdGRxaG1rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxMjIwMTcsImV4cCI6MjA5MDY5ODAxN30.RICEWuSRL3SunbMd07BSgpjmAmdhD7znF6IyNdwvhXI';
let supabaseClient = null;

// Initialize Supabase client
function initSupabase() {
    if (window.supabase) {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    } else {
        console.error('Supabase library not loaded');
    }
}

// Fetch global leaderboard from Supabase (Top 100)
async function fetchGlobalLeaderboard() {
    if (!supabaseClient) {
        console.error('Supabase not initialized');
        return [];
    }
    
    try {
        const { data, error } = await supabaseClient
            .from('leaderboard')
            .select('*')
            .order('score', { ascending: false })
            .limit(100);
        
        if (error) {
            console.error('Error fetching leaderboard:', error);
            return [];
        }
        
        return data || [];
    } catch (err) {
        console.error('Failed to fetch leaderboard:', err);
        return [];
    }
}

// Get or prompt for username
function getUsername() {
    let username = localStorage.getItem('67_legend_name');
    
    if (!username) {
        username = prompt('Enter your legend name for the leaderboard:');
        
        if (username && username.trim()) {
            username = username.trim();
            localStorage.setItem('67_legend_name', username);
        } else {
            return null;
        }
    }
    
    return username;
}

// Submit score to Supabase using upsert - ALWAYS sends bestCombo from localStorage, not current game score
async function submitScore() {
    if (!supabaseClient) {
        console.error('Supabase not initialized');
        alert('Error: Supabase not initialized');
        return false;
    }
    
    const bestCombo = getBestCombo();
    if (bestCombo <= 0) {
        console.log('No best combo to sync');
        return false;
    }
    
    const username = getUsername();
    if (!username) {
        console.error('No username available');
        alert('Error: No username set. Please enter your name when prompted.');
        return false;
    }
    
    console.log('SENDING TO SUPABASE - PLAYER:', username, 'BEST COMBO:', bestCombo);
    
    try {
        const { data, error } = await supabaseClient
            .from('leaderboard')
            .upsert(
                { username: username, score: bestCombo },
                { onConflict: 'username' }
            );
        
        console.log('Supabase sync result:', data, error);
        
        if (error) {
            console.error('Error submitting score:', error);
            alert('Error: ' + error.message);
            return false;
        }
        
        console.log(`Successfully synced best combo ${bestCombo} for ${username}`);
        return true;
    } catch (err) {
        console.error('Failed to submit score:', err);
        alert('Error: ' + err.message);
        return false;
    }
}

// Game State
const state = {
    expectedNext: '6', // Default: expecting '6' first
    combo67Count: 0,
    streakCount: 0,
    totalCombos: 0,
    isPlaying: true,
    isMuted: false,
    lastSyncedScore: 0
};

// Debounced score sync - syncs at milestones or on game over
async function maybeSyncScore(score, force = false) {
    const bestCombo = getBestCombo();
    const isNewBest = score > bestCombo;
    const isMilestone = score > 0 && score % 10 === 0 && score > state.lastSyncedScore;
    const shouldSync = force || isNewBest || isMilestone;
    
    if (!shouldSync) return false;
    
    // Don't sync same score twice
    if (score === state.lastSyncedScore) return false;
    
    console.log(`Auto-syncing score: ${score} (newBest: ${isNewBest}, milestone: ${isMilestone}, force: ${force})`);
    
    console.log(`Auto-sync triggered: score=${score}, force=${force}, bestCombo=${getBestCombo()}`);
    
    // Always submit the best combo from localStorage, not the current game score
    const submitted = await submitScore();
    if (submitted) {
        state.lastSyncedScore = getBestCombo(); // Track what was actually synced
        console.log(`Best combo synced successfully`);
    }
    return submitted;
}

// DOM Elements
const elements = {
    comboDisplay: document.getElementById('comboDisplay'),
    chainDisplay: document.getElementById('chainDisplay'),
    streakDisplay: document.getElementById('streakDisplay'),
    bestComboDisplay: document.getElementById('bestComboDisplay'),
    newBestText: document.getElementById('newBestText'),
    rankDisplay: document.getElementById('rankDisplay'),
    lastKeyDisplay: document.getElementById('lastKeyDisplay'),
    combo67Overlay: document.getElementById('combo67Overlay'),
    flashOverlay: document.getElementById('flashOverlay'),
    hintLeft: document.getElementById('hintLeft'),
    hintRight: document.getElementById('hintRight'),
    resetBtn: document.getElementById('resetBtn'),
    shareBtn: document.getElementById('shareBtn'),
    leaderboardToggle: document.getElementById('leaderboardToggle'),
    leaderboardPanel: document.getElementById('leaderboardPanel'),
    leaderboardList: document.getElementById('leaderboardList'),
    myBestCombo: document.getElementById('myBestCombo'),
    myGlobalRank: document.getElementById('myGlobalRank'),
    myTotalCombos: document.getElementById('myTotalCombos'),
    myCurrentTier: document.getElementById('myCurrentTier'),
    muteToggle: document.getElementById('muteToggle'),
    downloadBtn: document.getElementById('downloadBtn'),
    touchLeft: document.getElementById('touchLeft'),
    touchRight: document.getElementById('touchRight'),
    audio6: document.getElementById('audio6'),
    audio7: document.getElementById('audio7'),
    audio67: document.getElementById('audio67'),
    audioReset: document.getElementById('audioReset')
};

// Ensure audio is ready
function initAudio() {
    // Preload audio elements
    document.getElementById('audio6').load();
    document.getElementById('audio7').load();
    document.getElementById('audio67').load();
    document.getElementById('audioReset').load();
}

// LocalStorage functions for high score and total combos
function getBestCombo() {
    const stored = localStorage.getItem('67meme_bestCombo');
    return stored ? parseInt(stored, 10) : 0;
}

function setBestCombo(score) {
    localStorage.setItem('67meme_bestCombo', score.toString());
}

function getTotalCombos() {
    const stored = localStorage.getItem('67meme_totalCombos');
    return stored ? parseInt(stored, 10) : 0;
}

function addToTotalCombos(count) {
    const current = getTotalCombos();
    const newTotal = current + count;
    localStorage.setItem('67meme_totalCombos', newTotal.toString());
    return newTotal;
}

function getRankName(comboCount) {
    if (comboCount >= 100) return 'GOD OF 6-7';
    if (comboCount >= 60) return 'MASTER';
    if (comboCount >= 30) return 'PRO';
    if (comboCount >= 10) return 'AMATEUR';
    return 'NOOB';
}

function getRankClass(comboCount) {
    if (comboCount >= 100) return 'tier-god';
    if (comboCount >= 60) return 'tier-master';
    if (comboCount >= 30) return 'tier-pro';
    if (comboCount >= 10) return 'tier-amateur';
    return 'tier-noob';
}

async function calculateGlobalRank(bestCombo) {
    if (bestCombo <= 0) return '-';
    
    const leaderboard = await getLeaderboard();
    
    // Ensure leaderboard is an array before using array methods
    if (!Array.isArray(leaderboard)) {
        console.error('Leaderboard is not an array:', leaderboard);
        return '-';
    }
    
    // Check if in top 100
    const index = leaderboard.findIndex(entry => entry.score === bestCombo);
    if (index !== -1) {
        return `#${index + 1}`;
    }
    
    // Calculate rank based on how many scores are better
    const betterScores = leaderboard.filter(entry => entry.score > bestCombo).length;
    const rank = betterScores + 1;
    
    // If leaderboard has less than 100 entries, show actual position
    if (leaderboard.length < 100) {
        return `#${rank}`;
    }
    
    // Otherwise show rank with + to indicate outside top 100
    return `#${rank}+`;
}

async function updateMyStats() {
    const bestCombo = getBestCombo();
    const totalCombos = getTotalCombos();
    const rank = await calculateGlobalRank(bestCombo);
    const tierName = getRankName(bestCombo);
    const tierClass = getRankClass(bestCombo);
    
    if (elements.myBestCombo) elements.myBestCombo.textContent = bestCombo;
    if (elements.myGlobalRank) elements.myGlobalRank.textContent = rank;
    if (elements.myTotalCombos) elements.myTotalCombos.textContent = totalCombos;
    
    if (elements.myCurrentTier) {
        elements.myCurrentTier.textContent = tierName;
        elements.myCurrentTier.className = `my-stats-value ${tierClass}`;
    }
}

// Leaderboard functions - now using Supabase
async function getLeaderboard() {
    return await fetchGlobalLeaderboard();
}

function saveLeaderboard(scores) {
    // No-op: leaderboard is now server-side
}

async function checkAndAddHighScore() {
    // Always submit the best combo from localStorage
    const submitted = await submitScore();
    
    if (submitted) {
        // Refresh display
        await renderLeaderboard();
        
        // Show leaderboard panel if it's a new high score
        if (!elements.leaderboardPanel.classList.contains('show')) {
            elements.leaderboardPanel.classList.add('show');
        }
        
        return true;
    }
    
    return false;
}

async function renderLeaderboard() {
    const leaderboard = await fetchGlobalLeaderboard();
    
    if (leaderboard.length === 0) {
        elements.leaderboardList.innerHTML = '<li class="empty-leaderboard">No scores yet!</li>';
        return;
    }
    
    elements.leaderboardList.innerHTML = leaderboard.map((entry, index) => {
        const rankClass = index === 0 ? 'top-1' : index === 1 ? 'top-2' : index === 2 ? 'top-3' : '';
        const rankLabel = index === 0 ? '👑' : index < 99 ? `#${index + 1}` : '#99+';
        
        return `
            <li class="leaderboard-item" data-index="${index}">
                <span class="leaderboard-rank ${rankClass}">${rankLabel}</span>
                <span class="leaderboard-name">${entry.username || 'Unknown'}</span>
                <span class="leaderboard-score">${entry.score} combo</span>
            </li>
        `;
    }).join('');
}

// Toggle leaderboard panel
elements.leaderboardToggle.addEventListener('click', async () => {
    elements.leaderboardPanel.classList.toggle('show');
    await updateMyStats();
    if (elements.leaderboardPanel.classList.contains('show')) {
        await renderLeaderboard();
    }
});

elements.leaderboardToggle.addEventListener('touchstart', async (e) => {
    e.preventDefault();
    elements.leaderboardPanel.classList.toggle('show');
    await updateMyStats();
    if (elements.leaderboardPanel.classList.contains('show')) {
        await renderLeaderboard();
    }
});

// Check for new best combo and update display
async function checkNewBest() {
    const currentCombo = state.combo67Count;
    const bestCombo = getBestCombo();
    
    if (currentCombo > bestCombo) {
        setBestCombo(currentCombo);
        updateBestComboDisplay();
        
        // Show new best animation
        elements.bestComboDisplay.classList.add('new-best-animation');
        elements.newBestText.textContent = 'NEW BEST!';
        elements.newBestText.className = 'new-best-text';
        
        setTimeout(() => {
            elements.bestComboDisplay.classList.remove('new-best-animation');
        }, 500);
        
        // Auto-save new best to Supabase immediately
        await maybeSyncScore(currentCombo, true);
        
        return true;
    }
    return false;
}

// Update best combo display
function updateBestComboDisplay() {
    const bestCombo = getBestCombo();
    elements.bestComboDisplay.textContent = bestCombo;
}

// Audio sources for overlap playback
const audioSources = {
    '6': '6.mp3',
    '7': '7.mp3',
    '67': '67.mp3',
    'reset': 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmFgU7k9n1unEiBC13yO/eizEIHWq+8+OWT'
};

// Play audio with overlap support using new Audio()
function playAudio(source) {
    if (state.isMuted) return;
    
    const audio = new Audio(source);
    audio.volume = 0.8;
    audio.play().catch(e => {
        // Silent fail - audio might be blocked
    });
}

// Visual feedback for key press
function showKeyFeedback(key, isSix) {
    elements.lastKeyDisplay.textContent = key;
    elements.lastKeyDisplay.style.color = isSix ? '#00ffff' : '#ff00ff';
    elements.lastKeyDisplay.style.opacity = '1';
    elements.lastKeyDisplay.style.transform = 'scale(1.2)';
    
    // Flash hint
    const hint = isSix ? elements.hintLeft : elements.hintRight;
    hint.style.transform = 'scale(1.1)';
    hint.style.backgroundColor = isSix ? 'rgba(0, 255, 255, 0.3)' : 'rgba(255, 0, 255, 0.3)';
    
    setTimeout(() => {
        elements.lastKeyDisplay.style.opacity = '0.3';
        elements.lastKeyDisplay.style.transform = 'scale(1)';
        hint.style.transform = 'scale(1)';
        hint.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    }, 150);
}

// Create floating text effect
function createFloatingText(text, x, y, color) {
    const el = document.createElement('div');
    el.className = 'floating-text neon-text';
    el.textContent = text;
    el.style.color = color;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.fontSize = '3rem';
    el.style.zIndex = '25';
    el.style.textShadow = '0 0 10px ' + color + ', 0 0 15px ' + color;
    document.body.appendChild(el);
    
    setTimeout(() => el.remove(), 1000);
}

// Combo 67 Visual Effects - Trigger ONLY on successful 6-7 combo
function triggerMemeEffect() {
    // Flash background cyan/white glow
    if (elements.flashOverlay) {
        elements.flashOverlay.classList.add('flash-animation');
    }
    
    // INTENSE SCREEN SHAKE on main game container
    const gameContainer = document.body;
    if (gameContainer) {
        gameContainer.classList.add('shake');
    }
    
    // Pop the combo number
    if (elements.comboDisplay) {
        elements.comboDisplay.classList.add('combo-pop');
    }
    
    // Show 67 overlay with fade
    if (elements.combo67Overlay) {
        elements.combo67Overlay.classList.add('show');
    }
    
    // Remove animation classes after they complete
    setTimeout(() => {
        if (elements.flashOverlay) {
            elements.flashOverlay.classList.remove('flash-animation');
        }
        if (gameContainer) {
            gameContainer.classList.remove('shake');
        }
        if (elements.comboDisplay) {
            elements.comboDisplay.classList.remove('combo-pop');
        }
        if (elements.combo67Overlay) {
            elements.combo67Overlay.classList.remove('show');
        }
    }, 600);
}

// Update rank based on combo count
function updateRank() {
    const count = state.combo67Count;
    const rankEl = elements.rankDisplay;
    
    // Remove all rank classes
    rankEl.classList.remove('rank-noob', 'rank-amateur', 'rank-pro', 'rank-master', 'rank-god');
    
    // Apply new rank based on combo count
    if (count >= 100) {
        rankEl.textContent = 'GOD OF 6-7';
        rankEl.classList.add('rank-god');
    } else if (count >= 60) {
        rankEl.textContent = '6-7 Master';
        rankEl.classList.add('rank-master');
    } else if (count >= 30) {
        rankEl.textContent = 'Pro 6-7';
        rankEl.classList.add('rank-pro');
    } else if (count >= 10) {
        rankEl.textContent = 'Amateur';
        rankEl.classList.add('rank-amateur');
    } else {
        rankEl.textContent = 'Noob';
        rankEl.classList.add('rank-noob');
    }
}

// Update combo display
async function updateComboDisplay() {
    elements.comboDisplay.textContent = state.combo67Count;
    elements.chainDisplay.textContent = state.combo67Count;
    elements.streakDisplay.textContent = state.streakCount;
    
    // Check for new best
    await checkNewBest();
    
    // Sync at 10-combo milestones (but not on new best since that's already synced)
    if (state.combo67Count > 0 && state.combo67Count % 10 === 0) {
        const bestCombo = getBestCombo();
        if (state.combo67Count <= bestCombo) {
            await maybeSyncScore(state.combo67Count, false);
        }
    }
    
    // Update rank
    updateRank();
    
    // Visual scaling based on combo
    const scale = 1 + Math.min(state.combo67Count * 0.1, 0.5);
    elements.comboDisplay.style.transform = `scale(${scale})`;
    
    // Color change based on combo level
    if (state.combo67Count >= 10) {
        elements.comboDisplay.style.color = '#ff00ff'; // Magenta
        elements.comboDisplay.classList.add('rainbow-text');
    } else if (state.combo67Count >= 5) {
        elements.comboDisplay.style.color = '#ffff00'; // Yellow
        elements.comboDisplay.classList.remove('rainbow-text');
    } else if (state.combo67Count >= 3) {
        elements.comboDisplay.style.color = '#00ff00'; // Green
        elements.comboDisplay.classList.remove('rainbow-text');
    } else {
        elements.comboDisplay.style.color = '#ffffff';
        elements.comboDisplay.classList.remove('rainbow-text');
    }
}

// Reset game function
async function resetGame() {
    if (!state.isPlaying) return;
    
    // Check for high score before resetting
    const finalScore = state.combo67Count;
    if (finalScore > 0) {
        // Check for high score before resetting - force sync best combo
        await maybeSyncScore(finalScore, true);
        await checkAndAddHighScore();
    }
    
    // Reset last synced score for new game session
    state.lastSyncedScore = 0;
    
    // Play click sound
    playAudio(audioSources.reset);
    
    // Fade out animation
    elements.comboDisplay.classList.add('reset-animation');
    elements.chainDisplay.parentElement.classList.add('reset-animation');
    elements.streakDisplay.parentElement.classList.add('reset-animation');
    
    setTimeout(() => {
        // Reset state
        state.expectedNext = '6';
        state.combo67Count = 0;
        state.streakCount = 0;
        
        // Update display
        updateComboDisplay();
        
        // Remove animation classes
        elements.comboDisplay.classList.remove('reset-animation');
        elements.chainDisplay.parentElement.classList.remove('reset-animation');
        elements.streakDisplay.parentElement.classList.remove('reset-animation');
        
        // Visual feedback
        createFloatingText('RESET!', window.innerWidth / 2, window.innerHeight / 2, '#ff4444');
    }, 200);
}

// Trigger miss penalty effect - red flash and MISS! text
function triggerMiss() {
    // Red flash effect
    if (elements.flashOverlay) {
        elements.flashOverlay.classList.add('miss-flash');
        setTimeout(() => {
            elements.flashOverlay.classList.remove('miss-flash');
        }, 500);
    }
    
    // Show MISS! text
    const missEl = document.createElement('div');
    missEl.className = 'miss-text';
    missEl.textContent = 'MISS!';
    document.body.appendChild(missEl);
    
    setTimeout(() => {
        missEl.remove();
    }, 500);
}

// Handle key 6 press - STRICT SEQUENCE LOGIC with expectedNext
async function pressSix() {
    if (!state.isPlaying) return;
    
    if (state.expectedNext === '6') {
        // Correct! Now expecting 7
        state.expectedNext = '7';
        playAudio('6.mp3');
        showKeyFeedback('6', true);
        
        // Visual feedback on left side
        createFloatingText('6', window.innerWidth * 0.25, window.innerHeight * 0.5, '#00ffff');
    } else if (state.expectedNext === '7') {
        // WRONG! Player pressed 6 twice - PENALTY (Game Over)
        const finalScore = state.combo67Count;
        triggerMiss();
        state.combo67Count = 0;
        state.streakCount = 0;
        state.expectedNext = '6'; // Reset to expecting 6
        await updateComboDisplay();
        
        // Auto-save on game over and refresh leaderboard
        if (finalScore > 0) {
            await maybeSyncScore(finalScore, true);
            await renderLeaderboard(); // Fetch latest from Supabase
            await updateMyStats(); // Update my stats display
            
            // Auto-show leaderboard panel so player sees updated scores
            if (!elements.leaderboardPanel.classList.contains('show')) {
                elements.leaderboardPanel.classList.add('show');
            }
        }
    }
}

// Handle key 7 press - STRICT SEQUENCE LOGIC with expectedNext
async function pressSeven(clientX, clientY) {
    if (!state.isPlaying) return;
    
    const x = clientX || window.innerWidth * 0.75;
    const y = clientY || window.innerHeight * 0.5;
    
    if (state.expectedNext === '7') {
        // CORRECT! Completed 6-7 Combo!
        playAudio('67.mp3');
        state.combo67Count++;
        state.streakCount++;
        state.totalCombos++;
        addToTotalCombos(1);
        state.expectedNext = '6'; // Reset to expecting 6 for next combo
        
        triggerMemeEffect();
        createFloatingText('67 COMBO!', x, y - 50, '#ffff00');
        showKeyFeedback('7', false);
        
        await updateComboDisplay();
    } else if (state.expectedNext === '6') {
        // WRONG! Player pressed 7 at wrong time - PENALTY (Game Over)
        const finalScore = state.combo67Count;
        triggerMiss();
        state.combo67Count = 0;
        state.streakCount = 0;
        // Keep expectedNext as '6' (still waiting for 6)
        await updateComboDisplay();
        
        // Auto-save on game over and refresh leaderboard
        if (finalScore > 0) {
            await maybeSyncScore(finalScore, true);
            await renderLeaderboard(); // Fetch latest from Supabase
            await updateMyStats(); // Update my stats display
            
            // Auto-show leaderboard panel so player sees updated scores
            if (!elements.leaderboardPanel.classList.contains('show')) {
                elements.leaderboardPanel.classList.add('show');
            }
        }
    }
}

// Share button functionality
elements.shareBtn.addEventListener('click', () => {
    shareResult();
});

elements.shareBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    shareResult();
});

// Share function - captures MY PERFORMANCE card and copies text to clipboard
async function shareResult() {
    const rank = elements.rankDisplay.textContent;
    const tierName = elements.myCurrentTier ? elements.myCurrentTier.textContent : getRankName(getBestCombo());
    const bestCombo = getBestCombo();
    const gameUrl = window.location.href;
    
    const shareText = `I just reached ${rank} (${tierName}) with a ${bestCombo} combo in 6-7 Reflex! Can you beat me? 🔥 ${gameUrl}`;
    
    let clipboardSuccess = false;
    let imageSuccess = false;
    
    // Copy to clipboard
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareText);
            clipboardSuccess = true;
        } else {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = shareText;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);
            clipboardSuccess = successful;
        }
    } catch (err) {
        console.log('Failed to copy:', err);
    }
    
    // Capture MY PERFORMANCE card with html2canvas
    const performanceCard = document.getElementById('myPerformanceCard');
    if (performanceCard && typeof html2canvas !== 'undefined') {
        try {
            showToast('Generating image...');
            const canvas = await html2canvas(performanceCard, {
                backgroundColor: '#0a0a1a',
                scale: 2,
                useCORS: true,
                logging: false
            });
            
            // Download the image
            const link = document.createElement('a');
            link.download = '67-reflex-score.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
            imageSuccess = true;
        } catch (err) {
            console.error('Failed to capture card:', err);
        }
    } else {
        console.log('html2canvas not available or card not found');
    }
    
    // Show final confirmation alert
    if (clipboardSuccess && imageSuccess) {
        alert('Image Saved & Link Copied! Ready to share!');
    } else if (imageSuccess) {
        alert('Image Saved! (Clipboard may require HTTPS)');
    } else if (clipboardSuccess) {
        alert('Link Copied! (Image generation failed)');
    } else {
        alert('Share failed. Please try again.');
    }
}

// Toast notification
function showToast(message) {
    // Remove existing toast if any
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Create new toast
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });
    
    // Remove after 2 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// Keyboard event listeners
document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    
    if (e.key === '6') {
        e.preventDefault();
        pressSix();
    } else if (e.key === '7') {
        e.preventDefault();
        pressSeven();
    } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetGame();
    }
});

// Touch/Click event listeners
elements.touchLeft.addEventListener('touchstart', (e) => {
    e.preventDefault();
    elements.touchLeft.classList.add('active');
    pressSix();
});

elements.touchLeft.addEventListener('touchend', () => {
    elements.touchLeft.classList.remove('active');
});

elements.touchLeft.addEventListener('mousedown', () => {
    elements.touchLeft.classList.add('active');
    pressSix();
});

elements.touchLeft.addEventListener('mouseup', () => {
    elements.touchLeft.classList.remove('active');
});

elements.touchRight.addEventListener('touchstart', (e) => {
    e.preventDefault();
    elements.touchRight.classList.add('active');
    const touch = e.touches[0];
    pressSeven(touch.clientX, touch.clientY);
});

elements.touchRight.addEventListener('touchend', () => {
    elements.touchRight.classList.remove('active');
});

elements.touchRight.addEventListener('mousedown', (e) => {
    elements.touchRight.classList.add('active');
    pressSeven(e.clientX, e.clientY);
});

elements.touchRight.addEventListener('mouseup', () => {
    elements.touchRight.classList.remove('active');
});

// Reset button event listeners
elements.resetBtn.addEventListener('click', () => {
    resetGame();
});

elements.resetBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    resetGame();
});

// Mute Toggle functionality
function toggleMute() {
    state.isMuted = !state.isMuted;
    if (elements.muteToggle) {
        elements.muteToggle.textContent = state.isMuted ? '🔇' : '🔊';
        elements.muteToggle.classList.toggle('muted', state.isMuted);
    }
    showToast(state.isMuted ? 'Sound Muted' : 'Sound On');
}

if (elements.muteToggle) {
    elements.muteToggle.addEventListener('click', toggleMute);
    elements.muteToggle.addEventListener('touchstart', (e) => {
        e.preventDefault();
        toggleMute();
    });
}

// Download Achievement Card functionality
function downloadAchievementCard() {
    const combo = state.combo67Count;
    const rank = elements.rankDisplay.textContent;
    const bestCombo = getBestCombo();
    const totalCombos = getTotalCombos();
    
    // Create canvas for achievement card
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 600;
    
    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 600);
    gradient.addColorStop(0, '#0a0a0a');
    gradient.addColorStop(0.5, '#1a0a1a');
    gradient.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 800, 600);
    
    // Border
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 760, 560);
    
    // Title
    ctx.fillStyle = '#ff00ff';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 20;
    ctx.fillText('6-7 COMBO ACHIEVEMENT', 400, 80);
    
    // Current Combo
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.shadowBlur = 0;
    ctx.fillText('Current Combo:', 400, 160);
    
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 120px Arial';
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 30;
    ctx.fillText(combo.toString(), 400, 280);
    
    // Rank
    ctx.fillStyle = '#00ccff';
    ctx.font = 'bold 36px Arial';
    ctx.shadowColor = '#00ccff';
    ctx.shadowBlur = 15;
    ctx.fillText(`Rank: ${rank}`, 400, 340);
    
    // Stats
    ctx.fillStyle = '#888888';
    ctx.font = '24px Arial';
    ctx.shadowBlur = 0;
    ctx.fillText(`Best Combo: ${bestCombo} | Total 6-7: ${totalCombos}`, 400, 420);
    
    // Date
    const date = new Date().toLocaleDateString();
    ctx.fillStyle = '#666666';
    ctx.font = '18px Arial';
    ctx.fillText(`Achieved on: ${date}`, 400, 480);
    
    // Game URL
    ctx.fillStyle = '#00ff88';
    ctx.font = '20px Arial';
    ctx.fillText('6-7 Reflex Challenge', 400, 540);
    
    // Download
    const link = document.createElement('a');
    link.download = `67-combo-${combo}-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    
    showToast('Achievement Card Downloaded!');
}

if (elements.downloadBtn) {
    elements.downloadBtn.addEventListener('click', downloadAchievementCard);
    elements.downloadBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        downloadAchievementCard();
    });
}

// Prevent zoom and scroll on mobile
document.addEventListener('touchmove', (e) => {
    e.preventDefault();
}, { passive: false });

document.addEventListener('dblclick', (e) => {
    e.preventDefault();
});

// Initialize
initSupabase();
initAudio();
updateComboDisplay();
updateBestComboDisplay();
renderLeaderboard();
updateMyStats();

// Resume audio context on first interaction (browser policy)
document.addEventListener('click', () => {
    if (typeof AudioContext !== 'undefined') {
        const audioContext = new AudioContext();
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
    }
}, { once: true });
