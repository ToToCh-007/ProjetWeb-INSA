const affichageScore = document.getElementById('valeurScore');
const affichageMultiplicateur = document.getElementById('valeurMultiplicateur');
const affichageChrono = document.getElementById('chronoBonus');
const effetVitesse = document.getElementById('effetVitesse');
const sonShuriken = document.getElementById('sonShuriken');
const sonBambou = document.getElementById('sonBambou');
const sonRiz = document.getElementById('sonRiz');
const menuPause = document.getElementById('menuPause');
const boutonReprendre = document.getElementById('boutonReprendre');
const ecranFin = document.getElementById('ecranFin');
const resumeFin = document.getElementById('resumeFin');
const corpsFinScores = document.getElementById('corpsFinScores');
const boutonRejouer = document.getElementById('boutonRejouer');
const boutonNiveau = document.getElementById('boutonNiveau');
const corpsRecapScores = document.getElementById('corpsRecapScores');
const ecranJeu = document.querySelector('.ecran-jeu');
const route = document.querySelector('.route-jeu');
const zoneVies = document.querySelector('.vies-jeu');
const voiture = document.querySelector('.voiture-jeu');
const voies = [40, 47, 54, 61.5];

const pseudoJoueur = sessionStorage.getItem('pseudoJoueur') || 'Invité';
const viesInitiales = 4;

let niveau = 1;
let partieFinie = false;
let enPause = false;
let voieActuelle = 0;
let score = 0;
let scoreAffiche = 0;
let vitesseScore = 5;
let tempsPrecedent = performance.now();
let delaiShuriken = 0.6;
let delaiRiz = 9 + Math.random() * 6;
let vies = viesInitiales;
// Tableau contenant les images de pneus affichées en haut à gauche
let iconesVies = Array.from(zoneVies.querySelectorAll('img'));

const shurikens = [];
const bolsRiz = [];
const bonusRiz = [];
// Classement sauvegardé dans le navigateur (localStorage)
let scoresSession = JSON.parse(localStorage.getItem('meilleursScores')) || [];

// Constructeur d'objet personnalisé pour les éléments qui tombent (shuriken, bambou, riz)
function ObjetRoute(type, indiceVoie, vitesse, element) {
    this.type = type;
    this.indiceVoie = indiceVoie;
    this.vitesse = vitesse;
    this.y = -90;
    this.angle = 0;
    this.element = element;
}

// Méthodes partagées via le prototype
ObjetRoute.prototype.avancer = function (dt) {
    this.y += this.vitesse * dt;
    if (this.type === 'shuriken') {
        this.angle = (this.angle + 360 * dt) % 360;
        this.element.style.transform = `translate(-50%, ${this.y}px) rotate(${this.angle}deg)`;
    } else {
        this.element.style.transform = `translate(-50%, ${this.y}px)`;
    }
};

ObjetRoute.prototype.supprimer = function () {
    this.element.remove();
};

function creerObjet(type, indiceVoie, vitesse) {
    const img = document.createElement('img');

    if (type === 'shuriken') {
        img.src = '../asset/shuriken.png';
        img.className = 'shuriken-jeu';
        img.style.left = `${voies[indiceVoie]}%`;
    } else if (type === 'bambou') {
        img.src = '../asset/bambou.png';
        img.className = 'bambou-jeu';
        const milieu = (voies[indiceVoie] + voies[indiceVoie + 1]) / 2;
        img.style.left = `${milieu}%`;
    } else {
        img.src = '../asset/riz.png';
        img.className = 'riz-jeu';
        img.style.left = `${voies[indiceVoie]}%`;
    }

    img.style.transform = 'translate(-50%, -90px)';
    ecranJeu.appendChild(img);
    return new ObjetRoute(type, indiceVoie, vitesse, img);
}

function appliquerNiveau(numNiveau) {
    niveau = numNiveau;
    if (niveau === 2) {
        route.src = '../asset/route2.png';
        voiture.src = '../asset/carNuit.png';
        voiture.classList.add('voiture-nuit');
    } else {
        route.src = '../asset/route.png';
        voiture.src = '../asset/car.png';
        voiture.classList.remove('voiture-nuit');
    }
}

