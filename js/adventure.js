const { chapters, puzzles } = window.OperationXmas;
const player = document.getElementById("adventure-player");
const storyView = document.getElementById("story-view");
const puzzleView = document.getElementById("puzzle-view");
const previous = document.getElementById("previous");
const next = document.getElementById("next");
const nextLabel = document.getElementById("next-label");
const nextArrow = document.getElementById("next-arrow");
const puzzleContainer = document.getElementById("puzzle-content");
const puzzleFeedback = document.getElementById("puzzle-feedback");
const continueChapter = document.getElementById("continue-chapter");
const continueLabel = document.getElementById("continue-label");
const continueArrow = document.getElementById("continue-arrow");
const puzzleInstances = new Map();
const completedChapters = new Set();
const savedPuzzleStates = new Map();
const storageKey = `operation-xmas-3:${window.location.pathname}:progress`;
const chapterData = JSON.stringify(chapters);
const urlParams = new URLSearchParams(window.location.search);
const testMode = urlParams.has("chapter-select");
const chapterSelect = document.getElementById("chapter-select");
let storageAvailable = true;
let activePuzzle = null;
let chapterIndex = 0;
let sceneIndex = 0;
let currentView = "story";

function getChapter() {
    return chapters[chapterIndex];
}

function reportSaveError(message, error) {
    console.warn(message, error);
    const notice = document.getElementById("save-notice");
    notice.textContent = message;
    notice.hidden = false;
}

function saveProgress() {
    if (testMode || !storageAvailable) return;
    for (const [id, instance] of puzzleInstances) {
        if (instance.getState) savedPuzzleStates.set(id, instance.getState());
    }
    const progress = {
        version: 1,
        chapterData,
        location: { chapterId: getChapter().id, sceneIndex, view: currentView },
        completedChapters: [...completedChapters],
        puzzleStates: [...savedPuzzleStates]
    };
    try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(progress));
    } catch (error) {
        storageAvailable = false;
        reportSaveError("Your browser could not save progress. You can keep playing, but progress may be lost when you refresh.", error);
    }
}

function compatibleChapterData(savedData) {
    if (savedData === chapterData) return true;
    const savedChapters = JSON.parse(savedData);
    if (!Array.isArray(savedChapters) || savedChapters.length > chapters.length) return false;
    const withoutArtwork = (chapter) => ({
        ...chapter,
        scenes: chapter.scenes.map(({ image, alt, ...scene }) => scene)
    });
    return savedChapters.every((chapter, index) => {
        const current = chapters[index];
        const oldPrompt = "Drive the bomb 3,000 metres away from the North Pole. Dodge the cave crates, then watch out for trees, polar bears and penguins firing in the Arctic.";
        if (chapter.id === "chapter-6" && chapter.puzzle.type === "snowmobile" &&
            chapter.puzzle.targetDistance === 3000 && chapter.puzzle.prompt === oldPrompt &&
            current.puzzle.type === "snowmobile" && current.puzzle.targetDistance === 4000 &&
            current.puzzle.prompt === oldPrompt.replace("3,000", "4,000")) {
            chapter = { ...chapter, puzzle: { ...chapter.puzzle, targetDistance: 4000, prompt: current.puzzle.prompt } };
        }
        if (chapter.id === "chapter-7" && chapter.puzzle.type === "answer" &&
            chapter.puzzle.title === "The bomb's secrets" &&
            chapter.puzzle.prompt === "The next part of the mission is coming soon." &&
            !("answer" in chapter.puzzle) && current.puzzle.type === "bomb-disarm") {
            chapter = { ...chapter, puzzle: current.puzzle, endMessage: current.endMessage };
        }
        if (chapter.id === "chapter-7" && chapter.puzzle.type === "bomb-disarm" &&
            chapter.puzzle.prompt === "Tune both frequency sliders to find four signals. Decode each blue position and green digit, then enter the four-digit code." &&
            current.puzzle.type === "bomb-disarm" &&
            current.puzzle.prompt === "Tune both frequency sliders to find four signals. Decode their transmissions to discover the four-digit code.") {
            chapter = { ...chapter, puzzle: { ...chapter.puzzle, prompt: current.puzzle.prompt } };
        }
        return JSON.stringify(withoutArtwork(chapter)) === JSON.stringify(withoutArtwork(current));
    });
}

