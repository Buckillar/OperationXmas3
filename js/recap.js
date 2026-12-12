const adventures = [
    {
        id: "operation-1",
        title: "Operation Xmas",
        scenes: [
            { title: "The best of the best", text: "Gift Team 5 had just returned from a mission, ready to report to Santa. An elite team of Christmas-saving agents, home at last. But something at the North Pole wasn't right.", image: "catchup/OperationXmasHeroes.jpg", alt: "Four Gift Team 5 agents in tactical gear and festive hats." },
            { title: "Christmas went quiet", text: "Santa was nowhere to be found. No elves. No joy. Just a message with the news nobody wanted to hear: Santa had been kidnapped. Gift Team 5 had a new mission.", image: "catchup/basecentreroom.png", alt: "The central room of the secret base where the team discovered Santa was missing." },
            { title: "A race against the reactor", text: "The team raced through the secret base, solving the obstacles in their way. With the base's reactor threatening to overload, they stopped a disaster before continuing the search for Santa.", image: "catchup/reactor.png", alt: "The secret base's reactor, which Gift Team 5 had to stop from overloading." },
            { title: "Rescue beneath the surface", text: "The search led to a hidden submarine hangar. There, Gift Team 5 found and rescued Santa. Christmas had its hero back, but the person behind the kidnapping was still on the loose.", image: "catchup/santasub.png", alt: "Santa at the hidden submarine hangar." },
            { title: "Into the shadows", text: "A shadowy figure had caused the chaos. With Santa safe, Gift Team 5 gave chase. Whoever was behind this had come far too close to destroying Christmas.", image: "catchup/shadowman.png", alt: "The mysterious shadowy figure pursued by Gift Team 5." },
            { title: "An unfinished mission", text: "Clues hinted at the identity of the evil boss. Santa and the elves were safe, but the mystery wasn't solved. Gift Team 5 would follow the trail, wherever it led. The chase was on.", image: "catchup/evilboss.png", alt: "A clue to the mysterious villain behind the first adventure." }
        ]
    },
    {
        id: "operation-2",
        title: "Operation Xmas 2",
        scenes: [
            { title: "A trail across the world", text: "Nearly a year after saving Santa, Gift Team 5 was still searching for answers. Following clues through layers of deception, they reached a hidden island just south of Argentina. A simple bunker office concealed a security panel in a closet.", image: "catchup/islandoffice.jpg", alt: "The island bunker office concealing the entrance to a secret base." },
            { title: "Meet the SantaHack 3000", text: "Mrs Claus and Lead Elf had invented a gadget to do the hard work: plug it in and let AI solve the puzzles. Unfortunately, a nosy reindeer had dropped candy cane crumbs into a batch of units. The SantaHack shorted out, but still managed to reveal a secret tunnel.", image: "catchup/santahack-off.png", alt: "The SantaHack 3000, the team's unreliable new hacking device." },
            { title: "All aboard the secret train", text: "At the end of a very long tunnel, a train was about to depart. The team jumped aboard just in time. Their only company? A robot penguin security officer demanding a pass. Gift Team 5 passed its security check and stayed on board.", image: "catchup/penguinrobot.jpg", alt: "The robot penguin security officer aboard the underground train." },
            { title: "Welcome to the South Pole", text: "The train emerged into an icy landscape: the South Pole. Penguins were loading boxes into domes inside a walled compound. The team spotted their leader, waited for darkness, and slipped into his office.", image: "catchup/polebase.png", alt: "The penguins' fortified South Pole base." },
            { title: "Deeper into enemy territory", text: "Solving the office computer puzzle moved the desk and revealed more steps underground. Beyond a long tunnel and a locked security door, the team discovered a base gearing up for something big. Its command room was monitoring the North Pole.", image: "catchup/undergroundtunnel.jpg", alt: "A hidden underground tunnel leading deeper into the base." },
            { title: "It was all a trap", text: "The penguin leader appeared over the radio. While Gift Team 5 had been busy solving puzzles, the penguins had launched their mission to destroy Christmas and the North Pole. The team had walked straight into a trap.", image: "catchup/commandcentrepenguin.jpg", alt: "The penguin leader announcing his plan from a command-centre screen." },
            { title: "Christmas under attack", text: "Alarms screamed. Missiles launched. Santa, callsign Jolly Man, ordered the team to stop what they could and then link up. Gift Team 5 fought past another password to reach the missile controls.", image: "catchup/missilelaunch.jpg", alt: "Missiles launching from the penguins' base." },
            { title: "Missiles destroyed", text: "The team activated the self-destruct sequence. The screen flashed red, alarms blared, and confirmation arrived: the missiles had been destroyed. But the North Pole's drone hut had been hit. The penguins' fleet was still a threat.", image: "catchup/missileexplode.jpg", alt: "The attacking missiles exploding after the team activated self-destruct." },
            { title: "One more Christmas saved", text: "Gift Team 5 took on the drone defence mission from enemy territory. Once again, they did it: the North Pole was safe for now. Christmas was back on.", image: "catchup/santacelebrate.jpg", alt: "Santa celebrating another Christmas saved by Gift Team 5." },
            { title: "Hot cocoa. Then a plan.", text: "\"Jolly Man to Gift Team 5 leader, we need you to help stop the evil penguins, but that can wait. Come home for some hot cocoa and we will make a plan...\" Two adventures down. The penguins still out there. And Gift Team 5's story isn't over.", image: "catchup/OperationXmasHeroes.jpg", alt: "Gift Team 5 reunited and ready for the next adventure." }
        ]
    }
];

