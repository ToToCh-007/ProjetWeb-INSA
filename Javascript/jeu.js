const affichageScore = document.getElementById('valeurScore');
const affichageMultiplicateur = document.getElementById('valeurMultiplicateur');
const affichageChrono = document.getElementById('chronoBonus');
const effetVitesse = document.getElementById('effetVitesse');
const sonShuriken = document.getElementById('sonShuriken');
const sonRiz = document.getElementById('sonRiz');
const menuPause = document.getElementById('menuPause');
const boutonReprendre = document.getElementById('boutonReprendre');
const corpsRecapScores = document.getElementById('corpsRecapScores');
const ecranJeu = document.querySelector('.ecran-jeu');
const route = document.querySelector('.route-jeu');
const zoneVies = document.querySelector('.vies-jeu');
const voiture = document.querySelector('.voiture-jeu');
const voies = [40, 47, 54, 61.5];

const pseudoJoueur = (sessionStorage.getItem('pseudoJoueur') || 'Invité').trim();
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
let iconesVies = Array.from(zoneVies.querySelectorAll('img'));

const shurikens = [];
const bolsRiz = [];
const bonusRiz = [];
let scoresSession = JSON.parse(localStorage.getItem('meilleursScores')) || [];

function ObjetRoute(type, indiceVoie, vitesse) {
    this.type = type;
    this.indiceVoie = indiceVoie;
    this.vitesse = vitesse;
    this.y = -90;
    this.angle = type === 'shuriken' ? Math.random() * 360 : 0;
    this.element = this.creerElement();
}

ObjetRoute.prototype.creerElement = function () {
    const img = document.createElement('img');

    if (this.type === 'shuriken') {
        img.src = '../asset/shuriken.png';
        img.className = 'shuriken-jeu';
        img.style.left = `${voies[this.indiceVoie]}%`;
    } else if (this.type === 'bambou') {
        img.src = '../asset/bambou.png';
        img.className = 'bambou-jeu';
        const milieu = (voies[this.indiceVoie] + voies[this.indiceVoie + 1]) / 2;
        img.style.left = `${milieu}%`;
    } else {
        img.src = '../asset/riz.png';
        img.className = 'riz-jeu';
        img.style.left = `${voies[this.indiceVoie]}%`;
    }

    ecranJeu.appendChild(img);
    this.appliquerPosition(img);
    return img;
};

ObjetRoute.prototype.appliquerPosition = function (imgElement) {
    const cible = imgElement || this.element;
    if (this.type === 'shuriken') {
        cible.style.transform = `translate(-50%, ${this.y}px) rotate(${this.angle}deg)`;
    } else {
        cible.style.transform = `translate(-50%, ${this.y}px)`;
    }
};

ObjetRoute.prototype.mettreAJour = function (dt) {
    this.y += this.vitesse * dt;
    if (this.type === 'shuriken') {
        this.angle = (this.angle + 360 * dt) % 360;
    }
    this.appliquerPosition();
};

ObjetRoute.prototype.estHorsEcran = function (hauteurEcran) {
    return this.y > hauteurEcran + 100;
};

ObjetRoute.prototype.supprimer = function () {
    this.element.remove();
};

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

