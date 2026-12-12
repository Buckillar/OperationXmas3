(() => {
    const normalise = (value) => value.toLowerCase().replace(/\s+/g, "");
    const sortedLetters = (value) => [...normalise(value)].sort().join("");

    window.OperationXmas.puzzles.set("word-scramble", {
        isReady: (puzzle) => Array.isArray(puzzle.entries) && puzzle.entries.length > 0 &&
            puzzle.entries.every((entry) => typeof entry.answer === "string" &&
                typeof entry.scramble === "string" && /^[a-z ]+$/i.test(entry.answer) &&
                /^[a-z ]+$/i.test(entry.scramble) &&
                normalise(entry.answer) !== normalise(entry.scramble) &&
                sortedLetters(entry.answer) === sortedLetters(entry.scramble)),
        successMessage: () => "All security words decoded. Laptop access granted!",
        isValidState(puzzle, state) {
            return Boolean(state && Array.isArray(state.answers) && state.answers.length === puzzle.entries.length &&
                state.answers.every((answer) => typeof answer === "string" && answer.length <= 100));
        },
        create({ puzzle, container, feedback, savedState, onProgress, isCompleted, onComplete }) {
            const answers = savedState ? [...savedState.answers] : puzzle.entries.map(() => "");
            let listeners;
            let form;
            let inputs;
            let status;
            let soundButton;
            let audio;
            let soundEnabled = true;
            let finishTimer = null;
            let checked = puzzle.entries.map(() => null);
            let puzzleMusic;

            function soundUnavailable(error) {
                console.warn("Word scramble sound is unavailable.", error);
                soundEnabled = false;
                soundButton.disabled = true;
                soundButton.textContent = "SOUND UNAVAILABLE";
                soundButton.setAttribute("aria-pressed", "false");
            }

            function playSound(correct) {
                if (!soundEnabled) return;
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (!AudioContext) {
                    soundUnavailable(new Error("Web Audio is not supported by this browser."));
                    return;
                }
                try {
                    if (!audio) audio = new AudioContext();
                    if (audio.state === "suspended") {
                        audio.resume().catch(soundUnavailable);
                    }
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();
                    const now = audio.currentTime;
                    oscillator.type = correct ? "sine" : "square";
                    oscillator.frequency.setValueAtTime(correct ? 660 : 180, now);
                    oscillator.frequency.exponentialRampToValueAtTime(correct ? 880 : 130, now + 0.15);
                    gain.gain.setValueAtTime(0.0001, now);
                    gain.gain.exponentialRampToValueAtTime(correct ? 0.08 : 0.025, now + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
                    oscillator.connect(gain);
                    gain.connect(audio.destination);
                    oscillator.addEventListener("ended", () => {
                        oscillator.disconnect();
                        gain.disconnect();
                    }, { once: true });
                    oscillator.start(now);
                    oscillator.stop(now + 0.18);
                } catch (error) {
                    soundUnavailable(error);
                }
            }

            function markAnswer(index) {
                const input = inputs[index];
                const matches = normalise(answers[index]) === normalise(puzzle.entries[index].answer);
                const result = input.closest(".scramble-entry").querySelector(".scramble-result");
                input.setAttribute("aria-invalid", String(!matches));
                result.textContent = matches ? "MATCH" : "TRY AGAIN";
                result.classList.toggle("is-correct", matches);
                checked[index] = answers[index];
                return matches;
            }

            function finish() {
                if (finishTimer !== null || isCompleted()) return;
                status.textContent = "ALL WORDS MATCHED. Verifying access...";
                inputs.forEach((input) => { input.disabled = true; });
                form.querySelector("button[type=submit]").disabled = true;
                finishTimer = window.setTimeout(() => {
                    finishTimer = null;
                    onComplete();
                }, 220);
            }

            function checkOnBlur(index) {
                if (isCompleted() || finishTimer !== null || !normalise(answers[index]) ||
                    checked[index] === answers[index]) return;
                const matches = markAnswer(index);
                const correct = answers.filter((answer, i) =>
                    normalise(answer) === normalise(puzzle.entries[i].answer)).length;
                status.textContent = `Word ${index + 1}: ${matches ? "match" : "incorrect, try again"}. ${correct} of ${puzzle.entries.length} words correct.`;
                feedback.classList.remove("is-error");
                playSound(matches);
                if (correct === puzzle.entries.length) finish();
            }

            function check(event) {
                event.preventDefault();
                if (isCompleted() || finishTimer !== null) return;
                let correct = 0;
                let firstIncorrect = null;
                inputs.forEach((input, index) => {
                    const matches = markAnswer(index);
                    if (matches) correct += 1;
                    else if (!firstIncorrect) firstIncorrect = input;
                });
                playSound(correct === puzzle.entries.length);
                if (correct === puzzle.entries.length) {
                    finish();
                    return;
                }
                status.textContent = `${correct} of ${puzzle.entries.length} words correct. Check the marked answers and try again.`;
                feedback.textContent = status.textContent;
                feedback.classList.add("is-error");
                firstIncorrect.focus();
            }

            return {
                getState: () => ({ answers: [...answers] }),
                mount() {
                    container.innerHTML = `
                        <div class="military-laptop">
                            <div class="military-screen">
                                <div class="scramble-header"><span>PENGUIN DEFENCE NETWORK</span><span>RESTRICTED ACCESS</span></div>
                                <p class="scramble-eyebrow">SECURITY CHALLENGE / BRUTE FORCE</p>
                                <h3>Decode the access words</h3>
                                <p>Unscramble every Christmas word to gain access. Answers are checked when you leave each field. Spaces are optional.</p>
                                <button class="scramble-sound" type="button" aria-pressed="true">SOUND ON</button>
                                <button class="puzzle-music" type="button" aria-pressed="false">MUSIC OFF</button>
                                <form class="scramble-form" novalidate>
                                    <div class="scramble-grid"></div>
                                    <button type="submit">VERIFY ACCESS WORDS</button>
                                </form>
                                <p class="scramble-status" role="status" aria-live="polite"></p>
                            </div>
                            <div class="military-base" aria-hidden="true"><span>FIELD SYSTEMS / P-05</span><span>● POWER</span></div>
                        </div>`;
                    form = container.querySelector(".scramble-form");
                    status = container.querySelector(".scramble-status");
                    soundButton = container.querySelector(".scramble-sound");
                    puzzleMusic = window.OperationXmas.puzzleMusic.mount(container.querySelector(".puzzle-music"));
                    soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                    soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    checked = puzzle.entries.map(() => null);
                    const grid = form.querySelector(".scramble-grid");
                    puzzle.entries.forEach((entry, index) => {
                        const row = document.createElement("div");
                        row.className = "scramble-entry";
                        const label = document.createElement("label");
                        label.htmlFor = `scramble-answer-${index}`;
                        label.textContent = `${String(index + 1).padStart(2, "0")} / ${entry.scramble}`;
                        const input = document.createElement("input");
                        input.id = label.htmlFor;
                        input.type = "text";
                        input.maxLength = 100;
                        input.autocomplete = "off";
                        input.spellcheck = false;
                        input.value = answers[index];
                        input.disabled = isCompleted();
                        const result = document.createElement("span");
                        result.className = "scramble-result";
                        result.id = `scramble-result-${index}`;
                        input.setAttribute("aria-describedby", result.id);
                        row.append(label, input, result);
                        grid.append(row);
                    });
                    inputs = [...form.querySelectorAll("input")];
                    form.querySelector("button[type=submit]").hidden = isCompleted();
                    if (isCompleted()) status.textContent = "ACCESS GRANTED / ALL SECURITY WORDS DECODED";
                    listeners = new AbortController();
                    const { signal } = listeners;
                    form.addEventListener("submit", check, { signal });
                    soundButton.addEventListener("click", () => {
                        soundEnabled = !soundEnabled;
                        soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                        soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    }, { signal });
                    inputs.forEach((input, index) => input.addEventListener("input", () => {
                        answers[index] = input.value;
                        checked[index] = null;
                        input.removeAttribute("aria-invalid");
                        input.closest(".scramble-entry").querySelector(".scramble-result").textContent = "";
                        status.textContent = "";
                        feedback.classList.remove("is-error");
                        feedback.textContent = "Solve all the words to unlock the laptop.";
                        onProgress();
                    }, { signal }));
                    inputs.forEach((input, index) => input.addEventListener("blur", () => checkOnBlur(index), { signal }));
                    container.addEventListener("keydown", (event) => {
                        if (event.key.startsWith("Arrow")) event.stopPropagation();
                    }, { signal });
                    if (!isCompleted() && answers.every((answer, index) =>
                        normalise(answer) === normalise(puzzle.entries[index].answer))) {
                        onComplete();
                    }
                },
                unmount() {
                    puzzleMusic?.unmount();
                    window.clearTimeout(finishTimer);
                    finishTimer = null;
                    listeners.abort();
                    if (audio) {
                        audio.close().catch((error) => console.warn("Could not close word scramble audio.", error));
                        audio = null;
                    }
                }
            };
        }
    });
})();
