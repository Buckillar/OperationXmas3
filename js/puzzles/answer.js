(() => {
    window.OperationXmas.puzzles.set("answer", {
        isReady: (puzzle) => Boolean(puzzle.prompt?.trim() && puzzle.answer?.trim()),
        successMessage: () => "Puzzle solved.",
        create({ puzzle, container, feedback, isCompleted, onComplete }) {
            let form;

            function submit(event) {
                event.preventDefault();
                const answer = form.elements.answer.value.trim().toLowerCase();
                if (answer !== puzzle.answer.trim().toLowerCase()) {
                    feedback.textContent = "That answer does not unlock the next chapter yet.";
                    feedback.classList.add("is-error");
                    return;
                }
                onComplete();
            }

            return {
                mount() {
                    container.innerHTML = `
                        <form id="puzzle-form">
                            <label for="puzzle-answer">Your answer</label>
                            <div class="puzzle-answer-row">
                                <input id="puzzle-answer" name="answer" type="text" autocomplete="off" required>
                                <button class="button button-primary" type="submit">Submit answer <span aria-hidden="true">&#8594;</span></button>
                            </div>
                        </form>`;
                    form = container.querySelector("form");
                    form.hidden = isCompleted();
                    form.addEventListener("submit", submit);
                },
                unmount() {
                    form.removeEventListener("submit", submit);
                }
            };
        }
    });
})();