function replacerVoiture() {
    voieActuelle = 0;
    voiture.style.left = `${voies[voieActuelle]}%`;
    voiture.classList.remove('touchee');
}

function basculerPause() {
    if (partieFinie) return;
    enPause = !enPause;
    menuPause.hidden = !enPause;
    if (!enPause) {
        tempsPrecedent = performance.now();
        requestAnimationFrame(boucleJeu);
    }
}

boutonReprendre.addEventListener('click', basculerPause);

boutonRejouer.addEventListener('click', function () {
    recommencerPartie();
});

boutonNiveau.addEventListener('click', function () {
    if (niveau === 1) {
        appliquerNiveau(2);
    } else {
        appliquerNiveau(1);
    }
    recommencerPartie();
});

document.addEventListener('keydown', function (event) {
    if (partieFinie || event.repeat) return;

    if (event.code === 'Space') {
        event.preventDefault();
        basculerPause();
        return;
    }

    if (enPause) return;

    if (event.code === 'ArrowLeft') {
        event.preventDefault();
        voieActuelle = Math.max(0, voieActuelle - 1);
        voiture.style.left = `${voies[voieActuelle]}%`;
    } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        voieActuelle = Math.min(voies.length - 1, voieActuelle + 1);
        voiture.style.left = `${voies[voieActuelle]}%`;
    }
});

function majMultiplicateur() {
    affichageMultiplicateur.textContent = String(1 + bonusRiz.length);

    if (bonusRiz.length > 0) {
        let maxTemps = 0;
        for (const temps of bonusRiz) {
            if (temps > maxTemps) {
                maxTemps = temps;
            }
        }
        const tempsRestant = Math.ceil(maxTemps);
        const texteChrono = String(tempsRestant).padStart(2, '0');
        affichageChrono.textContent = `Bonus riz : ${texteChrono}s`;
        affichageChrono.hidden = false;
    } else {
        affichageChrono.hidden = true;
    }

    effetVitesse.hidden = bonusRiz.length === 0 || partieFinie;
}

function aCollision(elVoiture, elObstacle) {
    const rectVoiture = elVoiture.getBoundingClientRect();
    const rectObstacle = elObstacle.getBoundingClientRect();

    // On réduit un peu la zone de collision par rapport aux bords transparents des images
    let margeVoitureX = rectVoiture.width * 0.18;
    let margeVoitureHaut = rectVoiture.height * 0.14;
    let margeVoitureBas = rectVoiture.height * 0.14;

    // Au niveau 2, l'image carNuit.png inclut les phares en haut : on augmente la marge haute
    if (niveau === 2) {
        margeVoitureX = rectVoiture.width * 0.3;
        margeVoitureHaut = rectVoiture.height * 0.52;
        margeVoitureBas = rectVoiture.height * 0.05;
    }

    const margeObstacleX = rectObstacle.width * 0.2;
    const margeObstacleY = rectObstacle.height * 0.2;

    return (
        rectVoiture.left + margeVoitureX < rectObstacle.right - margeObstacleX &&
        rectVoiture.right - margeVoitureX > rectObstacle.left + margeObstacleX &&
        rectVoiture.top + margeVoitureHaut < rectObstacle.bottom - margeObstacleY &&
        rectVoiture.bottom - margeVoitureBas > rectObstacle.top + margeObstacleY
    );
}

function remplirTableauScores(corps, surlignerActuel) {
    while (corps.firstChild) {
        corps.removeChild(corps.firstChild);
    }

    if (scoresSession.length === 0) {
        const ligne = document.createElement('tr');
        const cellule = document.createElement('td');
        cellule.colSpan = 3;
        cellule.textContent = 'Aucun score';
        ligne.appendChild(cellule);
        corps.appendChild(ligne);
        return;
    }

    let dejaSurligne = false;
    let rang = 1;
    for (const ligneScore of scoresSession) {
        const ligne = document.createElement('tr');
        if (surlignerActuel && !dejaSurligne && ligneScore.score === scoreAffiche && ligneScore.pseudo === pseudoJoueur) {
            ligne.className = 'score-actuel';
            dejaSurligne = true;
        }

        const celluleRang = document.createElement('td');
        celluleRang.textContent = String(rang);

        const cellulePseudo = document.createElement('td');
        cellulePseudo.textContent = ligneScore.pseudo;

        const celluleScore = document.createElement('td');
        celluleScore.textContent = String(ligneScore.score);

        ligne.appendChild(celluleRang);
        ligne.appendChild(cellulePseudo);
        ligne.appendChild(celluleScore);
        corps.appendChild(ligne);
        rang++;
    }
}

