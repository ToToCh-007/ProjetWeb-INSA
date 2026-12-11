const scoreValue = document.getElementById('scoreValue');
const gameCar = document.querySelector('.game-car');
const lanePositions = [40, 47, 54, 61.5];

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
