const scoreValue = document.getElementById('scoreValue');
const multiplierValue = document.getElementById('multiplierValue');
const bonusTimer = document.getElementById('bonusTimer');
const speedEffect = document.getElementById('speedEffect');
const gameScreen = document.querySelector('.game-screen');
const gameLives = document.querySelector('.game-lives');
const gameCar = document.querySelector('.game-car');
const lanePositions = [40, 47, 54, 61.5];

const playerPseudo = (sessionStorage.getItem('playerPseudo') || 'Joueur').trim();
let isGameOver = false;
let currentLane = 0;

// Objet personnalisé + prototype pour les éléments qui tombent (shurikens et bols de riz)
function FallingObject(type, laneIndex, speed) {
    this.type = type;
    this.laneIndex = laneIndex;
    this.speed = speed;
    this.y = -90;
    this.rotation = type === 'shuriken' ? Math.random() * 360 : 0;
    this.rotationSpeed = type === 'shuriken' ? 360 : 0;
    this.element = this.createElement();
}

FallingObject.prototype.createElement = function () {
    const img = document.createElement('img');
    img.alt = '';
    img.style.left = `${lanePositions[this.laneIndex]}%`;

    if (this.type === 'shuriken') {
        img.src = '../asset/shuriken.png';
        img.className = 'game-shuriken';
    } else {
        img.src = '../asset/riz.png';
        img.className = 'game-rice';
    }

    this.applyPosition(img);
    gameScreen.appendChild(img);
    return img;
};

FallingObject.prototype.applyPosition = function (imgElement) {
    const target = imgElement || this.element;
    if (this.type === 'shuriken') {
        target.style.transform = `translate(-50%, ${this.y}px) rotate(${this.rotation}deg)`;
    } else {
        target.style.transform = `translate(-50%, ${this.y}px)`;
    }
};

FallingObject.prototype.update = function (elapsedSeconds) {
    this.y += this.speed * elapsedSeconds;
    if (this.rotationSpeed > 0) {
        this.rotation = (this.rotation + this.rotationSpeed * elapsedSeconds) % 360;
    }
    this.applyPosition();
};

FallingObject.prototype.isOffScreen = function (screenHeight) {
    return this.y > screenHeight + 100;
};

FallingObject.prototype.remove = function () {
    this.element.remove();
};

function resetCarPosition() {
    if (!gameCar) return;
    const startLane = Number(gameCar.dataset.laneIndex);
    if (Number.isInteger(startLane) && startLane >= 0 && startLane < lanePositions.length) {
        currentLane = startLane;
    } else {
        currentLane = 0;
    }
    gameCar.style.left = `${lanePositions[currentLane]}%`;
    gameCar.classList.remove('is-hit');
}

if (gameCar) {
    resetCarPosition();

    document.addEventListener('keydown', (event) => {
        if (isGameOver) return;

        if (event.code === 'ArrowLeft') {
            event.preventDefault();
            if (event.repeat) return;
            currentLane = Math.max(0, currentLane - 1);
            gameCar.style.left = `${lanePositions[currentLane]}%`;
        } else if (event.code === 'ArrowRight') {
            event.preventDefault();
            if (event.repeat) return;
            currentLane = Math.min(lanePositions.length - 1, currentLane + 1);
            gameCar.style.left = `${lanePositions[currentLane]}%`;
        }
    });
}

