const affichageScore = document.getElementById('scoreValue');
const affichageMultiplicateur = document.getElementById('multiplierValue');
const affichageChrono = document.getElementById('bonusTimer');
const effetVitesse = document.getElementById('speedEffect');
const ecranJeu = document.querySelector('.game-screen');
const zoneVies = document.querySelector('.game-lives');
const voiture = document.querySelector('.game-car');
const voies = [40, 47, 54, 61.5];

const pseudoJoueur = (sessionStorage.getItem('playerPseudo') || 'Joueur').trim();
let partieFinie = false;
let voieActuelle = 0;

function ObjetRoute(type, indiceVoie, vitesse) {
    this.type = type;
    this.indiceVoie = indiceVoie;
    this.vitesse = vitesse;
    this.y = -90;
    this.angle = type === 'shuriken' ? Math.random() * 360 : 0;
    this.vitesseRotation = type === 'shuriken' ? 360 : 0;
    this.element = this.creerElement();
}

ObjetRoute.prototype.creerElement = function () {
    const img = document.createElement('img');
    img.alt = '';
    img.style.left = `${voies[this.indiceVoie]}%`;

    if (this.type === 'shuriken') {
        img.src = '../asset/shuriken.png';
        img.className = 'game-shuriken';
    } else {
        img.src = '../asset/riz.png';
        img.className = 'game-rice';
    }

    this.appliquerPosition(img);
    ecranJeu.appendChild(img);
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
    if (this.vitesseRotation > 0) {
        this.angle = (this.angle + this.vitesseRotation * dt) % 360;
    }
    this.appliquerPosition();
};

ObjetRoute.prototype.estHorsEcran = function (hauteurEcran) {
    return this.y > hauteurEcran + 100;
};

ObjetRoute.prototype.supprimer = function () {
    this.element.remove();
};

function replacerVoiture() {
    if (!voiture) return;
    const voieDepart = Number(voiture.dataset.laneIndex);
    if (Number.isInteger(voieDepart) && voieDepart >= 0 && voieDepart < voies.length) {
        voieActuelle = voieDepart;
    } else {
        voieActuelle = 0;
    }
    voiture.style.left = `${voies[voieActuelle]}%`;
    voiture.classList.remove('is-hit');
}

if (voiture) {
    replacerVoiture();

    document.addEventListener('keydown', (event) => {
        if (partieFinie) return;

        if (event.code === 'ArrowLeft') {
            event.preventDefault();
            if (event.repeat) return;
            voieActuelle = Math.max(0, voieActuelle - 1);
            voiture.style.left = `${voies[voieActuelle]}%`;
        } else if (event.code === 'ArrowRight') {
            event.preventDefault();
            if (event.repeat) return;
            voieActuelle = Math.min(voies.length - 1, voieActuelle + 1);
            voiture.style.left = `${voies[voieActuelle]}%`;
        }
    });
}