function restoreProgress() {
    let stored;
    try {
        stored = window.sessionStorage.getItem(storageKey);
    } catch (error) {
        storageAvailable = false;
        reportSaveError("Session storage is unavailable. Progress will only last until you leave or refresh this page.", error);
        return null;
    }
    if (stored === null) return null;
    let progress;
    try {
        progress = JSON.parse(stored);
        const location = progress?.location;
        const chapter = chapters.find((item) => item.id === location?.chapterId);
        if (progress?.version !== 1 || !compatibleChapterData(progress.chapterData) ||
            !chapter || !Number.isInteger(location.sceneIndex) || location.sceneIndex < 0 ||
            location.sceneIndex >= chapter.scenes.length || !["story", "puzzle"].includes(location.view) ||
            !Array.isArray(progress.completedChapters) || !Array.isArray(progress.puzzleStates)) {
            throw new Error("Saved progress is invalid or belongs to an older adventure.");
        }
        const completed = progress.completedChapters;
        if (completed.some((id, index) => id !== chapters[index]?.id)) {
            throw new Error("Saved chapter completion order is invalid.");
        }
        const ids = new Set();
        for (const entry of progress.puzzleStates) {
            if (!Array.isArray(entry) || entry.length !== 2) throw new Error("Invalid saved puzzle entry.");
            const [id, state] = entry;
            const savedChapter = chapters.find((item) => item.id === id);
            const definition = savedChapter && puzzles.get(savedChapter.puzzle.type || "answer");
            if (ids.has(id) || !definition?.isValidState?.(savedChapter.puzzle, state)) {
                throw new Error(`Invalid saved puzzle state for ${id}.`);
            }
            ids.add(id);
        }
    } catch (error) {
        reportSaveError("Saved progress could not be restored because it is invalid or the adventure has changed. Starting a new session.", error);
        return null;
    }
    progress.completedChapters.forEach((id) => completedChapters.add(id));
    progress.puzzleStates.forEach(([id, state]) => savedPuzzleStates.set(id, state));
    return progress.location;
}

function unmountPuzzle() {
    if (activePuzzle) {
        activePuzzle.unmount();
        activePuzzle = null;
    }
    puzzleContainer.replaceChildren();
}

function renderScene() {
    unmountPuzzle();
    const chapter = getChapter();
    const scene = chapter.scenes[sceneIndex];
    const artwork = document.getElementById("scene-artwork");
    const placeholder = document.getElementById("adventure-image");
    const hasArtwork = Boolean(scene.image);

    storyView.hidden = false;
    puzzleView.hidden = true;
    document.getElementById("adventure-title").textContent = chapter.title;
    document.getElementById("chapter-footer").textContent = chapter.title.toUpperCase();
    document.getElementById("story-chapter").textContent = `OPERATION XMAS 3 / ${chapter.title.toUpperCase()}`;
    document.getElementById("image-label").textContent = hasArtwork
        ? `${chapter.title.toUpperCase()} / PAGE ${String(scene.page).padStart(2, "0")}`
        : `${chapter.title.toUpperCase()} / ARTWORK PLACEHOLDER`;
    artwork.hidden = !hasArtwork;
    placeholder.hidden = hasArtwork;
    if (hasArtwork) {
        artwork.src = scene.image;
        artwork.alt = scene.alt || `Illustration for ${scene.title}.`;
    } else {
        artwork.removeAttribute("src");
        artwork.alt = "";
        placeholder.setAttribute(
            "aria-label",
            `Artwork placeholder for ${scene.title}. No illustration has been selected yet.`
        );
    }

    document.getElementById("scene-count").textContent =
        `SCENE ${String(sceneIndex + 1).padStart(2, "0")} / ${String(chapter.scenes.length).padStart(2, "0")} | PAGE ${String(scene.page).padStart(2, "0")}`;
    document.getElementById("story-title").textContent = scene.title;
    document.getElementById("story-text").textContent = scene.text;
    document.getElementById("overall-count").textContent = `${sceneIndex + 1} / ${chapter.scenes.length}`;

    const progress = document.getElementById("story-progress");
    progress.max = chapter.scenes.length;
    progress.value = sceneIndex + 1;
    previous.disabled = sceneIndex === 0;
    next.disabled = false;
    nextLabel.textContent = sceneIndex === chapter.scenes.length - 1
        ? (chapter.finale ? "Continue to credits" : "End-of-chapter puzzle")
        : "Next scene";
    nextArrow.hidden = false;
    document.title = `${scene.title} | ${chapter.title} | Operation Xmas 3`;
}

