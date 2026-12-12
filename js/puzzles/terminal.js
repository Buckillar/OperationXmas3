(() => {
    const normalise = (answer) => answer.trim().toLowerCase();

    window.OperationXmas.puzzles.set("terminal", {
        isReady: (puzzle) => Number.isInteger(puzzle.totalParts) && puzzle.totalParts > 0 &&
            Array.isArray(puzzle.steps) && puzzle.steps.length > 0 && puzzle.steps.length <= puzzle.totalParts &&
            puzzle.steps.every((step) => Boolean(step.title?.trim() && step.instruction?.trim() && step.answer?.trim())),
        successMessage: () => "All security tests passed. Clearance granted!",
        isValidState(puzzle, state) {
            return Boolean(state && Number.isInteger(state.passed) && state.passed >= 0 &&
                state.passed <= puzzle.steps.length && typeof state.draft === "string" && state.draft.length <= 100 &&
                (state.passed < puzzle.steps.length || state.draft === ""));
        },
        create({ puzzle, container, feedback, savedState, onProgress, isCompleted, onComplete }) {
            let passed = savedState?.passed || 0;
            let draft = savedState?.draft || "";
            let timer = null;
            let listeners;
            let screen;
            let form;
            let input;
            let status;
            let loading;
            let bar;
            let loadingValue;
            let waiting;

            function announce(message, error = false) {
                status.textContent = message;
                feedback.textContent = message;
                feedback.classList.toggle("is-error", error);
            }

            function render(focus = false) {
                const complete = isCompleted();
                const step = puzzle.steps[passed];
                screen.classList.remove("is-error");
                screen.setAttribute("aria-busy", "false");
                loading.hidden = true;
                form.hidden = complete || !step;
                waiting.hidden = !complete && Boolean(step);
                screen.querySelector("#terminal-count").textContent =
                    `${passed} / ${puzzle.totalParts} TESTS PASSED`;
                if (complete) {
                    waiting.textContent = "CLEARANCE GRANTED. You may remain aboard the train.";
                } else if (!step) {
                    waiting.textContent = `TEST ${passed + 1} OFFLINE. The remaining tests have not been added yet. Your progress is saved; clearance remains locked.`;
                    announce(`Test ${passed} passed. Awaiting the remaining security tests.`);
                } else {
                    screen.querySelector("#terminal-part").textContent = `TEST ${passed + 1} / ${puzzle.totalParts}`;
                    screen.querySelector("#terminal-title").textContent = step.title;
                    screen.querySelector("#terminal-instruction").textContent = step.instruction;
                    const words = screen.querySelector("#terminal-words");
                    words.hidden = !step.words?.length;
                    words.replaceChildren(...(step.words || []).map((word) => {
                        const item = document.createElement("li");
                        item.textContent = word;
                        return item;
                    }));
                    input.value = draft;
                    input.disabled = false;
                    input.removeAttribute("aria-invalid");
                    form.querySelector("button").disabled = false;
                    announce("Awaiting your answer. Enter it below and press Return.");
                    if (focus) input.focus();
                }
                if (focus && form.hidden) waiting.focus();
            }

            function finishTransition() {
                window.clearInterval(timer);
                timer = null;
                if (passed === puzzle.totalParts) {
                    onComplete();
                } else {
                    render(true);
                }
            }

            function submit(event) {
                event.preventDefault();
                if (timer !== null || isCompleted() || !puzzle.steps[passed]) return;
                if (normalise(input.value) !== normalise(puzzle.steps[passed].answer)) {
                    screen.classList.remove("is-error");
                    // Restart the short rejection animation on every failed attempt.
                    void screen.offsetWidth;
                    screen.classList.add("is-error");
                    input.setAttribute("aria-invalid", "true");
                    announce(input.value.trim() ? "ANSWER REJECTED. Incorrect answer. Please try again."
                        : "NO ANSWER RECEIVED. Type an answer and try again.", true);
                    input.focus();
                    input.select();
                    return;
                }
                passed += 1;
                draft = "";
                screen.classList.remove("is-error");
                input.removeAttribute("aria-invalid");
                input.disabled = true;
                form.querySelector("button").disabled = true;
                screen.setAttribute("aria-busy", "true");
                loading.hidden = false;
                loading.querySelector("label").textContent = passed === puzzle.totalParts
                    ? "VERIFYING FINAL CLEARANCE" : "LOADING NEXT SECURITY RECORD";
                bar.value = 0;
                loadingValue.textContent = "0%";
                announce(`TEST ${passed} PASSED. Processing clearance...`);
                onProgress();
                const start = performance.now();
                timer = window.setInterval(() => {
                    const percent = Math.min(100, Math.floor((performance.now() - start) / 12));
                    bar.value = percent;
                    loadingValue.textContent = `${percent}%`;
                    if (percent === 100) finishTransition();
                }, 60);
            }

            return {
                getState: () => ({ passed, draft }),
                mount() {
                    if (isCompleted()) {
                        passed = puzzle.totalParts;
                        draft = "";
                    }
                    container.innerHTML = `
                        <div class="security-monitor">
                            <div class="security-screen" id="security-screen">
                                <div class="terminal-header"><span>PENGUIN RAIL / SECURITY OS 84</span><span id="terminal-count"></span></div>
                                <p class="terminal-connection">ROBOT OFFICER CONNECTED / CLEARANCE REQUIRED</p>
                                <form id="terminal-form" novalidate>
                                    <p class="terminal-part" id="terminal-part"></p>
                                    <h3 id="terminal-title"></h3>
                                    <p id="terminal-instruction"></p>
                                    <ul id="terminal-words" aria-label="Puzzle word list"></ul>
                                    <label for="terminal-answer">YOUR ANSWER</label>
                                    <div class="terminal-answer-row"><span aria-hidden="true">&gt;</span>
                                        <input id="terminal-answer" name="answer" type="text" maxlength="100" autocomplete="off" spellcheck="false" aria-describedby="terminal-status">
                                        <button type="submit">ENTER / RETURN</button>
                                    </div>
                                </form>
                                <div id="terminal-loading" class="terminal-loading" hidden>
                                    <label for="terminal-progress">LOADING NEXT SECURITY RECORD</label>
                                    <div><progress id="terminal-progress" value="0" max="100"></progress><span id="terminal-loading-value">0%</span></div>
                                </div>
                                <p id="terminal-waiting" class="terminal-waiting" tabindex="-1" hidden></p>
                                <p id="terminal-status" class="terminal-status" role="status" aria-live="polite"></p>
                            </div>
                            <div class="terminal-bezel" aria-hidden="true"><span>PENGUIN SYSTEMS / CRT-03</span><span class="terminal-power"></span></div>
                        </div>`;
                    screen = container.querySelector("#security-screen");
                    form = screen.querySelector("#terminal-form");
                    input = screen.querySelector("#terminal-answer");
                    status = screen.querySelector("#terminal-status");
                    loading = screen.querySelector("#terminal-loading");
                    bar = screen.querySelector("#terminal-progress");
                    loadingValue = screen.querySelector("#terminal-loading-value");
                    waiting = screen.querySelector("#terminal-waiting");
                    listeners = new AbortController();
                    const { signal } = listeners;
                    form.addEventListener("submit", submit, { signal });
                    input.addEventListener("input", () => {
                        draft = input.value;
                        input.removeAttribute("aria-invalid");
                        screen.classList.remove("is-error");
                        onProgress();
                    }, { signal });
                    screen.addEventListener("keydown", (event) => {
                        if (event.key.startsWith("Arrow")) event.stopPropagation();
                    }, { signal });
                    render();
                    // A refresh or navigation during loading must not require a passed test again.
                    if (passed === puzzle.totalParts && !isCompleted()) onComplete();
                },
                unmount() {
                    window.clearInterval(timer);
                    timer = null;
                    listeners.abort();
                }
            };
        }
    });
})();
