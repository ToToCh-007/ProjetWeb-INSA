const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const menuMusic = document.getElementById('menuMusic');
const menuActions = document.getElementById('menuActions');
const rulesPanel = document.querySelector('.rules-panel');
const closeRules = document.getElementById('closeRules');
const volumeToggle = document.getElementById('volumeToggle');
const volumeToggleIcon = volumeToggle ? volumeToggle.querySelector('img') : null;
const scoreValue = document.getElementById('scoreValue');
const gameCar = document.querySelector('.game-car');
const lanePositions = [29, 43, 57, 71.5];

let isMuted = localStorage.getItem('soundMuted') === 'true';

function applyVolumeState(muted) {
    if (menuMusic) {
        menuMusic.volume = 0.25;
        menuMusic.muted = muted;
    }

    if (volumeToggle && volumeToggleIcon) {
        volumeToggleIcon.src = muted ? '../asset/sonMute.png' : '../asset/sonActive.png';
        volumeToggleIcon.alt = muted ? 'Son coupé' : 'Son activé';
        volumeToggle.setAttribute('aria-label', muted ? 'Activer le son' : 'Couper le son');
        volumeToggle.setAttribute('aria-pressed', String(muted));
    }
}

applyVolumeState(isMuted);

if (volumeToggle) {
    volumeToggle.addEventListener('click', () => {
        isMuted = !isMuted;
        localStorage.setItem('soundMuted', String(isMuted));
        applyVolumeState(isMuted);
    });
}

window.addEventListener('storage', (event) => {
    if (event.key === 'soundMuted') {
        isMuted = event.newValue === 'true';
        applyVolumeState(isMuted);
    }
});

if (bouttonJouer && menuActions && flou) {
    bouttonJouer.addEventListener('click', () => {
        bouttonJouer.hidden = true;
        menuActions.hidden = false;
        flou.classList.add('sans-flou');

        if (menuMusic) {
            menuMusic.play();
        }
    });
}

if (rulesPanel && flou) {
    rulesPanel.addEventListener('toggle', () => {
        flou.classList.toggle('sans-flou', !rulesPanel.open);
    });
}

if (closeRules && rulesPanel) {
    closeRules.addEventListener('click', () => {
        rulesPanel.open = false;
        rulesPanel.querySelector('summary').focus();
    });
}

if (gameCar) {
    let currentLane = Number(gameCar.dataset.laneIndex);
    if (!Number.isInteger(currentLane) || currentLane < 0 || currentLane >= lanePositions.length) {
        currentLane = lanePositions.length - 1;
    }

    gameCar.style.left = `${lanePositions[currentLane]}%`;

    document.addEventListener('keydown', (event) => {
        const movingLeft = event.code === 'ArrowLeft';
        const movingRight = event.code === 'ArrowRight';
        if (!movingLeft && !movingRight) return;

        event.preventDefault();
        if (event.repeat) return;

        if (movingLeft) {
            currentLane = Math.max(0, currentLane - 1);
        } else {
            currentLane = Math.min(lanePositions.length - 1, currentLane + 1);
        }

        gameCar.style.left = `${lanePositions[currentLane]}%`;
    });
}

if (scoreValue) {
    let score = 0;
    let displayedScore = 0;
    let scoreRate = 5;
    let previousTime = performance.now();

    const updateScore = (currentTime) => {
        const elapsedSeconds = Math.min((currentTime - previousTime) / 1000, 0.1);
        previousTime = currentTime;
        score += scoreRate * elapsedSeconds;
        scoreRate = Math.min(scoreRate + 0.5 * elapsedSeconds, 50);
        if (displayedScore < Math.floor(score)) {
            displayedScore += 1;
            scoreValue.textContent = displayedScore.toLocaleString('fr-FR');
        }
        window.requestAnimationFrame(updateScore);
    };

    window.requestAnimationFrame(updateScore);
}
