const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const menuMusic = document.getElementById('menuMusic');
const menuActions = document.getElementById('menuActions');
const rulesPanel = document.querySelector('.rules-panel');
const closeRules = document.getElementById('closeRules');
const volumeToggle = document.getElementById('volumeToggle');
const volumeToggleIcon = volumeToggle ? volumeToggle.querySelector('img') : null;
const scoreValue = document.getElementById('scoreValue');
const gameScreen = document.querySelector('.game-screen');
const gameRoad = document.querySelector('.game-road');
const gameCar = document.querySelector('.game-car');
const lanePositions = [29, 43, 57, 71.5];
const roadAspectRatio = 2044 / 1536;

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
    let tiltTimeoutId = null;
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

        const previousLane = currentLane;
        if (movingLeft) {
            currentLane = Math.max(0, currentLane - 1);
        } else {
            currentLane = Math.min(lanePositions.length - 1, currentLane + 1);
        }

        if (currentLane !== previousLane) {
            gameCar.style.left = `${lanePositions[currentLane]}%`;
            gameCar.style.setProperty('--car-tilt', movingLeft ? '-4deg' : '4deg');
            window.clearTimeout(tiltTimeoutId);
            tiltTimeoutId = window.setTimeout(() => {
                gameCar.style.setProperty('--car-tilt', '0deg');
            }, 160);
        }
    });
}

if (scoreValue || gameRoad) {
    let score = 0;
    let displayedScore = 0;
    let scoreRate = 5;
    let roadOffset = 0;
    let roadTileHeight = 0;
    let previousTime = performance.now();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateRoadMetrics = () => {
        if (!gameScreen || !gameRoad) return;
        const nextTileHeight = gameScreen.clientWidth * roadAspectRatio;
        if (nextTileHeight > 0) {
            if (roadTileHeight > 0) {
                roadOffset = (roadOffset / roadTileHeight) * nextTileHeight;
            }
            roadTileHeight = nextTileHeight;
            gameRoad.style.setProperty('--road-tile-height', `${roadTileHeight}px`);
        }
    };

    if (gameRoad) {
        updateRoadMetrics();
        window.addEventListener('resize', updateRoadMetrics);
    }

    const updateGameLoop = (currentTime) => {
        const elapsedSeconds = Math.min((currentTime - previousTime) / 1000, 0.1);
        previousTime = currentTime;

        if (scoreValue) {
            score += scoreRate * elapsedSeconds;
            scoreRate = Math.min(scoreRate + 0.5 * elapsedSeconds, 50);
            if (displayedScore < Math.floor(score)) {
                displayedScore += 1;
                scoreValue.textContent = displayedScore.toLocaleString('fr-FR');
            }
        }

        if (gameRoad && roadTileHeight > 0 && !prefersReducedMotion) {
            const viewportHeight = gameScreen ? gameScreen.clientHeight : window.innerHeight;
            const baseSpeed = Math.max(viewportHeight * 0.85, 500);
            const maxSpeed = Math.max(viewportHeight * 2.0, 1200);
            const speedProgress = (scoreRate - 5) / 45;
            const roadSpeed = baseSpeed + (maxSpeed - baseSpeed) * speedProgress;

            roadOffset = (roadOffset + roadSpeed * elapsedSeconds) % roadTileHeight;
            gameRoad.style.transform = `translate3d(0, ${roadOffset}px, 0)`;
        }

        window.requestAnimationFrame(updateGameLoop);
    };

    window.requestAnimationFrame(updateGameLoop);
}
