(() => {
    const storyView = document.getElementById("story-view");
    const control = document.querySelector("[data-chapter-music]");
    const music = new Audio("sound/Undercover_Ornament.mp3");
    const musicPreferenceKey = "operation-xmas-3:music-enabled";

    music.loop = true;
    music.volume = .15;
    music.preload = "auto";

    function setControlState(playing) {
        control.setAttribute("aria-pressed", String(playing));
        control.textContent = playing ? "MUSIC ON" : "MUSIC OFF";
    }

    function setMusicPreference(enabled) {
        try {
            window.sessionStorage.setItem(musicPreferenceKey, enabled ? "on" : "off");
        } catch (error) {
            console.warn("Music preference could not be saved.", error);
        }
    }

    function playMusic(showUnavailable) {
        music.play().catch((error) => {
            console.warn("Undercover Ornament could not be played.", error);
            if (showUnavailable) {
                control.disabled = true;
                control.textContent = "MUSIC UNAVAILABLE";
                control.setAttribute("aria-pressed", "false");
            }
        });
    }

    control.addEventListener("click", () => {
        if (music.paused) {
            setMusicPreference(true);
            playMusic(true);
        } else {
            setMusicPreference(false);
            music.pause();
        }
    });

    music.addEventListener("play", () => setControlState(true));
    music.addEventListener("pause", () => setControlState(false));
    music.addEventListener("ended", () => setControlState(false));

    try {
        if (window.sessionStorage.getItem(musicPreferenceKey) === "on") {
            playMusic(false);
        }
    } catch (error) {
        console.warn("Music preference could not be read.", error);
    }

    new MutationObserver(() => {
        if (storyView.hidden) {
            if (!music.paused) music.pause();
            return;
        }

        try {
            if (window.sessionStorage.getItem(musicPreferenceKey) === "on" && music.paused) {
                playMusic(false);
            }
        } catch (error) {
            console.warn("Music preference could not be read.", error);
        }
    }).observe(storyView, { attributes: true, attributeFilter: ["hidden"] });
})();