function enregistrerScore(scoreFinal) {
    scoresSession.push({ pseudo: pseudoJoueur, score: scoreFinal });
    scoresSession.sort(function (a, b) {
        return b.score - a.score;
    });
    scoresSession = scoresSession.slice(0, 5);
    localStorage.setItem('meilleursScores', JSON.stringify(scoresSession));
    remplirTableauScores(corpsRecapScores, false);
}

function recommencerPartie() {
    ecranFin.hidden = true;
    menuPause.hidden = true;
    enPause = false;

    for (const shuriken of shurikens) {
        shuriken.supprimer();
    }
    shurikens.length = 0;

    for (const riz of bolsRiz) {
        riz.supprimer();
    }
    bolsRiz.length = 0;

    bonusRiz.length = 0;
    score = 0;
    scoreAffiche = 0;
    vitesseScore = 5;
    delaiShuriken = 0.6;
    delaiRiz = 9 + Math.random() * 6;
    vies = viesInitiales;
    partieFinie = false;
    affichageScore.textContent = '0';

    while (zoneVies.firstChild) {
        zoneVies.removeChild(zoneVies.firstChild);
    }
    iconesVies = [];
    let compteur = 0;
    while (compteur < viesInitiales) {
        const img = document.createElement('img');
        img.src = '../asset/pneu.png';
        img.alt = 'Vie';
        zoneVies.appendChild(img);
        iconesVies.push(img);
        compteur++;
    }

    replacerVoiture();
    majMultiplicateur();
    tempsPrecedent = performance.now();
    requestAnimationFrame(boucleJeu);
}

function afficherFinPartie() {
    enregistrerScore(scoreAffiche);

    while (resumeFin.firstChild) {
        resumeFin.removeChild(resumeFin.firstChild);
    }

    const resumePartie = {
        Joueur: pseudoJoueur,
        Niveau: niveau === 2 ? '2 (Nuit)' : '1',
        'Score final': String(scoreAffiche)
    };
    for (const cle in resumePartie) {
        const p = document.createElement('p');
        p.textContent = `${cle} : ${resumePartie[cle]}`;
        resumeFin.appendChild(p);
    }

    remplirTableauScores(corpsFinScores, true);

    if (niveau === 1) {
        if (scoreAffiche >= 3000) {
            boutonNiveau.disabled = false;
            boutonNiveau.textContent = 'Niveau 2 (Nuit)';
        } else {
            const reste = 3000 - scoreAffiche;
            boutonNiveau.disabled = true;
            boutonNiveau.textContent = `Niveau 2 (${reste} pts restants)`;
        }
    } else {
        boutonNiveau.disabled = false;
        boutonNiveau.textContent = 'Niveau 1';
    }

    ecranFin.hidden = false;
}

function perdreVie(typeObstacle) {
    vies--;
    iconesVies.pop().remove();

    if (localStorage.getItem('sonCoupe') !== 'true') {
        if (typeObstacle === 'bambou') {
            sonBambou.currentTime = 0;
            sonBambou.play();
        } else {
            sonShuriken.currentTime = 0;
            sonShuriken.play();
        }
    }

    voiture.classList.add('touchee');
    setTimeout(function () {
        voiture.classList.remove('touchee');
    }, 600);

    if (vies <= 0) {
        partieFinie = true;
        effetVitesse.hidden = true;
        afficherFinPartie();
    }
}

function creerShuriken(vitesseChute) {
    const indiceVoie = Math.floor(Math.random() * voies.length);
    shurikens.push(creerObjet('shuriken', indiceVoie, vitesseChute));
}