function renderPuzzle() {
    unmountPuzzle();
    const chapter = getChapter();
    if (chapter.finale) {
        window.location.href = chapter.finale;
        return;
    }
    const type = chapter.puzzle.type || "answer";
    const definition = puzzles.get(type);
    if (!definition) throw new Error(`Unknown puzzle type "${type}" in ${chapter.id}.`);
    const puzzleReady = definition.isReady(chapter.puzzle);
    const nextChapter = chapters[chapterIndex + 1];
    const completed = completedChapters.has(chapter.id);

    storyView.hidden = true;
    puzzleView.hidden = false;
    document.getElementById("adventure-title").textContent = chapter.title;
    document.getElementById("chapter-footer").textContent = chapter.title.toUpperCase();
    document.getElementById("puzzle-chapter").textContent =
        `${chapter.title.toUpperCase()} / END-OF-CHAPTER GATE`;
    document.getElementById("puzzle-title").textContent = chapter.puzzle.title;
    document.getElementById("puzzle-prompt").textContent = chapter.puzzle.prompt;
    document.getElementById("puzzle-placeholder").hidden = puzzleReady;
    puzzleFeedback.classList.remove("is-error");
    puzzleFeedback.textContent = "";
    continueChapter.hidden = !completed || !nextChapter;
    continueLabel.textContent = nextChapter ? `Begin ${nextChapter.title}` : "Continue to next chapter";
    continueArrow.hidden = !nextChapter;
    if (completed) {
        const nextMessage = nextChapter
            ? "The next chapter is unlocked."
            : chapter.endMessage || "Add the next chapter to continue.";
        puzzleFeedback.textContent = `${definition.successMessage(chapter.puzzle)} ${nextMessage}`;
    } else if (puzzleReady) {
        puzzleFeedback.textContent = nextChapter
            ? "Solve this puzzle to unlock the next chapter."
            : "Complete this challenge to finish the adventure.";
    }
    if (puzzleReady) {
        if (!puzzleInstances.has(chapter.id)) {
            puzzleInstances.set(chapter.id, definition.create({
                puzzle: chapter.puzzle,
                container: puzzleContainer,
                feedback: puzzleFeedback,
                savedState: savedPuzzleStates.get(chapter.id),
                onProgress: saveProgress,
                isCompleted: () => completedChapters.has(chapter.id),
                onComplete: (afterAnimation) => {
                    completedChapters.add(chapter.id);
                    saveProgress();
                    const instance = puzzleInstances.get(chapter.id);
                    const showCompletion = () => {
                        if (getChapter().id !== chapter.id || currentView !== "puzzle" ||
                            activePuzzle !== instance || !completedChapters.has(chapter.id)) return;
                        if (nextChapter) {
                            window.setTimeout(beginNextChapter, 0);
                        } else {
                            renderPuzzle();
                        }
                    };
                    if (afterAnimation) afterAnimation.then(showCompletion);
                    else showCompletion();
                }
            }));
        }
        activePuzzle = puzzleInstances.get(chapter.id);
        activePuzzle.mount();
    }
    document.title = `${chapter.puzzle.title} | ${chapter.title} | Operation Xmas 3`;
}

function setView(view, addHistory) {
    currentView = view;
    if (testMode) chapterSelect.value = getChapter().id;
    if (view === "puzzle") {
        renderPuzzle();
    } else {
        renderScene();
    }
    if (addHistory) {
        const chapter = getChapter();
        const location = view === "puzzle"
            ? `#${chapter.id}/puzzle`
            : `#${chapter.id}/scene-${sceneIndex + 1}`;
        window.history.pushState(
            { chapterId: chapter.id, sceneIndex, view },
            "",
            location
        );
    }
    saveProgress();
}

function moveScene(direction) {
    if (currentView !== "story") return;
    const target = sceneIndex + direction;
    if (target < 0) return;
    if (target >= getChapter().scenes.length) {
        setView("puzzle", true);
        return;
    }
    sceneIndex = target;
    setView("story", true);
}