document.addEventListener('keydown', (event) => {
    if (partieFinie || event.repeat) return;

    if (event.code === 'Space' || event.key === '') {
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

    const margeVoitureX = niveau === 2 ? rectVoiture.width * 0.3 : rectVoiture.width * 0.18;
    const margeVoitureHaut = niveau === 2 ? rectVoiture.height * 0.52 : rectVoiture.height * 0.14;
    const margeVoitureBas = niveau === 2 ? rectVoiture.height * 0.05 : rectVoiture.height * 0.14;
    const margeObstacleX = rectObstacle.width * 0.2;
    const margeObstacleY = rectObstacle.height * 0.2;

    return (
        rectVoiture.left + margeVoitureX < rectObstacle.right - margeObstacleX &&
        rectVoiture.right - margeVoitureX > rectObstacle.left + margeObstacleX &&
        rectVoiture.top + margeVoitureHaut < rectObstacle.bottom - margeObstacleY &&
        rectVoiture.bottom - margeVoitureBas > rectObstacle.top + margeObstacleY
    );
}

function majRecapScores() {
    while (corpsRecapScores.firstChild) {
        corpsRecapScores.removeChild(corpsRecapScores.firstChild);
    }

    if (scoresSession.length === 0) {
        const ligne = document.createElement('tr');
        const cellule = document.createElement('td');
        cellule.colSpan = 3;
        cellule.textContent = 'Aucun score';
        ligne.appendChild(cellule);
        corpsRecapScores.appendChild(ligne);
        return;
    }

    let rang = 1;
    for (const ligneScore of scoresSession) {
        const ligne = document.createElement('tr');

        const celluleRang = document.createElement('td');
        celluleRang.textContent = String(rang);

        const cellulePseudo = document.createElement('td');
        cellulePseudo.textContent = ligneScore.pseudo;

        const celluleScore = document.createElement('td');
        celluleScore.textContent = ligneScore.score.toLocaleString('fr-FR');

        ligne.appendChild(celluleRang);
        ligne.appendChild(cellulePseudo);
        ligne.appendChild(celluleScore);
        corpsRecapScores.appendChild(ligne);
        rang++;
    }
}

function enregistrerScore(scoreFinal) {
    scoresSession.push({ pseudo: pseudoJoueur, score: scoreFinal });
    scoresSession.sort((a, b) => b.score - a.score);
    scoresSession = scoresSession.slice(0, 5);
    localStorage.setItem('meilleursScores', JSON.stringify(scoresSession));
    majRecapScores();
    return scoresSession;
}

function recommencerPartie(ecranFin) {
    ecranFin.remove();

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
    const meilleursScores = enregistrerScore(scoreAffiche);

    const ecranFin = document.createElement('div');
    ecranFin.className = 'ecran-fin';

    const boite = document.createElement('div');
    boite.className = 'boite-fin';

    const titre = document.createElement('h2');
    titre.textContent = 'Perdu !';
    boite.appendChild(titre);

    const resumePartie = {
        Joueur: pseudoJoueur,
        Niveau: niveau === 2 ? '2 (Nuit)' : '1',
        'Score final': scoreAffiche.toLocaleString('fr-FR')
    };
    for (const cle in resumePartie) {
        const p = document.createElement('p');
        p.textContent = `${cle} : ${resumePartie[cle]}`;
        boite.appendChild(p);
    }

    const titreTableau = document.createElement('h3');
    titreTableau.className = 'titre-classement';
    titreTableau.textContent = 'Meilleurs scores';
    boite.appendChild(titreTableau);

    const tableau = document.createElement('table');
    tableau.className = 'tableau-scores';

    const entete = document.createElement('thead');
    const ligneEntete = document.createElement('tr');
    const colonnes = ['#', 'Pseudo', 'Score'];
    for (const nomColonne of colonnes) {
        const th = document.createElement('th');
        th.textContent = nomColonne;
        ligneEntete.appendChild(th);
    }
    entete.appendChild(ligneEntete);
    tableau.appendChild(entete);

    const corpsTableau = document.createElement('tbody');
    let dejaSurligne = false;
    let rang = 1;
    for (const ligneScore of meilleursScores) {
        const ligne = document.createElement('tr');
        if (!dejaSurligne && ligneScore.score === scoreAffiche && ligneScore.pseudo === pseudoJoueur) {
            ligne.className = 'score-actuel';
            dejaSurligne = true;
        }

        const celluleRang = document.createElement('td');
        celluleRang.textContent = String(rang);

        const cellulePseudo = document.createElement('td');
        cellulePseudo.textContent = ligneScore.pseudo;

        const celluleScore = document.createElement('td');
        celluleScore.textContent = ligneScore.score.toLocaleString('fr-FR');

        ligne.appendChild(celluleRang);
        ligne.appendChild(cellulePseudo);
        ligne.appendChild(celluleScore);
        corpsTableau.appendChild(ligne);
        rang++;
    }
    tableau.appendChild(corpsTableau);
    boite.appendChild(tableau);

    const boutonsFin = document.createElement('div');
    boutonsFin.className = 'actions-fin';

    const boutonRejouer = document.createElement('button');
    boutonRejouer.className = 'bouton-fin';
    boutonRejouer.type = 'button';
    boutonRejouer.textContent = 'Rejouer';
    boutonRejouer.addEventListener('click', () => {
        recommencerPartie(ecranFin);
    });

    const lienMenu = document.createElement('a');
    lienMenu.className = 'bouton-fin';
    lienMenu.href = './index.html';
    lienMenu.textContent = 'Menu';

    boutonsFin.appendChild(boutonRejouer);

    if (niveau === 1) {
        const boutonNiveau2 = document.createElement('button');
        boutonNiveau2.className = 'bouton-fin';
        boutonNiveau2.type = 'button';

        if (scoreAffiche >= 3000) {
            boutonNiveau2.textContent = 'Niveau 2 (Nuit)';
            boutonNiveau2.addEventListener('click', () => {
                appliquerNiveau(2);
                recommencerPartie(ecranFin);
            });
        } else {
            const reste = 3000 - scoreAffiche;
            boutonNiveau2.disabled = true;
            boutonNiveau2.textContent = `Niveau 2 (${reste.toLocaleString('fr-FR')} pts restants)`;
        }

        boutonsFin.appendChild(boutonNiveau2);
    } else if (niveau === 2) {
        const boutonNiveau1 = document.createElement('button');
        boutonNiveau1.className = 'bouton-fin';
        boutonNiveau1.type = 'button';
        boutonNiveau1.textContent = 'Niveau 1';
        boutonNiveau1.addEventListener('click', () => {
            appliquerNiveau(1);
            recommencerPartie(ecranFin);
        });
        boutonsFin.appendChild(boutonNiveau1);
    }

    boutonsFin.appendChild(lienMenu);
    boite.appendChild(boutonsFin);
    ecranFin.appendChild(boite);
    ecranJeu.appendChild(ecranFin);
}

function perdreVie() {
    vies--;
    iconesVies.pop().remove();

    if (localStorage.getItem('sonCoupe') !== 'true') {
        sonShuriken.currentTime = 0;
        sonShuriken.play();
    }

    voiture.classList.add('touchee');
    setTimeout(() => voiture.classList.remove('touchee'), 600);

    if (vies <= 0) {
        partieFinie = true;
        effetVitesse.hidden = true;
        afficherFinPartie();
    }
}

function voiesLibres(distanceMin) {
    const libres = [];
    for (let i = 0; i < voies.length; i++) {
        let occupee = false;
        for (const obstacle of shurikens) {
            const memeVoie = obstacle.indiceVoie === i || (obstacle.type === 'bambou' && obstacle.indiceVoie + 1 === i);
            if (memeVoie && obstacle.y < distanceMin) {
                occupee = true;
            }
        }
        for (const riz of bolsRiz) {
            if (riz.indiceVoie === i && riz.y < distanceMin) {
                occupee = true;
            }
        }
        if (!occupee) {
            libres.push(i);
        }
    }
    return libres;
}

function creerShuriken(vitesseChute) {
    const libres = voiesLibres(150);
    const indiceVoie = libres.length > 0
        ? libres[Math.floor(Math.random() * libres.length)]
        : Math.floor(Math.random() * voies.length);
    shurikens.push(new ObjetRoute('shuriken', indiceVoie, vitesseChute));
}

function creerBambou(vitesseChute) {
    const libres = voiesLibres(180);
    const pairesLibres = [];
    for (let i = 0; i < voies.length - 1; i++) {
        if (libres.includes(i) && libres.includes(i + 1)) {
            pairesLibres.push(i);
        }
    }
    if (pairesLibres.length === 0) {
        creerShuriken(vitesseChute);
        return;
    }
    const indiceVoie = pairesLibres[Math.floor(Math.random() * pairesLibres.length)];
    shurikens.push(new ObjetRoute('bambou', indiceVoie, vitesseChute * 0.9));
}

function creerBolRiz(vitesseChute) {
    const libres = voiesLibres(180);
    if (libres.length === 0) return;
    const indiceVoie = libres[Math.floor(Math.random() * libres.length)];
    bolsRiz.push(new ObjetRoute('riz', indiceVoie, vitesseChute * 0.85));
}

function boucleJeu(tempsActuel) {
    if (partieFinie || enPause) return;

    let dt = (tempsActuel - tempsPrecedent) / 1000;
    if (dt > 0.1) dt = 0.1;
    tempsPrecedent = tempsActuel;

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
    vitesseScore = Math.min(vitesseScore + 0.8 * dt, 55);
    if (scoreAffiche < Math.floor(score)) {
        scoreAffiche = Math.floor(score);
        affichageScore.textContent = scoreAffiche.toLocaleString('fr-FR');
    }

    const hauteurEcran = ecranJeu.clientHeight;
    const progression = (vitesseScore - 5) / 50;
    const bonusNiveau = niveau === 2 ? 1.2 : 1;
    const vitesseChute = (Math.max(hauteurEcran * 0.48, 340) + Math.max(hauteurEcran * 0.7, 500) * progression) * bonusNiveau;
    const intervalleShuriken = 1.1 - 0.7 * progression;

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
        shuriken.mettreAJour(dt);

        if (aCollision(voiture, shuriken.element)) {
            shuriken.supprimer();
            shurikens.splice(i, 1);
            perdreVie();
            if (partieFinie) return;
        } else if (shuriken.estHorsEcran(hauteurEcran)) {
            shuriken.supprimer();
            shurikens.splice(i, 1);
        }
    }

    for (let i = bolsRiz.length - 1; i >= 0; i--) {
        const riz = bolsRiz[i];
        riz.mettreAJour(dt);

        if (aCollision(voiture, riz.element)) {
            riz.supprimer();
            bolsRiz.splice(i, 1);
            bonusRiz.push(10);
            majMultiplicateur();
            if (localStorage.getItem('sonCoupe') !== 'true') {
                sonRiz.currentTime = 0;
                sonRiz.play();
            }
        } else if (riz.estHorsEcran(hauteurEcran)) {
            riz.supprimer();
            bolsRiz.splice(i, 1);
        }
    }

    requestAnimationFrame(boucleJeu);
}

replacerVoiture();
majMultiplicateur();
majRecapScores();
requestAnimationFrame(boucleJeu);
