(() => {
    const MORSE = ["-----", ".----", "..---", "...--", "....-", ".....", "-....", "--...", "---..", "----."];
    const TOLERANCE = 2;
    const UNIT = 220;
    const inRange = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
    const displayMorse = (value) => value.replace(/\./g, "·").replace(/-/g, "−");

    function validSignals(signals) {
        return Array.isArray(signals) && signals.length === 4 &&
            signals.every((signal) => signal && Array.isArray(signal.frequency) &&
                signal.frequency.length === 2 && signal.frequency.every(inRange) &&
                Number.isInteger(signal.position) && signal.position >= 1 && signal.position <= 4 &&
                Number.isInteger(signal.digit) && signal.digit >= 0 && signal.digit <= 9) &&
            new Set(signals.map((signal) => signal.position)).size === 4 &&
            signals.every((signal, index) => signals.slice(index + 1).every((other) =>
                Math.max(...signal.frequency.map((value, axis) => Math.abs(value - other.frequency[axis]))) > TOLERANCE * 2));
    }

    function makeSequence(signal) {
        const steps = [];
        const digit = (colour, value) => {
            [...MORSE[value]].forEach((symbol, index) => {
                steps.push({ colour, symbol, duration: UNIT * (symbol === "." ? 1 : 3), first: index === 0 });
                if (index < 4) steps.push({ duration: UNIT });
            });
        };
        digit("blue", signal.position);
        steps.push({ duration: UNIT * 3 });
        digit("green", signal.digit);
        steps.push({ duration: UNIT * 7 });
        return steps;
    }

    window.OperationXmas.puzzles.set("bomb-disarm", {
        isReady: (puzzle) => validSignals(puzzle.signals),
        successMessage: () => "Bomb disarmed!",
        isValidState(puzzle, state) {
            return Boolean(state && Array.isArray(state.tuning) && state.tuning.length === 2 &&
                state.tuning.every(inRange) && Array.isArray(state.found) &&
                state.found.every((index) => Number.isInteger(index) && index >= 0 && index < puzzle.signals.length) &&
                new Set(state.found).size === state.found.length &&
                typeof state.entry === "string" && /^\d{0,4}$/.test(state.entry) &&
                typeof state.radioOpen === "boolean" && typeof state.soundEnabled === "boolean");
        },
        create({ puzzle, container, feedback, savedState, onProgress, isCompleted, onComplete }) {
            let tuning = savedState ? [...savedState.tuning] : [0, 0];
            const found = new Set(savedState ? savedState.found : []);
            let entry = savedState ? savedState.entry : "";
            let radioOpen = savedState ? savedState.radioOpen : false;
            let soundEnabled = savedState ? savedState.soundEnabled : true;
            let activeSignal = -1;
            let pulseTimer = null;
            let listeners;
            let root;
            let sliders;
            let input;
            let status;
            let lockLamp;
            let signalLamp;
            let lockText;
            let blueTrace;
            let greenTrace;
            let foundList;
            let meter;
            let radioButton;
            let radioBubble;
            let soundButton;
            let soundNote;
            let audio;
            let oscillator;
            let gain;
            let soundFailed = false;

            function announce(message, error = false) {
                status.textContent = message;
                status.classList.toggle("is-error", error);
            }

            function distance(signal) {
                return Math.max(...signal.frequency.map((value, axis) => Math.abs(value - tuning[axis])));
            }

            function signalIndex() {
                return puzzle.signals.findIndex((signal) => distance(signal) <= TOLERANCE);
            }

            function signalStrength() {
                const nearest = Math.min(...puzzle.signals.map((signal) =>
                    Math.hypot(...signal.frequency.map((value, axis) => value - tuning[axis]))));
                return 1 - Math.min(nearest / Math.SQRT2, 100) / 100;
            }

            function soundUnavailable(error) {
                console.warn("Bomb tuner sound is unavailable.", error);
                soundFailed = true;
                soundButton.disabled = true;
                soundButton.textContent = "SOUND UNAVAILABLE";
                soundButton.setAttribute("aria-pressed", "false");
                soundNote.textContent = "Sound is unavailable. Use the signal strength meter to tune.";
                if (gain && audio) gain.gain.setTargetAtTime(0, audio.currentTime, 0.02);
            }

            function updateSound(userGesture = false) {
                if (soundFailed) return;
                if (!soundEnabled || document.hidden || isCompleted()) {
                    if (gain && audio) gain.gain.setTargetAtTime(0, audio.currentTime, 0.02);
                    return;
                }
                if (!audio && !userGesture) return;
                try {
                    if (!audio) {
                        const AudioContext = window.AudioContext || window.webkitAudioContext;
                        if (!AudioContext) {
                            soundUnavailable(new Error("Web Audio is not supported by this browser."));
                            return;
                        }
                        audio = new AudioContext();
                        oscillator = audio.createOscillator();
                        gain = audio.createGain();
                        oscillator.type = "sine";
                        gain.gain.setValueAtTime(0, audio.currentTime);
                        oscillator.connect(gain);
                        gain.connect(audio.destination);
                        oscillator.start();
                    }
                    if (audio.state === "suspended" && userGesture) {
                        audio.resume().catch(soundUnavailable);
                    }
                    const strength = signalStrength();
                    oscillator.frequency.setTargetAtTime(160 + 900 * strength * strength, audio.currentTime, 0.03);
                    gain.gain.setTargetAtTime(activeSignal >= 0 ? 0 : 0.035, audio.currentTime, 0.02);
                    soundNote.textContent = activeSignal >= 0
                        ? "Signal locked: tuning sound is silent."
                        : "The tuning tone rises as both sliders approach a signal.";
                } catch (error) {
                    soundUnavailable(error);
                }
            }

            function stopPulses() {
                window.clearTimeout(pulseTimer);
                pulseTimer = null;
                signalLamp.classList.remove("is-blue", "is-green");
                signalLamp.setAttribute("aria-label", "Transmission LED: off");
            }

            function startPulses(index) {
                stopPulses();
                if (document.hidden || isCompleted()) return;
                const steps = makeSequence(puzzle.signals[index]);
                let stepIndex = 0;
                let blue = "";
                let green = "";
                blueTrace.textContent = "—";
                greenTrace.textContent = "—";
                const advance = () => {
                    const step = steps[stepIndex];
                    signalLamp.classList.remove("is-blue", "is-green");
                    if (step.colour) {
                        if (step.colour === "blue" && step.first) {
                            blue = "";
                            green = "";
                            greenTrace.textContent = "—";
                        }
                        if (step.colour === "green" && step.first) green = "";
                        if (step.colour === "blue") {
                            blue += step.symbol;
                            blueTrace.textContent = displayMorse(blue);
                        } else {
                            green += step.symbol;
                            greenTrace.textContent = displayMorse(green);
                        }
                        signalLamp.classList.add(`is-${step.colour}`);
                        signalLamp.setAttribute("aria-label",
                            `Transmission LED: ${step.colour} ${step.symbol === "." ? "dot" : "dash"}`);
                    } else {
                        signalLamp.setAttribute("aria-label", "Transmission LED: off");
                    }
                    stepIndex = (stepIndex + 1) % steps.length;
                    pulseTimer = window.setTimeout(advance, step.duration);
                };
                advance();
            }

            function renderFound() {
                root.querySelector(".bomb-found-count").textContent = `${found.size} / ${puzzle.signals.length} SIGNALS`;
                foundList.replaceChildren();
                [...found].forEach((index, order) => {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.dataset.recall = String(index);
                    button.textContent = `SIGNAL ${order + 1} · ${puzzle.signals[index].frequency.join(" / ")}`;
                    button.disabled = isCompleted();
                    foundList.appendChild(button);
                });
                if (!found.size) {
                    const empty = document.createElement("span");
                    empty.textContent = "No signals recorded yet.";
                    foundList.appendChild(empty);
                }
            }

            function tune(userGesture = false) {
                sliders.forEach((slider, axis) => {
                    slider.value = String(tuning[axis]);
                    root.querySelector(`[data-value="${axis}"]`).textContent = String(tuning[axis]).padStart(3, "0");
                });
                meter.value = 100 * signalStrength();
                const index = isCompleted() ? -1 : signalIndex();
                if (index !== activeSignal) {
                    activeSignal = index;
                    lockLamp.classList.toggle("is-locked", index >= 0);
                    lockLamp.setAttribute("aria-label", index >= 0 ? "Signal lock LED: green" : "Signal lock LED: off");
                    lockText.textContent = index >= 0 ? "SIGNAL LOCKED" : "SEARCHING FOR SIGNAL";
                    if (index >= 0) {
                        found.add(index);
                        renderFound();
                        announce("Signal locked. Watch the coloured Morse flashes.");
                        startPulses(index);
                    } else {
                        stopPulses();
                        blueTrace.textContent = "—";
                        greenTrace.textContent = "—";
                        announce("Adjust both sliders to find a signal. A higher tone means you are closer.");
                    }
                }
                updateSound(userGesture);
            }

            function updateEntry(value) {
                entry = value.replace(/\D/g, "").slice(0, 4);
                input.value = entry;
                input.removeAttribute("aria-invalid");
                onProgress();
            }

            function submit(event) {
                event.preventDefault();
                if (isCompleted()) return;
                if (found.size !== puzzle.signals.length) {
                    announce("Find all four signals before disarming the bomb.", true);
                } else if (entry.length !== 4) {
                    announce("Enter all four digits before checking the code.", true);
                    input.focus();
                } else {
                    const code = [...puzzle.signals].sort((a, b) => a.position - b.position)
                        .map((signal) => signal.digit).join("");
                    if (entry !== code) {
                        input.setAttribute("aria-invalid", "true");
                        announce("Code incorrect. Check the transmissions and try again.", true);
                        input.focus();
                    } else {
                        onComplete();
                    }
                }
            }

            return {
                getState: () => ({
                    tuning: [...tuning], found: [...found], entry, radioOpen, soundEnabled
                }),
                mount() {
                    root = document.createElement("section");
                    root.className = "bomb-device";
                    root.setAttribute("aria-label", "Bomb disarming console");
                    root.innerHTML = `
                        <svg class="bomb-wiring" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
                            <path class="wire-shadow" d="M-20 100 C200 100 130 290 360 270 S680 100 1020 120 M-20 570 C160 570 180 360 410 390 S740 590 1020 500 M20 -20 C230 170 320 60 510 210 S850 350 1020 260 M220 720 C180 520 520 570 570 420 S850 80 950 -20"/>
                            <path class="wire-red" d="M-20 100 C200 100 130 290 360 270 S680 100 1020 120"/>
                            <path class="wire-yellow" d="M-20 570 C160 570 180 360 410 390 S740 590 1020 500"/>
                            <path class="wire-blue" d="M20 -20 C230 170 320 60 510 210 S850 350 1020 260"/>
                            <path class="wire-green" d="M220 720 C180 520 520 570 570 420 S850 80 950 -20"/>
                        </svg>
                        <div class="bomb-header">
                            <div><p class="bomb-kicker">GIFT TEAM 5 / FIELD SYSTEMS</p><h3>BOMB CONTROL</h3></div>
                            <button class="bomb-radio" type="button" aria-expanded="false" aria-controls="bomb-radio-message" aria-label="Radio Santa for Morse code help"><span aria-hidden="true">▣</span> RADIO SANTA</button>
                        </div>
                        <aside class="bomb-radio-bubble" id="bomb-radio-message" hidden aria-label="Santa's Morse code reference">
                            <strong>SANTA / INCOMING MESSAGE</strong>
                            <p>Here is your Morse code reference, Agent:</p>
                            <table><caption class="bomb-sr-only">Morse code for digits zero to nine</caption><tbody></tbody></table>
                            <p>A dot is short; a dash is three times as long.</p>
                        </aside>
                        <p class="bomb-intro">Find four signals by tuning both sliders together. The lock LED turns green and the tuning tone stops when you find one.</p>
                        <div class="bomb-layout">
                            <section class="bomb-panel bomb-tuner" aria-labelledby="bomb-tuner-title">
                                <div class="bomb-panel-heading"><h4 id="bomb-tuner-title">01 / SIGNAL TUNER</h4><button class="bomb-sound" type="button" aria-pressed="true">SOUND ON</button></div>
                                <div class="bomb-leds">
                                    <div><span class="bomb-led bomb-lock-led" role="img" aria-label="Signal lock LED: off"></span><strong>LOCK</strong></div>
                                    <div><span class="bomb-led bomb-signal-led" role="img" aria-label="Transmission LED: off"></span><strong>MORSE</strong></div>
                                    <p class="bomb-lock-text" role="status" aria-live="polite">SEARCHING FOR SIGNAL</p>
                                </div>
                                <div class="bomb-trace" aria-label="Received Morse pulses">
                                    <p><span>BLUE</span> <output class="bomb-trace-blue" aria-live="off">—</output></p>
                                    <p><span>GREEN</span> <output class="bomb-trace-green" aria-live="off">—</output></p>
                                </div>
                                <div class="bomb-slider"><label for="bomb-frequency-a">FREQUENCY A <output data-value="0" aria-live="off">000</output></label><input id="bomb-frequency-a" type="range" min="0" max="100" step="1"></div>
                                <div class="bomb-slider"><label for="bomb-frequency-b">FREQUENCY B <output data-value="1" aria-live="off">000</output></label><input id="bomb-frequency-b" type="range" min="0" max="100" step="1"></div>
                                <label class="bomb-strength-label" for="bomb-strength">SIGNAL STRENGTH</label><progress id="bomb-strength" max="100" value="0"></progress>
                                <p class="bomb-sound-note" role="status">Sound starts when you move a slider.</p>
                                <div class="bomb-found"><strong class="bomb-found-count"></strong><p>Recorded frequencies (select to replay):</p><div class="bomb-found-list"></div></div>
                            </section>
                            <section class="bomb-panel bomb-keypad" aria-labelledby="bomb-keypad-title">
                                <h4 id="bomb-keypad-title">02 / DISARM CODE</h4>
                                <p>Work out the code from the four transmissions.</p>
                                <form class="bomb-code-form" novalidate>
                                    <label for="bomb-code">FOUR-DIGIT CODE</label>
                                    <input id="bomb-code" type="text" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="----" aria-describedby="bomb-status">
                                    <div class="bomb-key-grid" aria-label="Numeric keypad">
                                        <button type="button" data-digit="1">1</button><button type="button" data-digit="2">2</button><button type="button" data-digit="3">3</button>
                                        <button type="button" data-digit="4">4</button><button type="button" data-digit="5">5</button><button type="button" data-digit="6">6</button>
                                        <button type="button" data-digit="7">7</button><button type="button" data-digit="8">8</button><button type="button" data-digit="9">9</button>
                                        <button type="button" data-action="clear">CLEAR</button><button type="button" data-digit="0">0</button><button type="button" data-action="backspace" aria-label="Delete last digit">⌫</button>
                                    </div>
                                    <button class="bomb-submit" type="submit">DISARM BOMB</button>
                                </form>
                                <p class="bomb-status" id="bomb-status" role="status" aria-live="polite"></p>
                            </section>
                        </div>
                        <div class="bomb-footer"><span>CASING OPEN / SIGNAL INTERCEPT</span><span>NORTH POLE UPLINK</span></div>`;
                    container.appendChild(root);
                    sliders = [...root.querySelectorAll('input[type="range"]')];
                    input = root.querySelector("#bomb-code");
                    status = root.querySelector("#bomb-status");
                    lockLamp = root.querySelector(".bomb-lock-led");
                    signalLamp = root.querySelector(".bomb-signal-led");
                    lockText = root.querySelector(".bomb-lock-text");
                    blueTrace = root.querySelector(".bomb-trace-blue");
                    greenTrace = root.querySelector(".bomb-trace-green");
                    foundList = root.querySelector(".bomb-found-list");
                    meter = root.querySelector("#bomb-strength");
                    radioButton = root.querySelector(".bomb-radio");
                    radioBubble = root.querySelector(".bomb-radio-bubble");
                    soundButton = root.querySelector(".bomb-sound");
                    soundNote = root.querySelector(".bomb-sound-note");
                    root.querySelector("tbody").innerHTML = MORSE.slice(0, 5).map((code, index) =>
                        `<tr><th scope="row">${index}</th><td>${displayMorse(code)}</td><th scope="row">${index + 5}</th><td>${displayMorse(MORSE[index + 5])}</td></tr>`).join("");
                    input.value = entry;
                    radioButton.setAttribute("aria-expanded", String(radioOpen));
                    radioBubble.hidden = !radioOpen;
                    soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                    soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    if (soundFailed) {
                        soundButton.disabled = true;
                        soundButton.textContent = "SOUND UNAVAILABLE";
                        soundButton.setAttribute("aria-pressed", "false");
                        soundNote.textContent = "Sound is unavailable. Use the signal strength meter to tune.";
                    } else if (!soundEnabled) {
                        soundNote.textContent = "Tuning sound is muted.";
                    }
                    input.disabled = isCompleted();
                    sliders.forEach((slider) => { slider.disabled = isCompleted(); });
                    root.querySelectorAll(".bomb-key-grid button, .bomb-submit").forEach((button) => {
                        button.disabled = isCompleted();
                    });
                    if (isCompleted()) {
                        lockLamp.classList.add("is-locked");
                        lockLamp.setAttribute("aria-label", "Signal lock LED: green");
                        lockText.textContent = "BOMB DISARMED";
                        soundButton.disabled = true;
                        soundNote.textContent = "Tuning complete.";
                        announce("Bomb disarmed. The North Pole is safe.");
                    }
                    renderFound();
                    if (!isCompleted()) feedback.textContent = "";
                    listeners = new AbortController();
                    const { signal } = listeners;
                    sliders.forEach((slider, axis) => slider.addEventListener("input", () => {
                        tuning[axis] = Number(slider.value);
                        tune(true);
                        onProgress();
                    }, { signal }));
                    root.querySelector(".bomb-code-form").addEventListener("submit", submit, { signal });
                    input.addEventListener("input", () => updateEntry(input.value), { signal });
                    root.querySelector(".bomb-key-grid").addEventListener("click", (event) => {
                        const button = event.target.closest("button");
                        if (!button || isCompleted()) return;
                        if (button.dataset.digit !== undefined) updateEntry(entry + button.dataset.digit);
                        else if (button.dataset.action === "clear") updateEntry("");
                        else if (button.dataset.action === "backspace") updateEntry(entry.slice(0, -1));
                    }, { signal });
                    foundList.addEventListener("click", (event) => {
                        const button = event.target.closest("button[data-recall]");
                        if (!button || isCompleted()) return;
                        const index = Number(button.dataset.recall);
                        if (!found.has(index)) throw new Error("Cannot recall an undiscovered signal.");
                        const wasActive = activeSignal === index;
                        tuning = [...puzzle.signals[index].frequency];
                        tune(true);
                        if (wasActive && activeSignal === index) startPulses(index);
                        onProgress();
                    }, { signal });
                    radioButton.addEventListener("click", () => {
                        radioOpen = !radioOpen;
                        radioButton.setAttribute("aria-expanded", String(radioOpen));
                        radioBubble.hidden = !radioOpen;
                        onProgress();
                    }, { signal });
                    soundButton.addEventListener("click", () => {
                        soundEnabled = !soundEnabled;
                        soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                        soundButton.setAttribute("aria-pressed", String(soundEnabled));
                        soundNote.textContent = soundEnabled ? "Move a slider to hear the tuning tone." : "Tuning sound is muted.";
                        updateSound(soundEnabled);
                        onProgress();
                    }, { signal });
                    root.addEventListener("keydown", (event) => {
                        if (event.key.startsWith("Arrow")) event.stopPropagation();
                    }, { signal });
                    document.addEventListener("visibilitychange", () => {
                        if (document.hidden) stopPulses();
                        else if (activeSignal >= 0) startPulses(activeSignal);
                        updateSound();
                    }, { signal });
                    if (!isCompleted()) {
                        tune();
                        if (activeSignal < 0) announce("Adjust both sliders to find a signal. A higher tone means you are closer.");
                    } else {
                        sliders.forEach((slider, axis) => {
                            slider.value = String(tuning[axis]);
                            root.querySelector(`[data-value="${axis}"]`).textContent = String(tuning[axis]).padStart(3, "0");
                        });
                    }
                },
                unmount() {
                    stopPulses();
                    listeners.abort();
                    if (audio) {
                        audio.close().catch((error) => console.warn("Could not close bomb tuner audio.", error));
                        audio = null;
                        oscillator = null;
                        gain = null;
                    }
                    activeSignal = -1;
                }
            };
        }
    });
})();
