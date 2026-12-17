const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const musique = document.getElementById('musique');
const actionsMenu = document.getElementById('actionsMenu');
const formPseudo = document.getElementById('formPseudo');
const champPseudo = document.getElementById('champPseudo');
const erreurPseudo = document.getElementById('erreurPseudo');
const boutonRegles = document.getElementById('boutonRegles');
const panneauRegles = document.getElementById('panneauRegles');
const boutonFermerRegles = document.getElementById('fermerRegles');
const boutonVolume = document.getElementById('boutonVolume');
const iconeVolume = boutonVolume.querySelector('img');

let sonCoupe = localStorage.getItem('sonCoupe') === 'true';

function majSon(coupe) {
    musique.volume = 0.25;
    musique.muted = coupe;
    if (coupe) {
        iconeVolume.src = '../asset/sonMute.png';
        iconeVolume.alt = 'Son coupé';
    } else {
        iconeVolume.src = '../asset/sonActive.png';
        iconeVolume.alt = 'Son activé';
    }
}

majSon(sonCoupe);

boutonVolume.addEventListener('click', function () {
    sonCoupe = !sonCoupe;
    localStorage.setItem('sonCoupe', String(sonCoupe));
    majSon(sonCoupe);
    if (!sonCoupe && !bouttonJouer && musique.paused) {
        musique.play();
    }
});

// Sur les pages sans bouton "JOUER" (jeu et crédits), certains navigateurs
// bloquent la musique tant qu'il n'y a pas eu de clic ou de touche appuyée.
if (!bouttonJouer) {
    function lancerMusique() {
        if (!sonCoupe && musique.paused) {
            musique.play();
        }
        document.removeEventListener('click', lancerMusique);
        document.removeEventListener('keydown', lancerMusique);
    }

    document.addEventListener('click', lancerMusique);
    document.addEventListener('keydown', lancerMusique);
}

if (bouttonJouer) {
    bouttonJouer.addEventListener('click', function () {
        bouttonJouer.hidden = true;
        actionsMenu.hidden = false;
        flou.classList.add('sans-flou');
        musique.play();
    });
}

if (boutonRegles && panneauRegles) {
    boutonRegles.addEventListener('click', function () {
        panneauRegles.hidden = false;
        flou.classList.remove('sans-flou');
    });

    boutonFermerRegles.addEventListener('click', function () {
        panneauRegles.hidden = true;
        flou.classList.add('sans-flou');
    });
}

function validerPseudo(texte) {
    // On retire les espaces inutiles au début et à la fin du pseudo
    const pseudoPropre = texte.trim();

    if (pseudoPropre === '') {
        return { valide: true, valeur: 'Invité' };
    }

    const caracteresAutorises = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789éèêëàâäîïôöùûüçÉÈÊËÀÂÄÎÏÔÖÙÛÜÇ _-';
    for (const caractere of pseudoPropre) {
        if (!caracteresAutorises.includes(caractere)) {
            return { valide: false, message: 'Utilise uniquement des lettres, chiffres, espaces, - ou _.' };
        }
    }

    return { valide: true, valeur: pseudoPropre };
}

if (formPseudo) {
    const ancienPseudo = sessionStorage.getItem('pseudoJoueur');
    if (ancienPseudo && ancienPseudo !== 'Invité') {
        champPseudo.value = ancienPseudo;
    }

    champPseudo.addEventListener('input', function () {
        erreurPseudo.hidden = true;
    });

    formPseudo.addEventListener('submit', function (event) {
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
