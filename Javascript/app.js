const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const musique = document.getElementById('menuMusic');
const actionsMenu = document.getElementById('menuActions');
const formPseudo = document.getElementById('playerForm');
const champPseudo = document.getElementById('playerPseudo');
const erreurPseudo = document.getElementById('pseudoError');
const panneauRegles = document.querySelector('.rules-panel');
const boutonFermerRegles = document.getElementById('closeRules');
const boutonVolume = document.getElementById('volumeToggle');
const iconeVolume = boutonVolume ? boutonVolume.querySelector('img') : null;

let sonCoupe = localStorage.getItem('soundMuted') === 'true';

function majSon(coupe) {
    if (musique) {
        musique.volume = 0.25;
        musique.muted = coupe;
    }

    if (boutonVolume && iconeVolume) {
        iconeVolume.src = coupe ? '../asset/sonMute.png' : '../asset/sonActive.png';
        iconeVolume.alt = coupe ? 'Son coupé' : 'Son activé';
    }
}

majSon(sonCoupe);

if (boutonVolume) {
    boutonVolume.addEventListener('click', () => {
        sonCoupe = !sonCoupe;
        localStorage.setItem('soundMuted', String(sonCoupe));
        majSon(sonCoupe);

        if (!sonCoupe && !bouttonJouer && musique && musique.paused) {
            musique.play().catch(() => {});
        }
    });
}

if (musique && !bouttonJouer) {
    function lancerMusique() {
        musique.play().catch(() => {
            function debloquerSon() {
                musique.play().catch(() => {});
            }
            document.addEventListener('pointerdown', debloquerSon, { once: true });
            document.addEventListener('keydown', debloquerSon, { once: true });
        });
    }

    lancerMusique();
}

window.addEventListener('storage', (event) => {
    if (event.key === 'soundMuted') {
        sonCoupe = event.newValue === 'true';
        majSon(sonCoupe);
    }
});

if (bouttonJouer && actionsMenu && flou) {
    bouttonJouer.addEventListener('click', () => {
        bouttonJouer.hidden = true;
        actionsMenu.hidden = false;
        flou.classList.add('sans-flou');

        if (musique) {
            musique.play();
        }
    });
}

if (panneauRegles && flou) {
    panneauRegles.addEventListener('toggle', () => {
        flou.classList.toggle('sans-flou', !panneauRegles.open);
    });
}

if (boutonFermerRegles && panneauRegles) {
    boutonFermerRegles.addEventListener('click', () => {
        panneauRegles.open = false;
        panneauRegles.querySelector('summary').focus();
    });
}

function validerPseudo(texte) {
    const pseudoNettoye = String(texte).trim();

    if (pseudoNettoye.length < 2 || pseudoNettoye.length > 15) {
        return { valide: false, message: 'Le pseudo doit contenir entre 2 et 15 caractères.' };
    }

    const formatValide = /^[a-zA-Z0-9À-ÿ _-]+$/;
    if (!formatValide.test(pseudoNettoye)) {
        return { valide: false, message: 'Utilise uniquement des lettres, chiffres, espaces, - ou _.' };
    }

    const pseudoFormate = pseudoNettoye.charAt(0).toUpperCase() + pseudoNettoye.slice(1);
    return { valide: true, valeur: pseudoFormate };
}

if (formPseudo && champPseudo && erreurPseudo) {
    const ancienPseudo = sessionStorage.getItem('playerPseudo');
    if (ancienPseudo) {
        champPseudo.value = ancienPseudo;
    }

    champPseudo.addEventListener('input', () => {
        erreurPseudo.hidden = true;
    });

    formPseudo.addEventListener('submit', (event) => {
        event.preventDefault();
        const resultat = validerPseudo(champPseudo.value);

        if (!resultat.valide) {
            erreurPseudo.textContent = resultat.message;
            erreurPseudo.hidden = false;
            champPseudo.focus();
        } else {
            erreurPseudo.hidden = true;
            sessionStorage.setItem('playerPseudo', resultat.valeur);
            window.location.href = './jeu.html';
        }
    });
}
