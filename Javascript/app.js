const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const menuMusic = document.getElementById('menuMusic');
const menuActions = document.getElementById('menuActions');
const rulesPanel = document.querySelector('.rules-panel');
const closeRules = document.getElementById('closeRules');
const volumeToggle = document.getElementById('volumeToggle');
const volumeToggleIcon = volumeToggle ? volumeToggle.querySelector('img') : null;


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