function beginNextChapter() {
    const nextChapter = chapters[chapterIndex + 1];
    if (!nextChapter || !completedChapters.has(getChapter().id)) return;
    chapterIndex += 1;
    sceneIndex = 0;
    setView("story", true);
}

function selectLocation(state) {
    const hashRoute = window.location.hash.match(/^#(chapter-\d+)\/(scene-(\d+)|puzzle)$/);
    const chapterId = state && state.chapterId
        ? state.chapterId
        : hashRoute
            ? hashRoute[1]
            : chapters[0].id;
    const requestedChapter = chapters.findIndex((chapter) => chapter.id === chapterId);
    const isUnlocked = requestedChapter >= 0 && (testMode ||
        chapters.slice(0, requestedChapter).every((chapter) => completedChapters.has(chapter.id)));

    chapterIndex = isUnlocked ? requestedChapter : 0;
    sceneIndex = 0;
    currentView = "story";

    if (isUnlocked && state && state.view === "puzzle") {
        currentView = "puzzle";
    } else if (isUnlocked && hashRoute && hashRoute[2] === "puzzle") {
        currentView = "puzzle";
    } else if (isUnlocked && state && Number.isInteger(state.sceneIndex)) {
        sceneIndex = Math.min(Math.max(state.sceneIndex, 0), getChapter().scenes.length - 1);
    } else if (isUnlocked && hashRoute && hashRoute[3]) {
        sceneIndex = Math.min(
            Math.max(Number(hashRoute[3]) - 1, 0),
            getChapter().scenes.length - 1
        );
    } else {
        const legacyRoute = window.location.hash.match(/^#scene-(\d+)$/);
        if (legacyRoute) {
            sceneIndex = Math.min(
                Math.max(Number(legacyRoute[1]) - 1, 0),
                getChapter().scenes.length - 1
            );
        }
    }

    setView(currentView, false);
}

previous.addEventListener("click", () => moveScene(-1));
next.addEventListener("click", () => moveScene(1));
document.getElementById("back-to-scenes").addEventListener("click", () => {
    sceneIndex = getChapter().scenes.length - 1;
    setView("story", true);
});
continueChapter.addEventListener("click", beginNextChapter);
document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (event.key === "ArrowRight" && currentView === "story") {
        event.preventDefault();
        moveScene(1);
    } else if (event.key === "ArrowLeft" && currentView === "story") {
        event.preventDefault();
        moveScene(-1);
    } else if (event.key === "ArrowLeft" && currentView === "puzzle") {
        event.preventDefault();
        sceneIndex = getChapter().scenes.length - 1;
        setView("story", true);
    }
});
window.addEventListener("popstate", (event) => selectLocation(event.state));
window.addEventListener("hashchange", () => selectLocation(window.history.state));
window.addEventListener("pagehide", unmountPuzzle);
window.addEventListener("pageshow", (event) => {
    if (event.persisted) setView(currentView, false);
});

if (testMode) {
    chapters.forEach((chapter) => {
        const option = document.createElement("option");
        option.value = chapter.id;
        option.textContent = chapter.title;
        chapterSelect.appendChild(option);
    });
    document.getElementById("chapter-select-panel").hidden = false;
    const openTestChapter = (view) => {
        const selected = chapters.findIndex((chapter) => chapter.id === chapterSelect.value);
        if (selected < 0) throw new Error("Unknown chapter selected for testing.");
        chapterIndex = selected;
        sceneIndex = 0;
        const id = getChapter().id;
        completedChapters.delete(id);
        savedPuzzleStates.delete(id);
        puzzleInstances.delete(id);
        setView(view, true);
    };
    document.getElementById("test-story").addEventListener("click", () => openTestChapter("story"));
    document.getElementById("test-puzzle").addEventListener("click", () => openTestChapter("puzzle"));
}

const startNew = !testMode && urlParams.has("start");
if (startNew) {
    try {
        window.sessionStorage.removeItem(storageKey);
    } catch (error) {
        storageAvailable = false;
        reportSaveError("Your browser could not clear saved progress. This new session will only last until you leave or refresh this page.", error);
    }
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
}
const savedLocation = startNew || testMode ? null : restoreProgress();
selectLocation(startNew ? null : window.history.state || (window.location.hash ? null : savedLocation));
player.hidden = false;
