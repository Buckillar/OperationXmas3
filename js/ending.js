const creditsMusic = "sound/agentsilentnight.mp3";
const creditsDuration = 80000;
const revealDuration = 6000;
const roll = document.getElementById("ending-roll");
const reveal = document.getElementById("ending-reveal");
const skip = document.getElementById("ending-skip");
const continueButton = document.getElementById("ending-continue");
const music = document.getElementById("ending-music");
const audioStatus = document.getElementById("ending-audio-status");
let revealTimer;

function showEnding() {
    const skipped = document.activeElement === skip;
    window.clearTimeout(revealTimer);
    roll.hidden = true;
    reveal.hidden = false;
    skip.hidden = true;
    continueButton.hidden = false;
    if (skipped) continueButton.focus();
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveal.hidden = false;
    skip.hidden = true;
    continueButton.hidden = false;
} else {
    document.documentElement.style.setProperty("--ending-roll-duration", `${creditsDuration - revealDuration}ms`);
    revealTimer = window.setTimeout(showEnding, creditsDuration - revealDuration);
    skip.addEventListener("click", showEnding);
}

if (creditsMusic) {
    document.getElementById("ending-audio").hidden = false;
    music.addEventListener("error", () => {
        audioStatus.textContent = "The credits music could not be loaded.";
    });
    music.addEventListener("play", () => { audioStatus.textContent = ""; });
    music.src = creditsMusic;
    music.play().catch(() => {
        if (!music.error) audioStatus.textContent = "Press play to hear the credits music.";
    });
}
