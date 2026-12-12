(() => {
    const WIDTH = 320;
    const HEIGHT = 240;
    const CAVE_END = 900;
    const CAVE_EXIT_START = CAVE_END - 150;
    const SPEED = 60;
    const CLEARANCE_DISTANCE = 420; // Allow the last wave and its shots to leave the screen.
    const LANES = [58, 109, 160, 211, 262];
    const DIRECTIONS = {
        ArrowLeft: "left", KeyA: "left",
        ArrowRight: "right", KeyD: "right",
        ArrowUp: "up", KeyW: "up",
        ArrowDown: "down", KeyS: "down"
    };

    function rect(ctx, colour, x, y, width, height) {
        ctx.fillStyle = colour;
        ctx.fillRect(Math.round(x), Math.round(y), width, height);
    }

    function drawTerrain(ctx, cave, scroll) {
        rect(ctx, cave ? "#456577" : "#b6dce5", 0, 0, WIDTH, HEIGHT);
        for (let y = -32 + scroll; y < HEIGHT; y += 32) {
            if (cave) {
                rect(ctx, "#354f60", 0, y, 24, 30);
                rect(ctx, "#243d50", 0, y + 3, 10, 12);
                rect(ctx, "#597e8b", 15, y + 15, 9, 12);
                rect(ctx, "#7896a0", 8, y + 4, 16, 3);
                rect(ctx, "#354f60", 296, y, 24, 30);
                rect(ctx, "#243d50", 304, y + 5, 16, 10);
                rect(ctx, "#597e8b", 296, y + 22, 10, 8);
                rect(ctx, "#7896a0", 296, y + 18, 16, 3);
                rect(ctx, "#547687", 60 + (y % 3 + 3) * 35, y + 12, 14, 3);
            } else {
                rect(ctx, "#a2cedb", 0, y, 12, 25);
                rect(ctx, "#d3ebea", 7, y + 5, 8, 15);
                rect(ctx, "#a2cedb", 308, y + 5, 12, 25);
                rect(ctx, "#d3ebea", 304, y + 10, 8, 14);
                rect(ctx, "#dff2ee", 36 + (y % 3 + 3) * 38, y + 8, 16, 3);
                rect(ctx, "#91c5d3", 220 - (y % 4 + 4) * 20, y + 21, 10, 2);
            }
        }
    }

    function drawCaveMouth(ctx, y) {
        rect(ctx, "#294657", 0, y - 10, 30, 22);
        rect(ctx, "#294657", 290, y - 10, 30, 22);
        rect(ctx, "#628c9b", 18, y - 12, 18, 17);
        rect(ctx, "#628c9b", 284, y - 12, 18, 17);
        rect(ctx, "#a4ced1", 25, y - 14, 16, 7);
        rect(ctx, "#a4ced1", 279, y - 14, 16, 7);
        for (let x = 40; x < 280; x += 32) {
            rect(ctx, "#87b6c1", x, y - 3, 24, 3);
            rect(ctx, "#dcf2ed", x + 3, y - 6, 12, 3);
        }
    }

    function drawMilestone(ctx, distance, milestone) {
        const y = 180 + (distance - milestone) * 1.2;
        if (y < -40 || y > HEIGHT + 40) return;
        [20, 300].forEach((x) => {
            rect(ctx, "#719ca7", x - 5, y + 12, 10, 4);
            rect(ctx, "#f7f1df", x - 3, y - 14, 6, 27);
            rect(ctx, "#f7f1df", x - 8, y - 19, 11, 6);
            rect(ctx, "#f7f1df", x - 10, y - 16, 5, 6);
            for (let stripe = 0; stripe < 4; stripe += 1) {
                rect(ctx, "#c8383b", x - 3, y - 12 + stripe * 6, 6, 3);
            }
            rect(ctx, "#c8383b", x - 8, y - 19, 4, 4);
            rect(ctx, "#153d39", x - 20, y - 32, 40, 11);
            rect(ctx, "#e5bf74", x - 19, y - 31, 38, 1);
            ctx.fillStyle = "#fff4d7";
            ctx.font = "bold 7px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`${milestone.toLocaleString("en-GB")} M`, x, Math.round(y - 26));
        });
    }

    function drawHazard(ctx, hazard, reducedMotion) {
        const x = Math.round(hazard.x);
        const y = Math.round(hazard.y);
        const step = reducedMotion ? 0 : (Math.floor((hazard.y + 20) / 13) % 2 ? 2 : -2);
        rect(ctx, "#152b36", x - 12, y + 9, 24, 4);
        if (hazard.type === "crate") {
            rect(ctx, "#533624", x - 11, y - 11, 22, 22);
            rect(ctx, "#ad7744", x - 9, y - 9, 18, 18);
            rect(ctx, "#70452a", x - 7, y - 7, 4, 14);
            rect(ctx, "#70452a", x + 3, y - 7, 4, 14);
            rect(ctx, "#e5aa66", x - 9, y - 2, 18, 3);
        } else if (hazard.type === "tree") {
            rect(ctx, "#5e4030", x - 3, y + 5, 6, 9);
            rect(ctx, "#123e35", x - 13, y - 4, 26, 13);
            rect(ctx, "#1c684c", x - 10, y - 10, 20, 15);
            rect(ctx, "#378969", x - 5, y - 14, 10, 12);
            rect(ctx, "#cbe9e5", x - 5, y - 12, 10, 3);
            rect(ctx, "#cbe9e5", x - 10, y - 3, 7, 3);
            rect(ctx, "#cbe9e5", x + 4, y + 1, 8, 3);
        } else if (hazard.type === "bear") {
            rect(ctx, "#b0cbd0", x - 11, y + 5 + step, 6, 8);
            rect(ctx, "#b0cbd0", x + 5, y + 5 - step, 6, 8);
            rect(ctx, "#dce9e5", x - 14, y - 10 - step, 5, 8);
            rect(ctx, "#dce9e5", x + 9, y - 10 + step, 5, 8);
            rect(ctx, "#8caeb7", x - 13, y - 8, 26, 19);
            rect(ctx, "#f2f6e8", x - 11, y - 10, 22, 18);
            rect(ctx, "#f2f6e8", x - 15, y - 6 - step, 5, 7);
            rect(ctx, "#f2f6e8", x + 10, y - 6 + step, 5, 7);
            rect(ctx, "#dce9e5", x - 9, y - 16, 5, 5);
            rect(ctx, "#dce9e5", x + 4, y - 16, 5, 5);
            rect(ctx, "#ffffff", x - 7, y - 15, 14, 12);
            rect(ctx, "#28383b", x - 4, y - 12, 2, 2);
            rect(ctx, "#28383b", x + 2, y - 12, 2, 2);
            rect(ctx, "#28383b", x - 2, y - 7, 4, 3);
        } else {
            rect(ctx, "#f1b85c", x - 8, y + 9 + step, 6, 4);
            rect(ctx, "#f1b85c", x + 2, y + 9 - step, 6, 4);
            rect(ctx, "#192631", x - 9, y - 12, 18, 23);
            rect(ctx, "#192631", x - 13, y - 4 - step, 5, 11);
            rect(ctx, "#192631", x + 8, y - 4 + step, 5, 11);
            rect(ctx, "#415664", x - 11, y - 3 - step, 2, 6);
            rect(ctx, "#ebf2e7", x - 5, y - 3, 10, 12);
            rect(ctx, "#f1b85c", x - 3, y - 8, 6, 4);
            rect(ctx, "#f1f8f2", x - 5, y - 11, 3, 2);
            rect(ctx, "#f1f8f2", x + 2, y - 11, 3, 2);
            rect(ctx, "#53646b", x + 9, y, 7, 3);
            if (!reducedMotion && hazard.flash > 0) {
                rect(ctx, "#f17c42", x + 15, y - 3, 6, 8);
                rect(ctx, "#ffeb9c", x + 17, y - 1, 5, 4);
            }
        }
    }

    function drawRider(ctx, player, flashing, bounce, steering) {
        if (flashing) return;
        const x = Math.round(player.x + steering);
        const y = Math.round(player.y + bounce);
        rect(ctx, "#dcefed", x - 6, y + 23, 3, 10);
        rect(ctx, "#dcefed", x + 3, y + 23, 3, 10);
        rect(ctx, "#102e38", x - 15, y - 17, 4, 40);
        rect(ctx, "#102e38", x + 11, y - 17, 4, 40);
        rect(ctx, "#94cbd0", x - 17, y - 20, 4, 8);
        rect(ctx, "#94cbd0", x + 13, y - 20, 4, 8);
        rect(ctx, "#742a2b", x - 10, y - 20, 20, 42);
        rect(ctx, "#d94937", x - 8, y - 19, 16, 38);
        rect(ctx, "#ffb56a", x - 7, y - 18, 4, 3);
        rect(ctx, "#ffb56a", x + 3, y - 18, 4, 3);
        rect(ctx, "#24363b", x - 10, y - 7, 20, 3);
        rect(ctx, "#23704a", x - 8, y - 5, 16, 13);
        rect(ctx, "#e5aa83", x - 8, y - 12, 3, 4);
        rect(ctx, "#e5aa83", x + 5, y - 12, 3, 4);
        rect(ctx, "#f3c69d", x - 5, y - 13, 10, 8);
        rect(ctx, "#1f603f", x - 6, y - 16, 12, 5);
        rect(ctx, "#3d9b59", x - 4, y - 19, 8, 4);
        rect(ctx, "#e1eee1", x - 7, y - 13, 14, 2);
        rect(ctx, "#c52f30", x - 7, y - 5, 14, 3);
        rect(ctx, "#e8d6a5", x - 3, y - 5, 2, 3);
        rect(ctx, "#1a2529", x - 8, y + 9, 16, 13);
        rect(ctx, "#50646a", x - 6, y + 10, 12, 10);
        rect(ctx, "#ecba4a", x - 8, y + 13, 16, 3);
        rect(ctx, "#cf3d31", x - 3, y + 13, 6, 5);
        rect(ctx, "#f8d57e", x - 1, y + 7, 2, 3);
    }

    window.OperationXmas.puzzles.set("snowmobile", {
        isReady: (puzzle) => Number.isFinite(puzzle.targetDistance) && puzzle.targetDistance > CAVE_END,
        successMessage: () => "Bomb delivered to a safe distance!",
        create({ puzzle, container, feedback, isCompleted, onComplete }) {
            let root;
            let canvas;
            let ctx;
            let overlay;
            let overlayTitle;
            let overlayText;
            let overlayButton;
            let distanceLabel;
            let healthLabel;
            let terrainLabel;
            let pauseButton;
            let listeners;
            let frame;
            let previousTime;
            let state;
            let finishAnimation;
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
            const keys = new Set();
            const touchKeys = new Set();

            function reset() {
                state = {
                    mode: "ready", distance: 0, health: 100, nextWave: 130,
                    wave: 0, player: { x: 160, y: 180 }, hazards: [], bullets: [], invincible: 0,
                    elapsed: 0, steering: 0, trailTimer: 0, trails: [], finish: null, resumeMode: "running"
                };
                keys.clear();
                touchKeys.clear();
            }

            function showOverlay(title, text, button) {
                overlayTitle.textContent = title;
                overlayText.textContent = text;
                overlayButton.textContent = button;
                overlay.hidden = false;
            }

            function pause() {
                if (!state || !["running", "finishing"].includes(state.mode)) return;
                state.resumeMode = state.mode;
                state.mode = "paused";
                keys.clear();
                touchKeys.clear();
                showOverlay("PAUSED", "The bomb run is on hold.", "Resume");
                pauseButton.textContent = "Resume";
            }

            function start() {
                if (state.mode === "lost") reset();
                if (state.mode === "completed") return;
                state.mode = state.mode === "paused" ? state.resumeMode : "running";
                previousTime = null;
                overlay.hidden = true;
                pauseButton.textContent = "Pause";
                canvas.focus();
            }

            function spawnWave(allowEnemies) {
                const arctic = state.distance >= CAVE_EXIT_START;
                const first = Math.floor(Math.random() * LANES.length);
                const second = (first + 2 + Math.floor(Math.random() * 2)) % LANES.length;
                const types = arctic ? ["tree", "bear", "penguin"] : ["crate"];
                [first, second].forEach((lane, index) => {
                    const type = types[(state.wave + index) % types.length];
                    if (!allowEnemies && (type === "bear" || type === "penguin")) return;
                    state.hazards.push({
                        x: LANES[lane], baseX: LANES[lane], y: -20, type,
                        wanderDirection: lane % 2 ? -1 : 1, shotsFired: 0, flash: 0
                    });
                });
                state.wave += 1;
            }

            function hit(damage) {
                if (state.invincible > 0) return;
                state.health = Math.max(0, state.health - damage);
                state.invincible = 1.1;
                if (state.health === 0) {
                    state.mode = "lost";
                    keys.clear();
                    touchKeys.clear();
                    showOverlay("BOMB DETONATED", "Too much damage! Try the run again.", "Retry");
                }
            }

            function advanceHazards(dt, active) {
                for (const hazard of state.hazards) {
                    hazard.y += 72 * dt;
                    hazard.flash = Math.max(0, hazard.flash - dt);
                    if (hazard.type === "bear") {
                        hazard.x = hazard.baseX + hazard.wanderDirection * 18 * Math.sin((hazard.y + 20) / 36);
                    }
                    if (active && hazard.type === "penguin" && hazard.shotsFired < 4 &&
                        hazard.y >= 48 + hazard.shotsFired * 40) {
                        hazard.shotsFired += 1;
                        hazard.flash = 0.12;
                        const angle = Math.atan2(state.player.y - hazard.y, state.player.x - hazard.x);
                        state.bullets.push({ x: hazard.x, y: hazard.y, vx: Math.cos(angle) * 100, vy: Math.sin(angle) * 100 });
                    }
                    if (active && Math.abs(hazard.x - state.player.x) < 19 && Math.abs(hazard.y - state.player.y) < 22) {
                        hit(hazard.type === "bear" ? 30 : 22);
                        hazard.y = HEIGHT + 30;
                    }
                }
                for (const bullet of state.bullets) {
                    bullet.x += bullet.vx * dt;
                    bullet.y += bullet.vy * dt;
                    if (active && Math.abs(bullet.x - state.player.x) < 12 && Math.abs(bullet.y - state.player.y) < 19) {
                        hit(12);
                        bullet.y = HEIGHT + 30;
                    }
                }
                state.hazards = state.hazards.filter((hazard) => hazard.y < HEIGHT + 25);
                state.bullets = state.bullets.filter((bullet) => bullet.y < HEIGHT + 10 && bullet.y > -10 && bullet.x > 0 && bullet.x < WIDTH);
            }

            function update(dt) {
                state.distance = Math.min(puzzle.targetDistance, state.distance + SPEED * dt);
                state.invincible = Math.max(0, state.invincible - dt);
                const pressed = (direction) => keys.has(direction) || touchKeys.has(direction);
                const dx = Number(pressed("right")) - Number(pressed("left"));
                const dy = Number(pressed("down")) - Number(pressed("up"));
                const length = Math.hypot(dx, dy) || 1;
                state.player.x = Math.max(35, Math.min(285, state.player.x + dx / length * 125 * dt));
                state.player.y = Math.max(90, Math.min(205, state.player.y + dy / length * 100 * dt));
                state.elapsed += dt;
                state.steering = dx;
                if (!reducedMotion.matches) {
                    state.trails.forEach((trail) => { trail.y += 72 * dt; });
                    state.trails = state.trails.filter((trail) => trail.y < HEIGHT + 8);
                    state.trailTimer += dt;
                    if (state.trailTimer >= 0.09) {
                        state.trailTimer -= 0.09;
                        state.trails.push({ x: state.player.x, y: state.player.y + 22 });
                    }
                } else {
                    state.trails = [];
                    state.trailTimer = 0;
                }

                if (state.distance >= puzzle.targetDistance) {
                    state.mode = "finishing";
                    state.invincible = 0;
                    state.finish = {
                        elapsed: 0, duration: reducedMotion.matches ? 0.2 : 2,
                        startX: state.player.x, startY: state.player.y,
                        direction: state.player.x < WIDTH / 2 ? 1 : -1, progress: 0
                    };
                    keys.clear();
                    touchKeys.clear();
                    const animation = new Promise((resolve) => { finishAnimation = resolve; });
                    onComplete(animation);
                    feedback.textContent = "Safe distance reached! Bringing the snowmobile to a stop.";
                    return;
                }

                if (state.distance >= state.nextWave) {
                    spawnWave(state.nextWave <= puzzle.targetDistance - CLEARANCE_DISTANCE);
                    state.nextWave += 150;
                }
                advanceHazards(dt, true);
            }

            function updateFinish(dt) {
                advanceHazards(dt, false);
                const finish = state.finish;
                finish.elapsed = Math.min(finish.duration, finish.elapsed + dt);
                const t = finish.elapsed / finish.duration;
                finish.progress = 1 - (1 - t) ** 3;
                if (!reducedMotion.matches) {
                    state.player.x = Math.max(35, Math.min(285, finish.startX + finish.direction * 28 * finish.progress));
                    state.player.y = Math.max(90, finish.startY - 14 * finish.progress);
                }
                if (t >= 1) {
                    state.mode = "completed";
                    finishAnimation();
                    finishAnimation = null;
                }
            }

            function draw() {
                const cave = state.distance < CAVE_END;
                const scroll = Math.floor(state.distance * 1.2) % 32;
                const mouthY = (state.distance - CAVE_EXIT_START) * 1.2;
                const outdoorHeight = Math.max(0, Math.min(HEIGHT, mouthY));
                if (outdoorHeight === HEIGHT) {
                    drawTerrain(ctx, false, scroll);
                } else {
                    drawTerrain(ctx, true, scroll);
                }
                if (outdoorHeight > 0 && outdoorHeight < HEIGHT) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, WIDTH, outdoorHeight);
                    ctx.clip();
                    drawTerrain(ctx, false, scroll);
                    ctx.restore();
                }
                if (mouthY > -20 && mouthY < HEIGHT + 20) drawCaveMouth(ctx, mouthY);
                if (!reducedMotion.matches) {
                    state.trails.forEach((trail, index) => {
                        const track = trail.y < outdoorHeight ? "#8abcc9" : "#314b5b";
                        rect(ctx, track, trail.x - 12, trail.y, 3, 7);
                        rect(ctx, track, trail.x + 9, trail.y, 3, 7);
                        if (index % 3 === 0) {
                            const spray = trail.y < outdoorHeight ? "#f1f9f2" : "#a3c2c9";
                            rect(ctx, spray, trail.x - 16, trail.y + 4, 3, 3);
                            rect(ctx, spray, trail.x + 14, trail.y + 7, 3, 3);
                        }
                    });
                    if (outdoorHeight > 0) {
                        for (let i = 0; i < 10; i += 1) {
                            const snowX = (i * 73 + 17) % WIDTH;
                            const snowY = (i * 43 + state.distance * 2) % HEIGHT;
                            if (snowY < outdoorHeight) rect(ctx, "#e1f4ef", snowX, snowY, 2, 5);
                        }
                    }
                }
                for (let milestone = 1000; milestone <= puzzle.targetDistance; milestone += 1000) {
                    drawMilestone(ctx, state.distance, milestone);
                }
                state.hazards.forEach((hazard) => drawHazard(ctx, hazard, reducedMotion.matches));
                state.bullets.forEach((bullet) => {
                    rect(ctx, "#f17c42", bullet.x - 3, bullet.y - 3, 6, 6);
                    rect(ctx, "#ffeb9c", bullet.x - 1, bullet.y - 1, 2, 2);
                });
                if (state.finish && !reducedMotion.matches) {
                    const finish = state.finish;
                    for (let i = 0; i < 9; i += 1) {
                        const progress = i / 8;
                        if (progress > finish.progress) break;
                        const x = finish.startX + finish.direction * 28 * progress;
                        const y = finish.startY - 14 * progress;
                        rect(ctx, "#80b2c1", x - 9, y + 18, 4, 4);
                        rect(ctx, "#80b2c1", x + 7, y + 18, 4, 4);
                    }
                    if (finish.elapsed < finish.duration * 0.8) {
                        for (let i = 0; i < 6; i += 1) {
                            const spread = 12 + finish.progress * 18 + i * 3;
                            rect(ctx, i % 2 ? "#f5fbf4" : "#cfeae9",
                                state.player.x - finish.direction * spread, state.player.y + 8 + i * 3, 5, 5);
                        }
                    }
                    ctx.save();
                    ctx.translate(state.player.x, state.player.y);
                    ctx.rotate(finish.direction * Math.PI / 2 * finish.progress);
                    drawRider(ctx, { x: 0, y: 0 }, false, 0, 0);
                    ctx.restore();
                } else {
                    const bounce = reducedMotion.matches ? 0 : Math.floor(state.elapsed * 8) % 2;
                    drawRider(ctx, state.player, state.invincible > 0 && Math.floor(state.invincible * 10) % 2 === 0,
                        bounce, reducedMotion.matches ? 0 : state.steering);
                }
                distanceLabel.textContent = `${Math.floor(state.distance)} / ${puzzle.targetDistance} m`;
                healthLabel.textContent = state.mode === "completed" ? "SECURED" : `${state.health}%`;
                terrainLabel.textContent = cave ? "ICY CAVE" : "ARCTIC WASTELAND";
            }

            function tick(time) {
                if (state.mode === "running" || state.mode === "finishing") {
                    if (previousTime !== null) {
                        const dt = Math.min((time - previousTime) / 1000, 0.05);
                        if (state.mode === "running") update(dt);
                        else updateFinish(dt);
                    }
                    previousTime = time;
                } else {
                    previousTime = null;
                }
                if (!root || !root.isConnected) return;
                draw();
                frame = requestAnimationFrame(tick);
            }

            function onKeyDown(event) {
                const direction = DIRECTIONS[event.code];
                if (direction) {
                    event.preventDefault();
                    event.stopPropagation();
                    if (state.mode === "running") keys.add(direction);
                } else if (event.code === "KeyP" || event.code === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    if (state.mode === "running" || state.mode === "finishing") pause();
                    else if (state.mode === "paused") start();
                }
            }

            return {
                mount() {
                    reset();
                    if (isCompleted()) {
                        state.mode = "completed";
                        state.distance = puzzle.targetDistance;
                    }
                    root = document.createElement("section");
                    root.className = "snowmobile-game";
                    root.setAttribute("aria-label", "Snowmobile bomb run");
                    root.innerHTML = `
                        <div class="snowmobile-hud">
                            <span>LOCATION <strong data-terrain></strong></span>
                            <span>DISTANCE <strong data-distance></strong></span>
                            <span>BOMB HEALTH <strong data-health></strong></span>
                        </div>
                        <div class="snowmobile-stage">
                            <canvas width="320" height="240" tabindex="0" aria-label="Snowmobile game. Use arrow keys or WASD to steer."></canvas>
                            <div class="snowmobile-overlay">
                                <h3></h3><p></p><button class="button button-primary" type="button"></button>
                            </div>
                        </div>
                        <div class="snowmobile-controls" aria-label="Game controls">
                            <button class="button button-secondary" type="button" data-direction="left" aria-label="Steer left">&#8592;</button>
                            <button class="button button-secondary" type="button" data-direction="up" aria-label="Steer up">&#8593;</button>
                            <button class="button button-secondary" type="button" data-direction="down" aria-label="Steer down">&#8595;</button>
                            <button class="button button-secondary" type="button" data-direction="right" aria-label="Steer right">&#8594;</button>
                            <button class="button button-secondary" type="button" data-pause>Pause</button>
                        </div>
                        <p class="snowmobile-help">Steer with arrow keys or WASD, or hold the direction buttons. P or Escape pauses. Candy-cane poles mark every 1,000 metres. Dodge wandering bears and penguin fire; collisions and shots damage the bomb. At 0% it detonates.</p>`;
                    container.appendChild(root);
                    canvas = root.querySelector("canvas");
                    ctx = canvas.getContext("2d");
                    overlay = root.querySelector(".snowmobile-overlay");
                    overlayTitle = overlay.querySelector("h3");
                    overlayText = overlay.querySelector("p");
                    overlayButton = overlay.querySelector("button");
                    distanceLabel = root.querySelector("[data-distance]");
                    healthLabel = root.querySelector("[data-health]");
                    terrainLabel = root.querySelector("[data-terrain]");
                    pauseButton = root.querySelector("[data-pause]");
                    listeners = new AbortController();
                    const signal = listeners.signal;
                    if (state.mode === "completed") {
                        showOverlay("MISSION COMPLETE", "The bomb is safely away from Santa and the North Pole.", "Completed");
                        overlayButton.disabled = true;
                        pauseButton.disabled = true;
                    } else {
                        showOverlay("BOMB RUN", "Get the bomb to safety. Dodge obstacles and penguin fire!", "Start run");
                    }
                    overlayButton.addEventListener("click", start, { signal });
                    pauseButton.addEventListener("click", () => {
                        if (state.mode === "running" || state.mode === "finishing") pause();
                        else if (state.mode === "paused") start();
                    }, { signal });
                    root.addEventListener("keydown", onKeyDown, { signal });
                    window.addEventListener("keyup", (event) => {
                        if (DIRECTIONS[event.code]) keys.delete(DIRECTIONS[event.code]);
                    }, { signal });
                    root.querySelectorAll("[data-direction]").forEach((button) => {
                        const direction = button.dataset.direction;
                        button.addEventListener("pointerdown", (event) => {
                            event.preventDefault();
                            if (state.mode !== "running") return;
                            button.setPointerCapture(event.pointerId);
                            touchKeys.add(direction);
                        }, { signal });
                        ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => {
                            button.addEventListener(type, () => touchKeys.delete(direction), { signal });
                        });
                    });
                    root.addEventListener("focusout", (event) => {
                        if (!root.contains(event.relatedTarget)) pause();
                    }, { signal });
                    window.addEventListener("blur", pause, { signal });
                    document.addEventListener("visibilitychange", () => {
                        if (document.hidden) pause();
                    }, { signal });
                    previousTime = null;
                    draw();
                    frame = requestAnimationFrame(tick);
                },
                unmount() {
                    if (listeners) listeners.abort();
                    cancelAnimationFrame(frame);
                    if (finishAnimation) {
                        finishAnimation();
                        finishAnimation = null;
                    }
                    keys.clear();
                    touchKeys.clear();
                    root = null;
                }
            };
        }
    });
})();