function creerBambou(vitesseChute) {
    const indiceVoie = Math.floor(Math.random() * (voies.length - 1));
    shurikens.push(creerObjet('bambou', indiceVoie, vitesseChute * 0.9));
}

function creerBolRiz(vitesseChute) {
    const indiceVoie = Math.floor(Math.random() * voies.length);
    bolsRiz.push(creerObjet('riz', indiceVoie, vitesseChute * 0.85));
}

function boucleJeu(tempsActuel) {
    if (partieFinie || enPause) return;

    // dt = temps écoulé depuis l'image précédente (en secondes), pour une vitesse identique sur tous les écrans.
    // On le limite à 0,1s pour éviter un gros saut si le joueur change d'onglet.
    let dt = (tempsActuel - tempsPrecedent) / 1000;
    if (dt > 0.1) dt = 0.1;
    tempsPrecedent = tempsActuel;

    // On parcourt les tableaux à l'envers quand on supprime des éléments avec splice()
    // afin de ne pas décaler les indices des éléments restants.
    if (bonusRiz.length > 0) {
        for (let i = bonusRiz.length - 1; i >= 0; i--) {
            bonusRiz[i] -= dt;
            if (bonusRiz[i] <= 0) {
                bonusRiz.splice(i, 1);
            }
        }
        majMultiplicateur();
    }

    const multiplicateur = 1 + bonusRiz.length;
    score += vitesseScore * multiplicateur * dt;
    vitesseScore = Math.min(vitesseScore + 1.4 * dt, 55);
    if (scoreAffiche < Math.floor(score)) {
        scoreAffiche = Math.floor(score);
        affichageScore.textContent = String(scoreAffiche);
    }

    const hauteurEcran = ecranJeu.clientHeight;
    // progression passe de 0 (début) à 1 (vitesse max), ce qui peut doubler la vitesse de chute
    const progression = (vitesseScore - 5) / 50;
    let bonusNiveau = 1;
    if (niveau === 2) {
        bonusNiveau = 1.2;
    }
    const vitesseDepart = Math.max(hauteurEcran * 0.65, 450);
    const vitesseChute = vitesseDepart * (1 + progression) * bonusNiveau;
    const intervalleShuriken = 0.85 - 0.5 * progression;

    delaiShuriken -= dt;
    if (delaiShuriken <= 0) {
        if (niveau === 2 && Math.random() < 0.3) {
            creerBambou(vitesseChute);
        } else {
            creerShuriken(vitesseChute);
        }
        delaiShuriken = intervalleShuriken;
    }

    delaiRiz -= dt;
    if (delaiRiz <= 0) {
        creerBolRiz(vitesseChute);
        delaiRiz = 10 + Math.random() * 8;
    }

    for (let i = shurikens.length - 1; i >= 0; i--) {
        const shuriken = shurikens[i];
        shuriken.avancer(dt);

        if (aCollision(voiture, shuriken.element)) {
            shuriken.supprimer();
            shurikens.splice(i, 1);
            perdreVie(shuriken.type);
            if (partieFinie) return;
        } else if (shuriken.y > hauteurEcran + 100) {
            shuriken.supprimer();
            shurikens.splice(i, 1);
        }
    }

    for (let i = bolsRiz.length - 1; i >= 0; i--) {
        const riz = bolsRiz[i];
        riz.avancer(dt);

        if (aCollision(voiture, riz.element)) {
            riz.supprimer();
            bolsRiz.splice(i, 1);
            bonusRiz.push(10);
            majMultiplicateur();
            if (localStorage.getItem('sonCoupe') !== 'true') {
                sonRiz.currentTime = 0;
                sonRiz.play();
            }
        } else if (riz.y > hauteurEcran + 100) {
            riz.supprimer();
            bolsRiz.splice(i, 1);
        }
    }

    requestAnimationFrame(boucleJeu);
}

replacerVoiture();
majMultiplicateur();
remplirTableauScores(corpsRecapScores, false);
requestAnimationFrame(boucleJeu);
