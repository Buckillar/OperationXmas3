(() => {
    function buildCells(puzzle) {
        const cells = new Map();
        for (const entry of puzzle.entries) {
            [...entry.answer].forEach((letter, offset) => {
                const row = entry.row + (entry.direction === "down" ? offset : 0);
                const column = entry.column + (entry.direction === "across" ? offset : 0);
                const key = `${row}:${column}`;
                const cell = cells.get(key) || { key, row, column, letter, entries: [] };
                if (cell.letter !== letter) throw new Error(`Conflicting crossword letters at ${key}.`);
                cell.entries.push(entry);
                if (offset === 0) cell.number = entry.number;
                cells.set(key, cell);
            });
        }
        return [...cells.values()].sort((a, b) => a.row - b.row || a.column - b.column);
    }

    const normaliseStation = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();

    window.OperationXmas.puzzles.set("crossword", {
        isReady: (puzzle) => Boolean(puzzle.entries?.length && puzzle.map && puzzle.hint && puzzle.station),
        successMessage: () => "Destination confirmed. Gift Team 5 has its next lead!",
        isValidState(puzzle, state) {
            const cells = buildCells(puzzle);
            return Boolean(state && Array.isArray(state.letters) && state.letters.length === cells.length &&
                state.letters.every((letter) => typeof letter === "string" && /^[A-Z]?$/.test(letter)) &&
                typeof state.solved === "boolean" &&
                (!state.solved || cells.every((cell, index) => state.letters[index] === cell.letter)) &&
                ["website", "map"].includes(state.view) &&
                typeof state.station === "string" && state.station.length <= 80);
        },
        create({ puzzle, container, feedback, savedState, onProgress, isCompleted, onComplete }) {
            const cells = buildCells(puzzle);
            const positions = new Map(cells.map((cell, index) => [cell.key, index]));
            let letters = savedState ? [...savedState.letters] : cells.map(() => "");
            let solved = savedState?.solved || isCompleted();
            let view = savedState?.view || "website";
            let station = savedState?.station || "";
            let direction = "across";
            let listeners;
            let root;
            let inputs;
            let hint;
            let mapHint;
            let stationForm;
            let directionButton;
            let puzzleMusic;

            function say(message, error = false) {
                feedback.textContent = message;
                feedback.classList.toggle("is-error", error);
            }

            function updateGate() {
                hint.hidden = !solved;
                mapHint.hidden = !solved;
                stationForm.hidden = !solved || isCompleted();
                inputs.forEach((input) => { input.disabled = solved; });
                root.querySelector("#crossword-check").disabled = solved;
                directionButton.disabled = solved;
            }

            function switchView(next) {
                view = next;
                root.querySelectorAll("[data-view]").forEach((button) => {
                    button.setAttribute("aria-pressed", String(button.dataset.view === view));
                });
                root.querySelector("#crossword-website").hidden = view !== "website";
                root.querySelector("#crossword-map").hidden = view !== "map";
            }

            function focusCell(row, column) {
                const index = positions.get(`${row}:${column}`);
                if (index !== undefined) inputs[index].focus();
            }

            function advance(index, step) {
                const cell = cells[index];
                focusCell(cell.row + (direction === "down" ? step : 0),
                    cell.column + (direction === "across" ? step : 0));
            }

            function editCell(event) {
                const index = Number(event.target.dataset.cell);
                const value = event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
                event.target.value = value;
                letters[index] = value;
                inputs.forEach((input) => input.removeAttribute("aria-invalid"));
                onProgress();
                if (value) advance(index, 1);
            }

            function moveCell(event) {
                const index = Number(event.target.dataset.cell);
                const cell = cells[index];
                const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
                if (moves[event.key]) {
                    event.preventDefault();
                    direction = event.key === "ArrowUp" || event.key === "ArrowDown" ? "down" : "across";
                    directionButton.textContent = `Typing: ${direction}`;
                    const [dr, dc] = moves[event.key];
                    focusCell(cell.row + dr, cell.column + dc);
                } else if (event.key === "Backspace" && !event.target.value) {
                    event.preventDefault();
                    advance(index, -1);
                } else if (event.key === "Enter") {
                    event.preventDefault();
                    direction = direction === "across" ? "down" : "across";
                    directionButton.textContent = `Typing: ${direction}`;
                }
            }

            function checkCrossword(event) {
                event.preventDefault();
                if (solved) return;
                const incorrect = cells.findIndex((cell, index) => letters[index] !== cell.letter);
                if (incorrect !== -1) {
                    const empty = letters.some((letter) => !letter);
                    say(empty ? `There are still empty squares. Solve all ${puzzle.entries.length} clues, then check again.`
                        : "Some letters are not correct yet. Check your clues and crossings.", true);
                    inputs.forEach((input, index) => {
                        input.setAttribute("aria-invalid", String(Boolean(letters[index]) && letters[index] !== cells[index].letter));
                    });
                    inputs[incorrect].focus();
                    return;
                }
                solved = true;
                updateGate();
                hint.classList.add("is-revealed");
                say("Crossword complete! A red alert has appeared on the website.");
                hint.focus();
                onProgress();
            }

            function submitStation(event) {
                event.preventDefault();
                if (!solved || isCompleted()) return;
                if (normaliseStation(station) !== normaliseStation(puzzle.station)) {
                    say("That station is not the destination. Check the hidden message against the map.", true);
                    return;
                }
                onComplete();
            }

            return {
                getState: () => ({ letters: [...letters], solved, view, station }),
                mount() {
                    if (isCompleted()) {
                        solved = true;
                        letters = cells.map((cell) => cell.letter);
                    }
                    container.innerHTML = `
                        <div class="crossword-puzzle">
                            <div class="crossword-switch" role="group" aria-label="View evidence">
                                <button type="button" class="button button-secondary" data-view="website" aria-controls="crossword-website">Laptop website</button>
                                <button type="button" class="button button-secondary" data-view="map" aria-controls="crossword-map">Underground map</button>
                                <button type="button" class="puzzle-music" aria-pressed="false">MUSIC OFF</button>
                            </div>
                            <section id="crossword-website" class="crossword-laptop" aria-label="Laptop crossword website">
                                <div class="crossword-browser"><span aria-hidden="true">&#9679; &#9679; &#9679;</span> northpole.local / christmas-crossword</div>
                                <div class="crossword-page">
                                    <p class="crossword-masthead">THE CHRISTMAS FILM CROSSWORD</p>
                                    <h3>A little festive head-scratching</h3>
                                    <p>${puzzle.entries.length} festive film questions. One hidden message. Enter multi-word answers without spaces; the numbers in brackets show the length of each word.</p>
                                    <aside id="crossword-hint" class="crossword-hint" tabindex="-1" aria-labelledby="crossword-hint-title" hidden>
                                        <div class="crossword-alert-header"><span aria-hidden="true">&#9888;</span> INCOMING TRANSMISSION <span class="crossword-alert-status">DECRYPTED</span></div>
                                        <div class="crossword-alert-content">
                                            <h3 id="crossword-hint-title">Hidden message unlocked</h3>
                                            <p></p>
                                        </div>
                                    </aside>
                                    <form id="crossword-form">
                                        <div class="crossword-layout">
                                            <div>
                                                <div class="crossword-grid-scroll" role="region" aria-label="Scrollable crossword grid" tabindex="0">
                                                    <div id="crossword-grid" class="crossword-grid" role="group" aria-label="Christmas film crossword" aria-describedby="crossword-help"></div>
                                                </div>
                                                <button type="button" class="crossword-direction" id="crossword-direction">Typing: across</button>
                                                <button class="button button-primary" id="crossword-check" type="submit">Check crossword</button>
                                            </div>
                                            <div id="crossword-clues" class="crossword-clues"></div>
                                        </div>
                                        <p id="crossword-help">Select a clue to start typing. Letters advance automatically. Arrow keys move between adjacent squares; Enter switches across/down. Backspace clears a letter or moves back from an empty square.</p>
                                    </form>
                                </div>
                            </section>
                            <section id="crossword-map" aria-label="Photographed London Underground map" hidden>
                                <h3>Evidence / London Underground</h3>
                                <label for="crossword-zoom">Map zoom</label>
                                <input id="crossword-zoom" type="range" min="100" max="400" step="25" value="100">
                                <output for="crossword-zoom" id="crossword-zoom-value">100%</output>
                                <button type="button" class="button button-secondary" id="crossword-full-size">Full resolution</button>
                                <p>Zoom in and scroll the picture to read station names. Switch back to the laptop whenever you like.</p>
                                <p id="crossword-map-hint" class="crossword-map-hint" hidden><strong>Decrypted message:</strong> <span></span></p>
                                <p id="crossword-map-error" class="notice" role="alert" hidden>The map could not be loaded. Check that the supplied map image is available, then reload the page.</p>
                                <div class="crossword-map-scroll" tabindex="0" role="region" aria-label="Scrollable Tube map">
                                    <img id="crossword-map-image" alt="London Underground map, 2026, showing coloured routes, station names and interchanges.">
                                </div>
                            </section>
                            <form id="crossword-station" class="crossword-station" hidden>
                                <label for="crossword-destination">Which Underground station is your destination?</label>
                                <div class="puzzle-answer-row">
                                    <input id="crossword-destination" name="station" type="text" autocomplete="off" maxlength="80" required>
                                    <button class="button button-primary" type="submit">Confirm destination</button>
                                </div>
                            </form>
                        </div>`;
                    root = container.firstElementChild;
                    puzzleMusic = window.OperationXmas.puzzleMusic.mount(root.querySelector(".puzzle-music"));
                    listeners = new AbortController();
                    const { signal } = listeners;
                    hint = root.querySelector("#crossword-hint");
                    hint.querySelector("p").textContent = puzzle.hint;
                    mapHint = root.querySelector("#crossword-map-hint");
                    mapHint.querySelector("span").textContent = puzzle.hint;
                    stationForm = root.querySelector("#crossword-station");
                    directionButton = root.querySelector("#crossword-direction");
                    directionButton.textContent = `Typing: ${direction}`;
                    const grid = root.querySelector("#crossword-grid");
                    grid.style.setProperty("--crossword-columns", puzzle.columns);
                    const cellMap = new Map(cells.map((cell, index) => [cell.key, index]));
                    inputs = [];
                    for (let row = 0; row < puzzle.rows; row += 1) {
                        for (let column = 0; column < puzzle.columns; column += 1) {
                            const square = document.createElement("div");
                            square.className = "crossword-square";
                            const index = cellMap.get(`${row}:${column}`);
                            if (index !== undefined) {
                                const cell = cells[index];
                                if (cell.number) {
                                    const number = document.createElement("span");
                                    number.textContent = cell.number;
                                    number.setAttribute("aria-hidden", "true");
                                    square.append(number);
                                }
                                const input = document.createElement("input");
                                input.type = "text";
                                input.maxLength = 1;
                                input.autocomplete = "off";
                                input.spellcheck = false;
                                input.setAttribute("autocapitalize", "characters");
                                input.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}; ${cell.entries.map((entry) => `${entry.number} ${entry.direction}`).join(" and ")}`);
                                input.dataset.cell = index;
                                input.value = letters[index];
                                input.addEventListener("focus", () => {
                                    if (!cell.entries.some((entry) => entry.direction === direction)) {
                                        direction = cell.entries[0].direction;
                                        directionButton.textContent = `Typing: ${direction}`;
                                    }
                                    input.select();
                                }, { signal });
                                input.addEventListener("input", editCell, { signal });
                                input.addEventListener("keydown", moveCell, { signal });
                                inputs[index] = input;
                                square.append(input);
                            } else {
                                square.classList.add("is-block");
                                square.setAttribute("aria-hidden", "true");
                            }
                            grid.append(square);
                        }
                    }
                    const clues = root.querySelector("#crossword-clues");
                    for (const heading of ["across", "down"]) {
                        const title = document.createElement("h4");
                        title.textContent = heading;
                        clues.append(title);
                        for (const entry of puzzle.entries.filter((item) => item.direction === heading)) {
                            const button = document.createElement("button");
                            button.type = "button";
                            button.textContent = `${entry.number}. ${entry.clue}`;
                            button.addEventListener("click", () => {
                                if (solved) return;
                                direction = heading;
                                directionButton.textContent = `Typing: ${direction}`;
                                focusCell(entry.row, entry.column);
                            }, { signal });
                            clues.append(button);
                        }
                    }
                    directionButton.addEventListener("click", () => {
                        direction = direction === "across" ? "down" : "across";
                        directionButton.textContent = `Typing: ${direction}`;
                    }, { signal });
                    root.addEventListener("keydown", (event) => {
                        if (event.key.startsWith("Arrow")) event.stopPropagation();
                    }, { signal });
                    root.querySelectorAll("[data-view]").forEach((button) => {
                        button.addEventListener("click", () => { switchView(button.dataset.view); onProgress(); }, { signal });
                    });
                    root.querySelector("#crossword-form").addEventListener("submit", checkCrossword, { signal });
                    const destination = root.querySelector("#crossword-destination");
                    destination.value = station;
                    destination.addEventListener("input", () => { station = destination.value; onProgress(); }, { signal });
                    stationForm.addEventListener("submit", submitStation, { signal });
                    const image = root.querySelector("#crossword-map-image");
                    image.addEventListener("error", () => {
                        console.error(`Could not load crossword map: ${puzzle.map}`);
                        root.querySelector("#crossword-map-error").hidden = false;
                    }, { signal });
                    image.src = puzzle.map;
                    const zoom = root.querySelector("#crossword-zoom");
                    function updateZoom() {
                        image.style.width = `${zoom.value}%`;
                        root.querySelector("#crossword-zoom-value").textContent = `${zoom.value}%`;
                    }
                    zoom.addEventListener("input", updateZoom, { signal });
                    root.querySelector("#crossword-full-size").addEventListener("click", () => {
                        const width = root.querySelector(".crossword-map-scroll").clientWidth;
                        const percent = Math.max(100, Math.ceil(image.naturalWidth / width * 4) * 25);
                        zoom.max = Math.max(400, percent);
                        zoom.value = percent;
                        updateZoom();
                    }, { signal });
                    switchView(view);
                    updateGate();
                    if (solved && !isCompleted()) say("Crossword complete! Use the hidden message and map to find your destination.");
                },
                unmount() {
                    puzzleMusic?.unmount();
                    listeners.abort();
                }
            };
        }
    });
})();
