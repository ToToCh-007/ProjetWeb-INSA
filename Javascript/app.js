const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const menuMusic = document.getElementById('menuMusic');
const menuActions = document.getElementById('menuActions');
const settingsButton = document.getElementById('settingsButton');
const settingsPanel = document.getElementById('settingsPanel');
const closeSettings = document.getElementById('closeSettings');
const musicVolume = document.getElementById('musicVolume');
const keyButtons = document.querySelectorAll('.key-button');
const keyHelp = document.getElementById('keyHelp');

const defaultKeys = { left: 'ArrowLeft', right: 'ArrowRight' };
const controlKeys = {
    left: localStorage.getItem('controlLeft') || defaultKeys.left,
    right: localStorage.getItem('controlRight') || defaultKeys.right
};
const savedVolume = localStorage.getItem('musicVolume');

function formatKey(code) {
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';
    return code.replace('Arrow', '');
}

function updateKeyButtons() {
    keyButtons.forEach((button) => {
        const direction = button.dataset.direction;
        button.textContent = formatKey(controlKeys[direction]);
        button.setAttribute('aria-label', `Touche ${direction === 'left' ? 'gauche' : 'droite'} : ${formatKey(controlKeys[direction])}`);
    });
}

if (menuMusic && musicVolume) {
    musicVolume.value = savedVolume === null ? '0.25' : savedVolume;
    menuMusic.volume = Number(musicVolume.value);
    musicVolume.addEventListener('input', () => {
        menuMusic.volume = Number(musicVolume.value);
        localStorage.setItem('musicVolume', musicVolume.value);
    });
}

updateKeyButtons();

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

if (settingsButton && settingsPanel) {
    settingsButton.addEventListener('click', () => {
        settingsPanel.hidden = false;
        musicVolume.focus();
    });
}

if (closeSettings && settingsPanel) {
    closeSettings.addEventListener('click', () => {
        settingsPanel.hidden = true;
        settingsButton.focus();
    });
}

keyButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const direction = button.dataset.direction;
        keyHelp.textContent = 'Appuyez sur la touche à utiliser.';
        button.textContent = '...';

        const captureKey = (event) => {
            event.preventDefault();
            if (!event.code || event.code === 'Escape') {
                keyHelp.textContent = 'Modification annulée.';
                updateKeyButtons();
                return;
            }

            const otherDirection = direction === 'left' ? 'right' : 'left';
            if (event.code === controlKeys[otherDirection]) {
                keyHelp.textContent = 'Cette touche est déjà utilisée pour l’autre direction.';
                updateKeyButtons();
                return;
            }

            controlKeys[direction] = event.code;
            localStorage.setItem(direction === 'left' ? 'controlLeft' : 'controlRight', event.code);
            keyHelp.textContent = 'Touche modifiée.';
            updateKeyButtons();
        };

        document.addEventListener('keydown', captureKey, { once: true });
    });
});
