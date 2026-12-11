const scoreValue = document.getElementById('scoreValue');
const multiplierValue = document.getElementById('multiplierValue');
const bonusTimer = document.getElementById('bonusTimer');
const speedEffect = document.getElementById('speedEffect');
const gameScreen = document.querySelector('.game-screen');
const gameLives = document.querySelector('.game-lives');
const gameCar = document.querySelector('.game-car');
const lanePositions = [40, 47, 54, 61.5];

let isGameOver = false;
let resetCarPosition = null;

if (gameCar) {
    const parsedInitialLane = Number(gameCar.dataset.laneIndex);
    const initialLane = Number.isInteger(parsedInitialLane) && parsedInitialLane >= 0 && parsedInitialLane < lanePositions.length
        ? parsedInitialLane
        : lanePositions.length - 1;
    let currentLane = initialLane;

    resetCarPosition = () => {
        currentLane = initialLane;
        gameCar.style.left = `${lanePositions[currentLane]}%`;
        gameCar.classList.remove('is-hit');
    };

    resetCarPosition();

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
    let riceSpawnTimer = 9 + Math.random() * 6;
    let hitFeedbackTimeoutId = null;
    const initialLives = gameLives ? gameLives.querySelectorAll('img').length || 4 : 4;
    let lifeIcons = gameLives ? Array.from(gameLives.querySelectorAll('img')) : [];
    let lives = initialLives;
    const shurikens = [];
    const riceBowls = [];
    const activeRiceBonuses = [];
    let sessionScores = [];

    const updateMultiplierDisplay = () => {
        const currentMultiplier = 1 + activeRiceBonuses.length;
        if (multiplierValue) {
            multiplierValue.textContent = String(currentMultiplier);
        }

        if (bonusTimer) {
            if (activeRiceBonuses.length > 0) {
                const maxRemaining = Math.ceil(Math.max(...activeRiceBonuses));
                bonusTimer.textContent = `Bonus riz : ${maxRemaining}s`;
                bonusTimer.hidden = false;
            } else {
                bonusTimer.hidden = true;
            }
        }

        if (speedEffect) {
            speedEffect.hidden = activeRiceBonuses.length === 0 || isGameOver;
        }
    };

    updateMultiplierDisplay();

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

    const saveBestScore = (finalScore) => {
        sessionScores.push(finalScore);
        sessionScores.sort((a, b) => b - a);
        sessionScores = sessionScores.slice(0, 5);
        return sessionScores;
    };

    const resetGame = (overlay) => {
        if (overlay) {
            overlay.remove();
        }

        shurikens.forEach((item) => item.element.remove());
        shurikens.length = 0;

        riceBowls.forEach((item) => item.element.remove());
        riceBowls.length = 0;

        activeRiceBonuses.length = 0;
        window.clearTimeout(hitFeedbackTimeoutId);

        score = 0;
        displayedScore = 0;
        scoreRate = 5;
        spawnTimer = 0.6;
        riceSpawnTimer = 9 + Math.random() * 6;
        lives = initialLives;
        isGameOver = false;

        if (scoreValue) {
            scoreValue.textContent = '0';
        }

        if (gameLives) {
            gameLives.innerHTML = '';
            lifeIcons = [];
            for (let i = 0; i < initialLives; i += 1) {
                const img = document.createElement('img');
                img.src = '../asset/pneu.png';
                gameLives.appendChild(img);
                lifeIcons.push(img);
            }
            gameLives.setAttribute('aria-label', `${lives} pneus de vie restants`);
        }

        if (resetCarPosition) {
            resetCarPosition();
        }

        updateMultiplierDisplay();
        previousTime = performance.now();
        window.requestAnimationFrame(updateGame);
    };

    const showGameOver = () => {
        if (!gameScreen) return;

        const bestScores = saveBestScore(displayedScore);

        const overlay = document.createElement('div');
        overlay.className = 'game-over-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        const box = document.createElement('div');
        box.className = 'game-over-box';

        const heading = document.createElement('h2');
        heading.textContent = 'Perdu !';

        const finalScoreText = document.createElement('p');
        finalScoreText.textContent = `Score final : ${displayedScore.toLocaleString('fr-FR')}`;

        const boardTitle = document.createElement('h3');
        boardTitle.className = 'score-board-title';
        boardTitle.textContent = 'Meilleurs scores';

        const table = document.createElement('table');
        table.className = 'score-table';

        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['#', 'Score'].forEach((label) => {
            const th = document.createElement('th');
            th.textContent = label;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        let highlightedCurrent = false;
        bestScores.forEach((value, index) => {
            const row = document.createElement('tr');
            if (!highlightedCurrent && value === displayedScore) {
                row.className = 'is-current';
                highlightedCurrent = true;
            }

            const rankCell = document.createElement('td');
            rankCell.textContent = String(index + 1);

            const scoreCell = document.createElement('td');
            scoreCell.textContent = value.toLocaleString('fr-FR');

            row.append(rankCell, scoreCell);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);

        const actions = document.createElement('div');
        actions.className = 'game-over-actions';

        const retryButton = document.createElement('button');
        retryButton.className = 'game-over-button';
        retryButton.type = 'button';
        retryButton.id = 'retryButton';
        retryButton.textContent = 'Rejouer';
        retryButton.addEventListener('click', () => {
            resetGame(overlay);
        });

        const menuLink = document.createElement('a');
        menuLink.className = 'game-over-button';
        menuLink.href = './index.html';
        menuLink.textContent = 'Menu';

        actions.append(retryButton, menuLink);
        box.append(heading, finalScoreText, boardTitle, table, actions);
        overlay.appendChild(box);
        gameScreen.appendChild(overlay);

        retryButton.focus();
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
            if (speedEffect) {
                speedEffect.hidden = true;
            }
            showGameOver();
        }
    };

    const spawnShuriken = (fallSpeed) => {
        if (!gameScreen) return;

        const availableLanes = lanePositions
            .map((_, index) => index)
            .filter((laneIndex) => (
                !shurikens.some((item) => item.laneIndex === laneIndex && item.y < 140) &&
                !riceBowls.some((item) => item.laneIndex === laneIndex && item.y < 160)
            ));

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

    const spawnRiceBowl = (fallSpeed) => {
        if (!gameScreen) return;

        const availableLanes = lanePositions
            .map((_, index) => index)
            .filter((laneIndex) => (
                !shurikens.some((item) => item.laneIndex === laneIndex && item.y < 180) &&
                !riceBowls.some((item) => item.laneIndex === laneIndex && item.y < 180)
            ));

        if (availableLanes.length === 0) return;

        const laneIndex = availableLanes[Math.floor(Math.random() * availableLanes.length)];
        const element = document.createElement('img');
        element.src = '../asset/riz.png';
        element.alt = '';
        element.className = 'game-rice';
        element.dataset.laneIndex = String(laneIndex);
        element.style.left = `${lanePositions[laneIndex]}%`;

        const startY = -90;
        element.style.transform = `translate(-50%, ${startY}px)`;
        gameScreen.appendChild(element);

        riceBowls.push({
            element,
            laneIndex,
            y: startY,
            speed: fallSpeed * 0.85
        });
    };

    const updateGame = (currentTime) => {
        if (isGameOver) return;

        const elapsedSeconds = Math.min((currentTime - previousTime) / 1000, 0.1);
        previousTime = currentTime;

        if (activeRiceBonuses.length > 0) {
            for (let i = activeRiceBonuses.length - 1; i >= 0; i -= 1) {
                activeRiceBonuses[i] -= elapsedSeconds;
                if (activeRiceBonuses[i] <= 0) {
                    activeRiceBonuses.splice(i, 1);
                }
            }
            updateMultiplierDisplay();
        }

        const currentMultiplier = 1 + activeRiceBonuses.length;

        if (scoreValue) {
            score += scoreRate * currentMultiplier * elapsedSeconds;
            scoreRate = Math.min(scoreRate + 0.5 * elapsedSeconds, 50);
            const nextScore = Math.floor(score);
            if (displayedScore < nextScore) {
                displayedScore = nextScore;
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

            riceSpawnTimer -= elapsedSeconds;
            if (riceSpawnTimer <= 0) {
                spawnRiceBowl(fallSpeed);
                riceSpawnTimer = 10 + Math.random() * 8;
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

            for (let i = riceBowls.length - 1; i >= 0; i -= 1) {
                const rice = riceBowls[i];
                rice.y += rice.speed * elapsedSeconds;
                rice.element.style.transform = `translate(-50%, ${rice.y}px)`;

                if (gameCar && hasCollision(gameCar, rice.element)) {
                    rice.element.remove();
                    riceBowls.splice(i, 1);
                    activeRiceBonuses.push(10);
                    updateMultiplierDisplay();
                    continue;
                }

                if (rice.y > screenHeight + 100) {
                    rice.element.remove();
                    riceBowls.splice(i, 1);
                }
            }
        }

        window.requestAnimationFrame(updateGame);
    };

    window.requestAnimationFrame(updateGame);
}