if (affichageScore || ecranJeu) {
    let score = 0;
    let scoreAffiche = 0;
    let vitesseScore = 5;
    let tempsPrecedent = performance.now();
    let delaiShuriken = 0.6;
    let delaiRiz = 9 + Math.random() * 6;
    let chronoChoc = null;

    const viesInitiales = 4;
    let vies = viesInitiales;
    let iconesVies = zoneVies ? Array.from(zoneVies.querySelectorAll('img')) : [];

    const shurikens = [];
    const bolsRiz = [];
    const bonusRiz = [];
    let scoresSession = [];

    function majMultiplicateur() {
        const multiplicateur = 1 + bonusRiz.length;
        if (affichageMultiplicateur) {
            affichageMultiplicateur.textContent = String(multiplicateur);
        }

        if (affichageChrono) {
            if (bonusRiz.length > 0) {
                const tempsRestant = Math.ceil(Math.max(...bonusRiz));
                const texteChrono = String(tempsRestant).padStart(2, '0');
                affichageChrono.textContent = `Bonus riz : ${texteChrono}s`;
                affichageChrono.hidden = false;
            } else {
                affichageChrono.hidden = true;
            }
        }

        if (effetVitesse) {
            effetVitesse.hidden = bonusRiz.length === 0 || partieFinie;
        }
    }

    function aCollision(elVoiture, elObstacle) {
        const rectVoiture = elVoiture.getBoundingClientRect();
        const rectObstacle = elObstacle.getBoundingClientRect();

        const margeVoitureX = rectVoiture.width * 0.18;
        const margeVoitureY = rectVoiture.height * 0.14;
        const margeObstacleX = rectObstacle.width * 0.2;
        const margeObstacleY = rectObstacle.height * 0.2;

        return (
            rectVoiture.left + margeVoitureX < rectObstacle.right - margeObstacleX &&
            rectVoiture.right - margeVoitureX > rectObstacle.left + margeObstacleX &&
            rectVoiture.top + margeVoitureY < rectObstacle.bottom - margeObstacleY &&
            rectVoiture.bottom - margeVoitureY > rectObstacle.top + margeObstacleY
        );
    }

    function enregistrerScore(scoreFinal) {
        scoresSession.push({ pseudo: pseudoJoueur, score: scoreFinal });
        scoresSession.sort((a, b) => b.score - a.score);
        scoresSession = scoresSession.slice(0, 5);
        return scoresSession;
    }

    function recommencerPartie(ecranFin) {
        if (ecranFin) {
            ecranFin.remove();
        }

        for (const shuriken of shurikens) {
            shuriken.supprimer();
        }
        shurikens.length = 0;

        for (const riz of bolsRiz) {
            riz.supprimer();
        }
        bolsRiz.length = 0;

        bonusRiz.length = 0;
        clearTimeout(chronoChoc);

        score = 0;
        scoreAffiche = 0;
        vitesseScore = 5;
        delaiShuriken = 0.6;
        delaiRiz = 9 + Math.random() * 6;
        vies = viesInitiales;
        partieFinie = false;

        if (affichageScore) {
            affichageScore.textContent = '0';
        }

        if (zoneVies) {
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
                compteur += 1;
            }
        }

        replacerVoiture();
        majMultiplicateur();
        tempsPrecedent = performance.now();
        window.requestAnimationFrame(boucleJeu);
    }

    function afficherFinPartie() {
        if (!ecranJeu) return;

        const meilleursScores = enregistrerScore(scoreAffiche);

        const ecranFin = document.createElement('div');
        ecranFin.className = 'game-over-overlay';

        const boite = document.createElement('div');
        boite.className = 'game-over-box';

        const titre = document.createElement('h2');
        titre.textContent = 'Perdu !';
        boite.appendChild(titre);

        const resumePartie = {
            Joueur: pseudoJoueur,
            'Score final': scoreAffiche.toLocaleString('fr-FR')
        };
        for (const cle in resumePartie) {
            const p = document.createElement('p');
            p.textContent = `${cle} : ${resumePartie[cle]}`;
            boite.appendChild(p);
        }

        const titreTableau = document.createElement('h3');
        titreTableau.className = 'score-board-title';
        titreTableau.textContent = 'Meilleurs scores';
        boite.appendChild(titreTableau);

        const tableau = document.createElement('table');
        tableau.className = 'score-table';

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
                ligne.className = 'is-current';
                dejaSurligne = true;
            }

            const celluleRang = document.createElement('td');
            celluleRang.textContent = String(rang);

            const cellulePseudo = document.createElement('td');
            cellulePseudo.textContent = ligneScore.pseudo;

            const celluleScore = document.createElement('td');
            celluleScore.textContent = ligneScore.score.toLocaleString('fr-FR');

            ligne.append(celluleRang, cellulePseudo, celluleScore);
            corpsTableau.appendChild(ligne);
            rang += 1;
        }
        tableau.appendChild(corpsTableau);
        boite.appendChild(tableau);

        const boutonsFin = document.createElement('div');
        boutonsFin.className = 'game-over-actions';

        const boutonRejouer = document.createElement('button');
        boutonRejouer.className = 'game-over-button';
        boutonRejouer.type = 'button';
        boutonRejouer.id = 'retryButton';
        boutonRejouer.textContent = 'Rejouer';
        boutonRejouer.addEventListener('click', () => {
            recommencerPartie(ecranFin);
        });

        const lienMenu = document.createElement('a');
        lienMenu.className = 'game-over-button';
        lienMenu.href = './index.html';
        lienMenu.textContent = 'Menu';

        boutonsFin.append(boutonRejouer, lienMenu);
        boite.appendChild(boutonsFin);
        ecranFin.appendChild(boite);
        ecranJeu.appendChild(ecranFin);

        boutonRejouer.focus();
    }

    function perdreVie() {
        if (partieFinie) return;

        vies = Math.max(0, vies - 1);
        const pneuPerdu = iconesVies.pop();
        if (pneuPerdu) {
            pneuPerdu.remove();
        }

        if (voiture) {
            voiture.classList.remove('is-hit');
            setTimeout(() => {
                if (!partieFinie) {
                    voiture.classList.add('is-hit');
                }
            }, 10);
            clearTimeout(chronoChoc);
            chronoChoc = setTimeout(() => {
                voiture.classList.remove('is-hit');
            }, 600);
        }

        if (vies <= 0) {
            partieFinie = true;
            if (effetVitesse) {
                effetVitesse.hidden = true;
            }
            afficherFinPartie();
        }
    }

    function voiesLibres(distanceMin) {
        const libres = [];
        for (let i = 0; i < voies.length; i += 1) {
            let occupee = false;
            for (const shuriken of shurikens) {
                if (shuriken.indiceVoie === i && shuriken.y < distanceMin) {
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
        if (!ecranJeu) return;
        const libres = voiesLibres(150);
        const indiceVoie = libres.length > 0
            ? libres[Math.floor(Math.random() * libres.length)]
            : Math.floor(Math.random() * voies.length);

        const shuriken = new ObjetRoute('shuriken', indiceVoie, vitesseChute);
        shurikens.push(shuriken);
    }

    function creerBolRiz(vitesseChute) {
        if (!ecranJeu) return;
        const libres = voiesLibres(180);
        if (libres.length === 0) return;

        const indiceVoie = libres[Math.floor(Math.random() * libres.length)];
        const riz = new ObjetRoute('riz', indiceVoie, vitesseChute * 0.85);
        bolsRiz.push(riz);
    }

    function boucleJeu(tempsActuel) {
        if (partieFinie) return;

        const dt = Math.min((tempsActuel - tempsPrecedent) / 1000, 0.1);
        tempsPrecedent = tempsActuel;

        if (bonusRiz.length > 0) {
            for (let i = bonusRiz.length - 1; i >= 0; i -= 1) {
                bonusRiz[i] -= dt;
                if (bonusRiz[i] <= 0) {
                    bonusRiz.splice(i, 1);
                }
            }
            majMultiplicateur();
        }

        const multiplicateur = 1 + bonusRiz.length;

        if (affichageScore) {
            score += vitesseScore * multiplicateur * dt;
            vitesseScore = Math.min(vitesseScore + 0.5 * dt, 50);
            const nouveauScore = Math.floor(score);
            if (scoreAffiche < nouveauScore) {
                scoreAffiche = nouveauScore;
                affichageScore.textContent = scoreAffiche.toLocaleString('fr-FR');
            }
        }

        if (ecranJeu) {
            const hauteurEcran = ecranJeu.clientHeight || window.innerHeight;
            const progression = (vitesseScore - 5) / 45;
            const vitesseChute = Math.max(hauteurEcran * 0.45, 320) + Math.max(hauteurEcran * 0.5, 380) * progression;
            const intervalleShuriken = 1.25 - 0.8 * progression;

            delaiShuriken -= dt;
            if (delaiShuriken <= 0) {
                creerShuriken(vitesseChute);
                delaiShuriken = intervalleShuriken;
            }

            delaiRiz -= dt;
            if (delaiRiz <= 0) {
                creerBolRiz(vitesseChute);
                delaiRiz = 10 + Math.random() * 8;
            }

            for (let i = shurikens.length - 1; i >= 0; i -= 1) {
                const shuriken = shurikens[i];
                shuriken.mettreAJour(dt);

                if (voiture && aCollision(voiture, shuriken.element)) {
                    shuriken.supprimer();
                    shurikens.splice(i, 1);
                    perdreVie();
                    if (partieFinie) return;
                } else if (shuriken.estHorsEcran(hauteurEcran)) {
                    shuriken.supprimer();
                    shurikens.splice(i, 1);
                }
            }

            for (let i = bolsRiz.length - 1; i >= 0; i -= 1) {
                const riz = bolsRiz[i];
                riz.mettreAJour(dt);

                if (voiture && aCollision(voiture, riz.element)) {
                    riz.supprimer();
                    bolsRiz.splice(i, 1);
                    bonusRiz.push(10);
                    majMultiplicateur();
                } else if (riz.estHorsEcran(hauteurEcran)) {
                    riz.supprimer();
                    bolsRiz.splice(i, 1);
                }
            }
        }

        window.requestAnimationFrame(boucleJeu);
    }

    majMultiplicateur();
    window.requestAnimationFrame(boucleJeu);
}