if (scoreValue || gameScreen) {
    let score = 0;
    let displayedScore = 0;
    let scoreRate = 5;
    let previousTime = performance.now();
    let spawnTimer = 0.6;
    let riceSpawnTimer = 9 + Math.random() * 6;
    let hitTimeoutId = null;

    const initialLives = 4;
    let lives = initialLives;
    let lifeIcons = gameLives ? Array.from(gameLives.querySelectorAll('img')) : [];

    const shurikens = [];
    const riceBowls = [];
    const activeRiceBonuses = [];
    let sessionScores = [];

    function updateMultiplierDisplay() {
        const currentMultiplier = 1 + activeRiceBonuses.length;
        if (multiplierValue) {
            multiplierValue.textContent = String(currentMultiplier);
        }

        if (bonusTimer) {
            if (activeRiceBonuses.length > 0) {
                const maxRemaining = Math.ceil(Math.max(...activeRiceBonuses));
                const chronoText = String(maxRemaining).padStart(2, '0');
                bonusTimer.textContent = `Bonus riz : ${chronoText}s`;
                bonusTimer.hidden = false;
            } else {
                bonusTimer.hidden = true;
            }
        }

        if (speedEffect) {
            speedEffect.hidden = activeRiceBonuses.length === 0 || isGameOver;
        }
    }

    function hasCollision(carElement, obstacleElement) {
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
    }

    function saveBestScore(finalScore) {
        sessionScores.push({ pseudo: playerPseudo, score: finalScore });
        sessionScores.sort((a, b) => b.score - a.score);
        sessionScores = sessionScores.slice(0, 5);
        return sessionScores;
    }

    function resetGame(overlay) {
        if (overlay) {
            overlay.remove();
        }

        // Boucle for...of pour supprimer tous les objets présents sur la route
        for (const item of shurikens) {
            item.remove();
        }
        shurikens.length = 0;

        for (const rice of riceBowls) {
            rice.remove();
        }
        riceBowls.length = 0;

        activeRiceBonuses.length = 0;
        clearTimeout(hitTimeoutId);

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
            // Boucle while pour vider puis recréer les 4 pneus de vie
            while (gameLives.firstChild) {
                gameLives.removeChild(gameLives.firstChild);
            }
            lifeIcons = [];
            let count = 0;
            while (count < initialLives) {
                const img = document.createElement('img');
                img.src = '../asset/pneu.png';
                gameLives.appendChild(img);
                lifeIcons.push(img);
                count += 1;
            }
            gameLives.setAttribute('aria-label', `${lives} pneus de vie restants`);
        }

        resetCarPosition();
        updateMultiplierDisplay();
        previousTime = performance.now();
        window.requestAnimationFrame(updateGame);
    }

    function showGameOver() {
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
        box.appendChild(heading);

        // Boucle for...in pour afficher le résumé de la partie
        const resumePartie = {
            Joueur: playerPseudo,
            'Score final': displayedScore.toLocaleString('fr-FR')
        };
        for (const cle in resumePartie) {
            const p = document.createElement('p');
            p.textContent = `${cle} : ${resumePartie[cle]}`;
            box.appendChild(p);
        }

        const boardTitle = document.createElement('h3');
        boardTitle.className = 'score-board-title';
        boardTitle.textContent = 'Meilleurs scores';
        box.appendChild(boardTitle);

        const table = document.createElement('table');
        table.className = 'score-table';

        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        const colonnes = ['#', 'Pseudo', 'Score'];
        for (const nomColonne of colonnes) {
            const th = document.createElement('th');
            th.textContent = nomColonne;
            headerRow.appendChild(th);
        }
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        let highlightedCurrent = false;
        let rang = 1;
        for (const entry of bestScores) {
            const row = document.createElement('tr');
            if (!highlightedCurrent && entry.score === displayedScore && entry.pseudo === playerPseudo) {
                row.className = 'is-current';
                highlightedCurrent = true;
            }

            const rankCell = document.createElement('td');
            rankCell.textContent = String(rang);

            const pseudoCell = document.createElement('td');
            pseudoCell.textContent = entry.pseudo;

            const scoreCell = document.createElement('td');
            scoreCell.textContent = entry.score.toLocaleString('fr-FR');

            row.append(rankCell, pseudoCell, scoreCell);
            tbody.appendChild(row);
            rang += 1;
        }
        table.appendChild(tbody);
        box.appendChild(table);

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
        box.appendChild(actions);
        overlay.appendChild(box);
        gameScreen.appendChild(overlay);

        retryButton.focus();
    }

    function loseLife() {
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
            setTimeout(() => {
                if (!isGameOver) {
                    gameCar.classList.add('is-hit');
                }
            }, 10);
            clearTimeout(hitTimeoutId);
            hitTimeoutId = setTimeout(() => {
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
    }

    function getFreeLanes(minDistance) {
        const freeLanes = [];
        for (let i = 0; i < lanePositions.length; i += 1) {
            let occupied = false;
            for (const item of shurikens) {
                if (item.laneIndex === i && item.y < minDistance) {
                    occupied = true;
                }
            }
            for (const rice of riceBowls) {
                if (rice.laneIndex === i && rice.y < minDistance) {
                    occupied = true;
                }
            }
            if (!occupied) {
                freeLanes.push(i);
            }
        }
        return freeLanes;
    }

    function spawnShuriken(fallSpeed) {
        if (!gameScreen) return;
        const freeLanes = getFreeLanes(150);
        const laneIndex = freeLanes.length > 0
            ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
            : Math.floor(Math.random() * lanePositions.length);

        const shuriken = new FallingObject('shuriken', laneIndex, fallSpeed);
        shurikens.push(shuriken);
    }

    function spawnRiceBowl(fallSpeed) {
        if (!gameScreen) return;
        const freeLanes = getFreeLanes(180);
        if (freeLanes.length === 0) return;

        const laneIndex = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        const rice = new FallingObject('rice', laneIndex, fallSpeed * 0.85);
        riceBowls.push(rice);
    }

    function updateGame(currentTime) {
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
                shuriken.update(elapsedSeconds);

                if (gameCar && hasCollision(gameCar, shuriken.element)) {
                    shuriken.remove();
                    shurikens.splice(i, 1);
                    loseLife();
                    if (isGameOver) return;
                } else if (shuriken.isOffScreen(screenHeight)) {
                    shuriken.remove();
                    shurikens.splice(i, 1);
                }
            }

            for (let i = riceBowls.length - 1; i >= 0; i -= 1) {
                const rice = riceBowls[i];
                rice.update(elapsedSeconds);

                if (gameCar && hasCollision(gameCar, rice.element)) {
                    rice.remove();
                    riceBowls.splice(i, 1);
                    activeRiceBonuses.push(10);
                    updateMultiplierDisplay();
                } else if (rice.isOffScreen(screenHeight)) {
                    rice.remove();
                    riceBowls.splice(i, 1);
                }
            }
        }

        window.requestAnimationFrame(updateGame);
    }

    updateMultiplierDisplay();
    window.requestAnimationFrame(updateGame);
}
