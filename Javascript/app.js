const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const musique = document.getElementById('musique');
const actionsMenu = document.getElementById('actionsMenu');
const formPseudo = document.getElementById('formPseudo');
const champPseudo = document.getElementById('champPseudo');
const erreurPseudo = document.getElementById('erreurPseudo');
const panneauRegles = document.querySelector('.panneau-regles');
const boutonFermerRegles = document.getElementById('fermerRegles');
const boutonVolume = document.getElementById('boutonVolume');
const iconeVolume = boutonVolume.querySelector('img');

let sonCoupe = localStorage.getItem('sonCoupe') === 'true';

function majSon(coupe) {
    musique.volume = 0.25;
    musique.muted = coupe;
    iconeVolume.src = coupe ? '../asset/sonMute.png' : '../asset/sonActive.png';
    iconeVolume.alt = coupe ? 'Son coupé' : 'Son activé';
}

majSon(sonCoupe);

boutonVolume.addEventListener('click', () => {
    sonCoupe = !sonCoupe;
    localStorage.setItem('sonCoupe', String(sonCoupe));
    majSon(sonCoupe);
    if (!sonCoupe && !bouttonJouer && musique.paused) {
        musique.play();
    }
});

if (!bouttonJouer) {
    musique.play().catch(() => {
        document.addEventListener('click', () => musique.play(), { once: true });
        document.addEventListener('keydown', () => musique.play(), { once: true });
    });
}

if (bouttonJouer) {
    bouttonJouer.addEventListener('click', () => {
        bouttonJouer.hidden = true;
        actionsMenu.hidden = false;
        flou.classList.add('sans-flou');
        musique.play();
    });
}

if (panneauRegles) {
    panneauRegles.addEventListener('toggle', () => {
        flou.classList.toggle('sans-flou', !panneauRegles.open);
    });

    boutonFermerRegles.addEventListener('click', () => {
        panneauRegles.open = false;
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

if (formPseudo) {
    const ancienPseudo = sessionStorage.getItem('pseudoJoueur');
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
        } else {
            erreurPseudo.hidden = true;
            sessionStorage.setItem('pseudoJoueur', resultat.valeur);
            window.location.href = './jeu.html';
        }
    });
}
