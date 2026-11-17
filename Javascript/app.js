console.log("ya");

const overlay = document.getElementById('blurOverlay');
const playButton = document.getElementById('playButton');

if (playButton && overlay) {
    playButton.addEventListener('click', () => {
        overlay.classList.add('hidden');
    });
}
