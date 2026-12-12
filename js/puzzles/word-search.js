(() => {
    function getSelection(puzzle, start, end) {
        const size = puzzle.grid[0].length;
        const startRow = Math.floor(start / size);
        const startColumn = start % size;
        const rowDelta = Math.floor(end / size) - startRow;
        const columnDelta = end % size - startColumn;
        const straight = rowDelta === 0 || columnDelta === 0 || Math.abs(rowDelta) === Math.abs(columnDelta);
        const path = [];
        if (straight) {
            const steps = Math.max(Math.abs(rowDelta), Math.abs(columnDelta));
            for (let step = 0; step <= steps; step += 1) {
                path.push((startRow + Math.sign(rowDelta) * step) * size + startColumn + Math.sign(columnDelta) * step);
            }
        }
        const letters = path.map((position) => puzzle.grid[Math.floor(position / size)][position % size]).join("");
        const reversed = [...letters].reverse().join("");
        return { path, straight, word: puzzle.words.find((target) => target === letters || target === reversed) };
    }

    window.OperationXmas.puzzles.set("word-search", {
        isReady: () => true,
        successMessage: (puzzle) => `All ${puzzle.words.length} festive words found. Data drive decrypted!`,
        isValidState(puzzle, state) {
            if (!Array.isArray(state)) return false;
            const words = new Set();
            for (const entry of state) {
                if (!Array.isArray(entry) || entry.length !== 2 ||
                    !entry.every((index) => Number.isInteger(index) && index >= 0 && index < puzzle.grid.length * puzzle.grid[0].length)) return false;
                const { word } = getSelection(puzzle, ...entry);
                if (!word || words.has(word)) return false;
                words.add(word);
            }
            return true;
        },
        create({ puzzle, container, feedback, isCompleted, onComplete, savedState, onProgress }) {
            const found = new Map();
            for (const [start, end] of savedState || []) {
                const { word, path } = getSelection(puzzle, start, end);
                found.set(word, path);
            }
            let grid;
            let selectedLetter = null;
            let selectionTimer = null;
            let soundButton;
            let audio;
            let soundEnabled = true;
            let puzzleMusic;

            function toggleSound() {
                soundEnabled = !soundEnabled;
                soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                soundButton.setAttribute("aria-pressed", String(soundEnabled));
            }

            function soundUnavailable(error) {
                console.warn("Word search sound is unavailable.", error);
                soundEnabled = false;
                soundButton.disabled = true;
                soundButton.textContent = "SOUND UNAVAILABLE";
                soundButton.setAttribute("aria-pressed", "false");
            }

            function playSound(type) {
                if (!soundEnabled) return;
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (!AudioContext) {
                    soundUnavailable(new Error("Web Audio is not supported by this browser."));
                    return;
                }
                try {
                    if (!audio) audio = new AudioContext();
                    if (audio.state === "suspended") audio.resume().catch(soundUnavailable);
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();
                    const now = audio.currentTime;
                    const settings = {
                        select: { type: "sine", start: 440, end: 520, volume: 0.045, duration: 0.08 },
                        found: { type: "sine", start: 660, end: 880, volume: 0.08, duration: 0.22 },
                        error: { type: "square", start: 180, end: 130, volume: 0.025, duration: 0.18 },
                        complete: { type: "sine", start: 523, end: 1047, volume: 0.09, duration: 0.45 }
                    }[type];
                    oscillator.type = settings.type;
                    oscillator.frequency.setValueAtTime(settings.start, now);
                    oscillator.frequency.exponentialRampToValueAtTime(settings.end, now + settings.duration);
                    gain.gain.setValueAtTime(0.0001, now);
                    gain.gain.exponentialRampToValueAtTime(settings.volume, now + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
                    oscillator.connect(gain);
                    gain.connect(audio.destination);
                    oscillator.addEventListener("ended", () => {
                        oscillator.disconnect();
                        gain.disconnect();
                    }, { once: true });
                    oscillator.start(now);
                    oscillator.stop(now + settings.duration);
                } catch (error) {
                    soundUnavailable(error);
                }
            }

            function resetSelection() {
                window.clearTimeout(selectionTimer);
                selectionTimer = null;
                selectedLetter = null;
                grid.querySelectorAll(".is-selected, .is-error").forEach((cell) => {
                    cell.classList.remove("is-selected", "is-error");
                    cell.setAttribute("aria-pressed", String(cell.classList.contains("is-found")));
                });
            }

            function render() {
                const foundCells = new Set([...found.values()].flat());
                const cells = document.createDocumentFragment();
                puzzle.grid.forEach((row, rowIndex) => {
                    [...row].forEach((letter, columnIndex) => {
                        const index = rowIndex * row.length + columnIndex;
                        const cell = document.createElement("button");
                        cell.type = "button";
                        cell.className = "word-search-cell";
                        cell.textContent = letter;
                        cell.dataset.index = index;
                        cell.tabIndex = index === 0 ? 0 : -1;
                        cell.classList.toggle("is-found", foundCells.has(index));
                        cell.setAttribute("aria-pressed", String(foundCells.has(index)));
                        cell.setAttribute("aria-label", `${letter}, row ${rowIndex + 1}, column ${columnIndex + 1}`);
                        cell.disabled = isCompleted();
                        cells.append(cell);
                    });
                });
                grid.style.setProperty("--grid-size", puzzle.grid[0].length);
                grid.replaceChildren(cells);
                container.querySelector("#word-search-words").replaceChildren(...[...found.keys()].map((word) => {
                    const item = document.createElement("li");
                    item.textContent = word;
                    item.classList.add("is-found");
                    item.setAttribute("aria-label", `${word}, found`);
                    return item;
                }));
                container.querySelector("#word-search-count").textContent = `${found.size} / ${puzzle.words.length} found`;
            }

            function focusCell(index) {
                grid.querySelector('[tabindex="0"]')?.setAttribute("tabindex", "-1");
                const cell = grid.children[index];
                cell.tabIndex = 0;
                cell.focus();
            }

            function selectCell(event) {
                const cell = event.target.closest("button");
                if (!cell || selectionTimer !== null || isCompleted()) return;
                const index = Number(cell.dataset.index);
                focusCell(index);
                feedback.classList.remove("is-error");
                if (selectedLetter === null) {
                    selectedLetter = index;
                    cell.classList.add("is-selected");
                    cell.setAttribute("aria-pressed", "true");
                    feedback.textContent = `Starting at ${cell.textContent}. Now select the last letter.`;
                    playSound("select");
                    return;
                }

                const { word, path, straight } = getSelection(puzzle, selectedLetter, index);
                if (word) {
                    resetSelection();
                    if (found.has(word)) {
                        feedback.textContent = `${word} is already found. Look for another word.`;
                        return;
                    }
                    found.set(word, path);
                    if (found.size === puzzle.words.length) {
                        playSound("complete");
                        onComplete();
                        feedback.tabIndex = -1;
                        feedback.focus();
                    } else {
                        render();
                        focusCell(index);
                        feedback.textContent = `${word} found! ${found.size} of ${puzzle.words.length} words decrypted.`;
                        playSound("found");
                        onProgress();
                    }
                    return;
                }

                const wrongCells = straight ? path : [selectedLetter, index];
                wrongCells.forEach((position) => grid.children[position].classList.add("is-error"));
                feedback.classList.add("is-error");
                feedback.textContent = `That selection is not one of the ${puzzle.words.length} festive words. Try again.`;
                playSound("error");
                selectionTimer = window.setTimeout(resetSelection, 700);
            }

            function moveFocus(event) {
                const cell = event.target.closest("button");
                if (!cell) return;
                const index = Number(cell.dataset.index);
                const size = puzzle.grid[0].length;
                const column = index % size;
                let target = index;
                if (event.key === "ArrowRight" && column < size - 1) target += 1;
                if (event.key === "ArrowLeft" && column > 0) target -= 1;
                if (event.key === "ArrowDown" && index + size < grid.children.length) target += size;
                if (event.key === "ArrowUp" && index >= size) target -= size;
                if (event.key === "Escape" && selectionTimer === null) {
                    resetSelection();
                    feedback.textContent = "Selection cleared. Choose the first letter of a word.";
                }
                if (event.key.startsWith("Arrow") || event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    focusCell(target);
                }
            }

            return {
                getState() {
                    return [...found.values()].map((path) => [path[0], path[path.length - 1]]);
                },
                mount() {
                    container.innerHTML = `
                        <div class="puzzle-laptop" id="word-search">
                            <div class="laptop-lid">
                                <div class="laptop-camera" aria-hidden="true"></div>
                                <div class="laptop-screen">
                                    <div class="laptop-toolbar"><span>GT5 / AIR-GAPPED TERMINAL</span><span>DATA DRIVE CONNECTED</span></div>
                                    <div class="word-search-heading">
                                        <h3>Festive decryption</h3>
                                        <div class="word-search-heading-actions">
                                            <span id="word-search-count"></span>
                                            <button class="word-search-sound" type="button" aria-pressed="true">SOUND ON</button>
                                            <button class="puzzle-music" type="button" aria-pressed="false">MUSIC OFF</button>
                                        </div>
                                    </div>
                                    <p class="word-search-help" id="word-search-help"></p>
                                    <div class="word-search-layout">
                                        <div id="word-search-grid" class="word-search-grid" role="group" aria-label="Christmas word search" aria-describedby="word-search-help"></div>
                                        <div class="word-search-targets">
                                            <h4>Words found</h4>
                                            <ul id="word-search-words"></ul>
                                        </div>
                                    </div>
                                </div>
                                <div class="laptop-brand" aria-hidden="true">GIFT TEAM 5</div>
                            </div>
                            <div class="laptop-base" aria-hidden="true"></div>
                        </div>`;
                    container.querySelector("#word-search-help").textContent = `Find ${puzzle.words.length} festive words. Each word is revealed in the side panel only after you find it. Click the first and last letter of a word, in either order. Look across, down and diagonally, including backwards. Keyboard: use arrow keys to move, Enter or Space to select, and Escape to cancel.`;
                    grid = container.querySelector("#word-search-grid");
                    soundButton = container.querySelector(".word-search-sound");
                    puzzleMusic = window.OperationXmas.puzzleMusic.mount(container.querySelector(".puzzle-music"));
                    soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                    soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    soundButton.addEventListener("click", toggleSound);
                    render();
                    grid.addEventListener("click", selectCell);
                    grid.addEventListener("keydown", moveFocus);
                },
                unmount() {
                    puzzleMusic?.unmount();
                    resetSelection();
                    grid.removeEventListener("click", selectCell);
                    grid.removeEventListener("keydown", moveFocus);
                    soundButton.removeEventListener("click", toggleSound);
                    if (audio) {
                        audio.close().catch((error) => console.warn("Could not close word search audio.", error));
                        audio = null;
                    }
                }
            };
        }
    });
})();
