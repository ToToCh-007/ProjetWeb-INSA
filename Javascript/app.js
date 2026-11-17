console.log("ya");

const flou = document.getElementById('idflou');
const bouttonJouer = document.getElementById('idbouttonJouer');
const menuMusic = document.getElementById('menuMusic');

if (bouttonJouer && flou) {
    bouttonJouer.addEventListener('click', () => {
        flou.classList.add('hidden');

        if (menuMusic) {
            menuMusic.volume = 0.25;
            menuMusic.play();
        }
    });
}
