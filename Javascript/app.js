console.log("ya");

const overlay = document.getElementById('blurOverlay');
const playButton = document.getElementById('playButton');
const menuMusic = document.getElementById('menuMusic');

if (playButton && overlay) {
    playButton.addEventListener('click', () => {
        overlay.classList.add('hidden');

        if (menuMusic) {
            menuMusic.volume = 0.25;
            menuMusic.play().catch(() => {
                console.log('Lecture audio bloquée jusqu\'à une interaction utilisateur.');
            });
        }
    });
}
