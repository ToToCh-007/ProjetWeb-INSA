const scoreValue = document.getElementById('scoreValue');
const gameScreen = document.querySelector('.game-screen');
const gameLives = document.querySelector('.game-lives');
const gameCar = document.querySelector('.game-car');
const lanePositions = [40, 47, 54, 61.5];

let isGameOver = false;

if (gameCar) {
    let currentLane = Number(gameCar.dataset.laneIndex);
    if (!Number.isInteger(currentLane) || currentLane < 0 || currentLane >= lanePositions.length) {
        currentLane = lanePositions.length - 1;
    }

    gameCar.style.left = `${lanePositions[currentLane]}%`;

    document.addEventListener('keydown', (event) => {
        if (isGameOver) return;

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

if (scoreValue || gameScreen) {
    let score = 0;
    let displayedScore = 0;
    let scoreRate = 5;
    let previousTime = performance.now();
    let spawnTimer = 0.6;
    let hitFeedbackTimeoutId = null;
    const lifeIcons = gameLives ? Array.from(gameLives.querySelectorAll('img')) : [];
    let lives = lifeIcons.length || 4;
    const shurikens = [];

    const hasCollision = (carElement, obstacleElement) => {
        const carRect = carElement.getBoundingClientRect();
        const obsRect = obstacleElement.getBoundingClientRect();

        const carPadX = carRect.width * 0.18;
        const carPadY = carRect.height * 0.14;
        const obsPadX = obsRect.width * 0.2;
        const obsPadY = obsRect.height * 0.2;

        return (
            carRect.left + carPadX < obsRect.right - obsPadX &&
            carRect.right - carPadX > obsRect.left + obsPadX &&
            carRect.top + carPadY < obsRect.bottom - obsPadY &&
            carRect.bottom - carPadY > obsRect.top + obsPadY
        );
    };

    const showGameOver = () => {
        if (!gameScreen) return;

        const overlay = document.createElement('div');
        overlay.className = 'game-over-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = `
            <div class="game-over-box">
                <h2>Perdu !</h2>
                <p>Score final : ${displayedScore.toLocaleString('fr-FR')}</p>
                <div class="game-over-actions">
                    <button class="game-over-button" type="button" id="retryButton">Rejouer</button>
                    <a class="game-over-button" href="./index.html">Menu</a>
                </div>
            </div>
        `;
        gameScreen.appendChild(overlay);

        const retryButton = overlay.querySelector('#retryButton');
        if (retryButton) {
            retryButton.addEventListener('click', () => {
                window.location.reload();
            });
            retryButton.focus();
        }
    };

    const loseLife = () => {
        if (isGameOver) return;

        lives = Math.max(0, lives - 1);
        const lostTire = lifeIcons.pop();
        if (lostTire) {
            lostTire.remove();
        }

        if (gameLives) {
            const label = lives > 1
                ? `${lives} pneus de vie restants`
                : `${lives} pneu de vie restant`;
            gameLives.setAttribute('aria-label', label);
        }

        if (gameCar) {
            gameCar.classList.remove('is-hit');
            void gameCar.offsetWidth;
            gameCar.classList.add('is-hit');
            window.clearTimeout(hitFeedbackTimeoutId);
            hitFeedbackTimeoutId = window.setTimeout(() => {
                gameCar.classList.remove('is-hit');
            }, 600);
        }

        if (lives <= 0) {
            isGameOver = true;
            showGameOver();
        }
    };

    const spawnShuriken = (fallSpeed) => {
        if (!gameScreen) return;

        const availableLanes = lanePositions
            .map((_, index) => index)
            .filter((laneIndex) => !shurikens.some((item) => item.laneIndex === laneIndex && item.y < 140));

        const candidateLanes = availableLanes.length > 0
            ? availableLanes
            : lanePositions.map((_, index) => index);
        const laneIndex = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];

        const element = document.createElement('img');
        element.src = '../asset/shuriken.png';
        element.alt = '';
        element.className = 'game-shuriken';
        element.dataset.laneIndex = String(laneIndex);
        element.style.left = `${lanePositions[laneIndex]}%`;

        const startY = -90;
        const rotation = Math.random() * 360;
        element.style.transform = `translate(-50%, ${startY}px) rotate(${rotation}deg)`;
        gameScreen.appendChild(element);

        shurikens.push({
            element,
            laneIndex,
            y: startY,
            speed: fallSpeed,
            rotation,
            rotationSpeed: 360
        });
    };

    const updateGame = (currentTime) => {
        if (isGameOver) return;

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

        if (gameScreen) {
            const screenHeight = gameScreen.clientHeight || window.innerHeight;
            const speedProgress = (scoreRate - 5) / 45;
            const fallSpeed = Math.max(screenHeight * 0.45, 320) + Math.max(screenHeight * 0.5, 380) * speedProgress;
            const spawnInterval = 1.25 - 0.8 * speedProgress;

            spawnTimer -= elapsedSeconds;
            if (spawnTimer <= 0) {
                spawnShuriken(fallSpeed);
                spawnTimer = spawnInterval;
            }

            for (let i = shurikens.length - 1; i >= 0; i -= 1) {
                const shuriken = shurikens[i];
                shuriken.y += shuriken.speed * elapsedSeconds;
                shuriken.rotation = (shuriken.rotation + shuriken.rotationSpeed * elapsedSeconds) % 360;
                shuriken.element.style.transform = `translate(-50%, ${shuriken.y}px) rotate(${shuriken.rotation}deg)`;

                if (gameCar && hasCollision(gameCar, shuriken.element)) {
                    shuriken.element.remove();
                    shurikens.splice(i, 1);
                    loseLife();
                    if (isGameOver) return;
                    continue;
                }

                if (shuriken.y > screenHeight + 100) {
                    shuriken.element.remove();
                    shurikens.splice(i, 1);
                }
            }
        }

        window.requestAnimationFrame(updateGame);
    };

    window.requestAnimationFrame(updateGame);
}