const scenes = adventures.flatMap((adventure) =>
    adventure.scenes.map((scene, sceneIndex) => ({
        ...scene,
        chapter: adventure,
        sceneIndex
    }))
);
const previous = document.getElementById("previous");
const next = document.getElementById("next");
let currentIndex = 0;

function renderScene() {
    const scene = scenes[currentIndex];
    const image = document.getElementById("story-image");
    image.src = `image/${scene.image}`;
    image.alt = scene.alt;
    document.getElementById("image-label").textContent = `ARCHIVE ${scene.chapter.id === "operation-1" ? "01" : "02"} / GIFT TEAM 5`;
    document.getElementById("story-chapter").textContent = scene.chapter.title;
    document.getElementById("scene-count").textContent = `SCENE ${String(scene.sceneIndex + 1).padStart(2, "0")} / ${String(scene.chapter.scenes.length).padStart(2, "0")}`;
    document.getElementById("story-title").textContent = scene.title;
    document.getElementById("story-text").textContent = scene.text;
    document.getElementById("overall-count").textContent = `${currentIndex + 1} / ${scenes.length}`;
    const progress = document.getElementById("story-progress");
    progress.max = scenes.length;
    progress.value = currentIndex + 1;
    previous.disabled = currentIndex === 0;
    next.innerHTML = currentIndex === scenes.length - 1
        ? 'Mission standby <span aria-hidden="true">&#8594;</span>'
        : 'Next scene <span aria-hidden="true">&#8594;</span>';
    document.querySelectorAll("[data-chapter]").forEach((link) => {
        if (link.dataset.chapter === scene.chapter.id) {
            link.setAttribute("aria-current", "step");
        } else {
            link.removeAttribute("aria-current");
        }
    });
    document.title = `${scene.chapter.title}: ${scene.title} | Operation Xmas 3`;
}

function moveScene(direction) {
    const target = currentIndex + direction;
    if (target < 0 || target >= scenes.length) return;
    currentIndex = target;
    const chapterId = scenes[currentIndex].chapter.id;
    if (window.location.hash !== `#${chapterId}`) {
        window.history.pushState(null, "", `#${chapterId}`);
    }
    renderScene();
}

function selectChapterFromHash() {
    const chapterId = window.location.hash.slice(1);
    const index = scenes.findIndex((scene) => scene.chapter.id === chapterId);
    currentIndex = index < 0 ? 0 : index;
    renderScene();
}

previous.addEventListener("click", () => moveScene(-1));
next.addEventListener("click", () => {
    if (currentIndex === scenes.length - 1) {
        window.location.href = "mission.html";
        return;
    }
    moveScene(1);
});
document.querySelectorAll("[data-chapter]").forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        if (window.location.hash !== link.hash) {
            window.history.pushState(null, "", link.hash);
        }
        selectChapterFromHash();
    });
});
document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof HTMLElement &&
        (event.target.closest("input, textarea, select, [contenteditable]"))) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        moveScene(event.key === "ArrowRight" ? 1 : -1);
    }
});
window.addEventListener("hashchange", selectChapterFromHash);
window.addEventListener("popstate", selectChapterFromHash);
selectChapterFromHash();
document.getElementById("recap-player").hidden = false;
