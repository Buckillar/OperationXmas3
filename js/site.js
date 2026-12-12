const snow = document.querySelector(".snow");

if (snow && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const flakes = document.createDocumentFragment();
    for (let index = 0; index < 28; index += 1) {
        const flake = document.createElement("span");
        flake.style.setProperty("--left", `${Math.random() * 100}%`);
        flake.style.setProperty("--duration", `${12 + Math.random() * 16}s`);
        flake.style.setProperty("--delay", `${-Math.random() * 28}s`);
        flake.style.setProperty("--size", `${2 + Math.random() * 3}px`);
        flakes.append(flake);
    }
    snow.append(flakes);
}

const startOperation = document.getElementById("start-operation");
const resumeOperation = document.getElementById("resume-operation");
const startNewOperation = document.getElementById("start-new-operation");
const musicChoiceDialog = document.getElementById("music-choice-dialog");
const musicPreferenceKey = "operation-xmas-3:music-enabled";

if (musicChoiceDialog) {
    let destination;

    function openMusicChoice(event) {
        event.preventDefault();
        destination = event.currentTarget.href;
        musicChoiceDialog.showModal();
    }

    startOperation.addEventListener("click", openMusicChoice);
    startNewOperation.addEventListener("click", openMusicChoice);
    document.querySelectorAll("[data-music-choice]").forEach((button) => {
        button.addEventListener("click", () => {
            try {
                window.sessionStorage.setItem(musicPreferenceKey, button.dataset.musicChoice);
            } catch (error) {
                console.warn("Music preference could not be saved.", error);
            }
            musicChoiceDialog.close();
            window.location.href = destination;
        });
    });
    document.querySelector("[data-music-cancel]").addEventListener("click", () => {
        musicChoiceDialog.close();
    });
}

if (startOperation && resumeOperation && startNewOperation) {
    const missionPath = new URL("mission.html", window.location.href).pathname;
    const progressKey = `operation-xmas-3:${missionPath}:progress`;

    try {
        if (window.sessionStorage.getItem(progressKey) !== null) {
            startOperation.hidden = true;
            resumeOperation.hidden = false;
            startNewOperation.hidden = false;
        }
    } catch (error) {
        const notice = document.getElementById("progress-notice");
        notice.textContent = "Saved progress could not be checked. Start a new operation to begin safely.";
        notice.hidden = false;
        console.warn("Saved progress could not be checked.", error);
    }
}

