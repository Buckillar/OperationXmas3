window.OperationXmas.puzzleMusic = {
    mount(control) {
        const music = new Audio("sound/Tiptoe_Through_the_Chimney.mp3");
        const musicPreferenceKey = "operation-xmas-3:music-enabled";
        music.loop = true;
        music.volume = .15;
        music.preload = "auto";

        function setState(playing) {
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
                console.warn("Tiptoe Through the Chimney could not be played.", error);
                if (showUnavailable) {
                    control.disabled = true;
                    control.textContent = "MUSIC UNAVAILABLE";
                    control.setAttribute("aria-pressed", "false");
                }
            });
        }

        function toggle() {
            if (music.paused) {
                setMusicPreference(true);
                playMusic(true);
            } else {
                setMusicPreference(false);
                music.pause();
            }
        }

        control.addEventListener("click", toggle);
        music.addEventListener("play", () => setState(true));
        music.addEventListener("pause", () => setState(false));
        setState(false);

        try {
            if (window.sessionStorage.getItem(musicPreferenceKey) === "on") {
                playMusic(false);
            }
        } catch (error) {
            console.warn("Music preference could not be read.", error);
        }

        return {
            unmount() {
                control.removeEventListener("click", toggle);
                music.pause();
                music.removeAttribute("src");
                music.load();
            }
        };
    }
};
