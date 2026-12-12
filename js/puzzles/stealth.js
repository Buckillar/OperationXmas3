(() => {
    // ---------------------------------------------------------------
    // Tuning. Distances are in map tiles, times are in seconds.
    // ---------------------------------------------------------------
    const TILE = 32;
    const SOLID_TILES = "#DPV";
    const PLAYER = { radius: 0.28, speed: 3.2 };
    const GUARD_DEFAULTS = { speed: 1.5, pause: 0.8, range: 4.5, fov: 70 };
    const CAMERA_DEFAULTS = { sweep: 35, speed: 0.8, range: 6, fov: 50 };
    const GUARD_TURN_SPEED = 3.5;
    const SECONDS_TO_SPOT = 0.45;
    const SECONDS_TO_FORGET = 1.2;
    const CATCH_DISTANCE = 0.6;
    const EXIT_REACH = 0.45;
    const SAFE_REACH = 1.2;

    const KEY_DIRECTIONS = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0]
    };

    // ---------------------------------------------------------------
    // Map and geometry helpers
    // ---------------------------------------------------------------
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const angleDifference = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

    function turnToward(current, target, maxStep) {
        const difference = angleDifference(current, target);
        return Math.abs(difference) <= maxStep ? target : current + Math.sign(difference) * maxStep;
    }

    function tileAt(map, x, y) {
        const row = map[Math.floor(y)];
        return (row && row[Math.floor(x)]) || "#";
    }

    const isSolid = (map, x, y) => SOLID_TILES.includes(tileAt(map, x, y));

    function findTile(map, marker) {
        for (let row = 0; row < map.length; row += 1) {
            const column = map[row].indexOf(marker);
            if (column >= 0) return { x: column + 0.5, y: row + 0.5 };
        }
        return null;
    }

    function hasLineOfSight(map, from, to) {
        const steps = Math.ceil(distance(from, to) / 0.1);
        for (let step = 1; step < steps; step += 1) {
            const t = step / steps;
            if (isSolid(map, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)) return false;
        }
        return true;
    }

    function castRay(map, origin, angle, range) {
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        for (let travelled = 0.05; travelled < range; travelled += 0.05) {
            if (isSolid(map, origin.x + dx * travelled, origin.y + dy * travelled)) return travelled;
        }
        return range;
    }

    function buildLevel(definition) {
        const centre = ([column, row]) => ({ x: column + 0.5, y: row + 0.5 });
        return {
            definition,
            map: definition.map,
            columns: definition.map[0].length,
            rows: definition.map.length,
            start: findTile(definition.map, "S"),
            exit: findTile(definition.map, "E"),
            safe: findTile(definition.map, "V"),
            elapsed: 0,
            guards: (definition.guards || []).map((guard) => {
                const path = guard.path.map(centre);
                return {
                    ...path[0],
                    path,
                    target: 1,
                    wait: 0,
                    angle: Math.atan2(path[1].y - path[0].y, path[1].x - path[0].x),
                    speed: guard.speed ?? GUARD_DEFAULTS.speed,
                    pause: guard.pause ?? GUARD_DEFAULTS.pause,
                    range: guard.range ?? GUARD_DEFAULTS.range,
                    fov: toRadians(guard.fov ?? GUARD_DEFAULTS.fov),
                    seesPlayer: false
                };
            }),
            cameras: (definition.cameras || []).map((camera) => ({
                ...centre(camera.at),
                facing: toRadians(camera.facing),
                angle: toRadians(camera.facing),
                sweep: toRadians(camera.sweep ?? CAMERA_DEFAULTS.sweep),
                speed: camera.speed ?? CAMERA_DEFAULTS.speed,
                range: camera.range ?? CAMERA_DEFAULTS.range,
                fov: toRadians(camera.fov ?? CAMERA_DEFAULTS.fov),
                seesPlayer: false
            }))
        };
    }

    // ---------------------------------------------------------------
    // Drawing. The context is scaled so 1 unit = 1 tile.
    // ---------------------------------------------------------------
    function fillEllipse(ctx, x, y, radiusX, radiusY, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawTile(ctx, map, tile, x, y) {
        ctx.fillStyle = (x + y) % 2 ? "#1b2a2e" : "#1e2f33";
        ctx.fillRect(x, y, 1, 1);

        if (tile === "#") {
            ctx.fillStyle = "#34454b";
            ctx.fillRect(x, y, 1, 1);
            if (tileAt(map, x, y + 1) !== "#") {
                ctx.fillStyle = "#1a2427";
                ctx.fillRect(x, y + 0.72, 1, 0.28);
            }
        } else if (tile === "D") {
            ctx.fillStyle = "#6e4c2f";
            ctx.fillRect(x + 0.04, y + 0.12, 0.92, 0.76);
            ctx.fillStyle = "#0d171b";
            ctx.fillRect(x + 0.28, y + 0.18, 0.44, 0.14);
            ctx.fillStyle = "#7fd3f0";
            ctx.fillRect(x + 0.31, y + 0.21, 0.38, 0.06);
            ctx.fillStyle = "#c9c9c4";
            ctx.fillRect(x + 0.32, y + 0.5, 0.36, 0.1);
            ctx.fillStyle = "#efe9d8";
            ctx.fillRect(x + 0.1, y + 0.62, 0.16, 0.2);
        } else if (tile === "P") {
            fillEllipse(ctx, x + 0.5, y + 0.5, 0.26, 0.26, "#7d5236");
            [[0, -0.16], [0.16, 0], [0, 0.16], [-0.16, 0], [0, 0]].forEach(([dx, dy], index) => {
                fillEllipse(ctx, x + 0.5 + dx, y + 0.5 + dy, 0.17, 0.17, index % 2 ? "#3f8f4f" : "#56a868");
            });
        } else if (tile === "E") {
            ctx.fillStyle = "#1f4a3a";
            ctx.fillRect(x + 0.06, y + 0.06, 0.88, 0.88);
            ctx.fillStyle = "#3f8f6a";
            for (let step = 0; step < 4; step += 1) ctx.fillRect(x + 0.12, y + 0.14 + step * 0.2, 0.76, 0.1);
            ctx.fillStyle = "#c9f7dc";
            ctx.beginPath();
            ctx.moveTo(x + 0.5, y + 0.16);
            ctx.lineTo(x + 0.76, y + 0.48);
            ctx.lineTo(x + 0.24, y + 0.48);
            ctx.fill();
        } else if (tile === "V") {
            ctx.fillStyle = "#5d6a70";
            ctx.fillRect(x + 0.06, y + 0.06, 0.88, 0.88);
            ctx.fillStyle = "#3e494e";
            ctx.fillRect(x + 0.14, y + 0.14, 0.72, 0.72);
            fillEllipse(ctx, x + 0.5, y + 0.5, 0.2, 0.2, "#c9a45c");
            fillEllipse(ctx, x + 0.5, y + 0.5, 0.08, 0.08, "#3e494e");
            ctx.fillStyle = "#c9a45c";
            ctx.fillRect(x + 0.74, y + 0.38, 0.06, 0.24);
        } else if (tile === "S") {
            ctx.fillStyle = "#e7bd7222";
            ctx.fillRect(x + 0.1, y + 0.1, 0.8, 0.8);
        }
    }

    function drawCone(ctx, map, watcher, rgb) {
        const rays = Math.max(16, Math.ceil(watcher.fov * watcher.range * 8));
        const strength = watcher.seesPlayer ? 0.55 : 0.32;
        const gradient = ctx.createRadialGradient(watcher.x, watcher.y, 0, watcher.x, watcher.y, watcher.range);
        gradient.addColorStop(0, `rgba(${rgb}, ${strength})`);
        gradient.addColorStop(1, `rgba(${rgb}, 0.04)`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(watcher.x, watcher.y);
        for (let ray = 0; ray <= rays; ray += 1) {
            const angle = watcher.angle - watcher.fov / 2 + watcher.fov * ray / rays;
            const length = castRay(map, watcher, angle, watcher.range);
            ctx.lineTo(watcher.x + Math.cos(angle) * length, watcher.y + Math.sin(angle) * length);
        }
        ctx.closePath();
        ctx.fill();
    }

    function drawPenguin(ctx, guard) {
        ctx.save();
        ctx.translate(guard.x, guard.y);
        ctx.rotate(guard.angle);
        fillEllipse(ctx, 0.05, 0.06, 0.34, 0.3, "#00000066");
        fillEllipse(ctx, -0.04, -0.29, 0.17, 0.07, "#12171b");
        fillEllipse(ctx, -0.04, 0.29, 0.17, 0.07, "#12171b");
        fillEllipse(ctx, 0, 0, 0.32, 0.28, "#1c232a");
        fillEllipse(ctx, 0.11, 0, 0.17, 0.19, "#f2f2ee");
        fillEllipse(ctx, -0.06, 0, 0.16, 0.19, "#26408b");
        ctx.fillStyle = "#26408b";
        ctx.fillRect(0.08, -0.13, 0.06, 0.26);
        fillEllipse(ctx, -0.06, 0, 0.045, 0.045, "#e7bd72");
        ctx.fillStyle = "#f2a03d";
        ctx.beginPath();
        ctx.moveTo(0.25, -0.06);
        ctx.lineTo(0.42, 0);
        ctx.lineTo(0.25, 0.06);
        ctx.fill();
        [-0.09, 0.09].forEach((side) => {
            fillEllipse(ctx, 0.19, side, 0.05, 0.05, "#ffffff");
            fillEllipse(ctx, 0.21, side, 0.025, 0.025, "#000000");
        });
        ctx.restore();
    }

    function drawCamera(ctx, camera, time) {
        ctx.save();
        ctx.translate(camera.x, camera.y);
        ctx.rotate(camera.angle);
        ctx.fillStyle = "#56656b";
        ctx.fillRect(-0.2, -0.13, 0.36, 0.26);
        fillEllipse(ctx, 0.18, 0, 0.09, 0.09, "#0b0f11");
        fillEllipse(ctx, 0.18, 0, 0.04, 0.04, "#5ab0d6");
        if (Math.sin(time * 6) > 0 || camera.seesPlayer) fillEllipse(ctx, -0.11, -0.06, 0.035, 0.035, "#ff4b4b");
        ctx.restore();
    }

    function drawAgent(ctx, player) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);
        fillEllipse(ctx, 0.04, 0.05, 0.3, 0.27, "#00000066");
        fillEllipse(ctx, 0, 0, 0.29, 0.25, "#2f7d4f");
        fillEllipse(ctx, 0.04, 0, 0.17, 0.17, "#f1c7a0");
        fillEllipse(ctx, -0.02, 0, 0.15, 0.16, "#c8373c");
        ctx.fillStyle = "#f3eddb";
        ctx.fillRect(0.08, -0.15, 0.05, 0.3);
        fillEllipse(ctx, -0.2, 0, 0.065, 0.065, "#f3eddb");
        ctx.restore();
    }

    function drawAlertMark(ctx, watcher) {
        ctx.fillStyle = "#ff5c5c";
        ctx.fillRect(watcher.x - 0.05, watcher.y - 0.95, 0.1, 0.3);
        fillEllipse(ctx, watcher.x, watcher.y - 0.55, 0.06, 0.06, "#ff5c5c");
    }

    // ---------------------------------------------------------------
    // Puzzle registration
    // ---------------------------------------------------------------
    window.OperationXmas.puzzles.set("stealth", {
        isReady(puzzle) {
            const levels = puzzle.levels;
            return Boolean(puzzle.code?.trim()) && Array.isArray(levels) && levels.length > 0 &&
                levels.every((level, index) => {
                    const map = level.map;
                    return Array.isArray(map) && map.length > 0 &&
                        map.every((row) => typeof row === "string" && row.length === map[0].length) &&
                        Boolean(findTile(map, "S")) &&
                        Boolean(findTile(map, index === levels.length - 1 ? "V" : "E")) &&
                        (level.guards || []).every((guard) => Array.isArray(guard.path) && guard.path.length >= 2);
                });
        },
        successMessage: () => "The safe is open!",
        create({ puzzle, container, feedback, isCompleted, onComplete }) {
            const normalise = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");
            const pressed = new Set();
            let state = isCompleted() ? "complete" : "briefing";
            let levelIndex = 0;
            let level;
            let player;
            let alertLevel = 0;
            let alarms = 0;
            let safeLocked = false;
            let ui = null;
            let staticLayer = null;
            let animationFrame = null;
            let lastTime = 0;
            let soundButton = null;
            let audio = null;
            let soundEnabled = true;
            let detectionCueActive = false;

            function soundUnavailable(error) {
                console.warn("Stealth game sound is unavailable.", error);
                soundEnabled = false;
                if (soundButton) {
                    soundButton.disabled = true;
                    soundButton.textContent = "SOUND UNAVAILABLE";
                    soundButton.setAttribute("aria-pressed", "false");
                }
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
                    const settings = {
                        start: { type: "sine", start: 330, end: 440, volume: 0.045, duration: 0.16 },
                        alert: { type: "sine", start: 520, end: 650, volume: 0.035, duration: 0.18 },
                        alarm: { type: "square", start: 190, end: 120, volume: 0.04, duration: 0.35 },
                        cleared: { type: "sine", start: 520, end: 780, volume: 0.07, duration: 0.28 },
                        keypad: { type: "sine", start: 380, end: 480, volume: 0.03, duration: 0.12 },
                        denied: { type: "square", start: 150, end: 105, volume: 0.025, duration: 0.24 },
                        success: { type: "sine", start: 660, end: 880, volume: 0.08, duration: 0.32 },
                        complete: { type: "sine", start: 523, end: 1047, volume: 0.09, duration: 0.48 }
                    }[type];
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();
                    const now = audio.currentTime;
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

            const overlays = {
                briefing: () => ({
                    title: "Infiltrate the London office",
                    text: `Guide Gift Team 5 up ${puzzle.levels.length} floors to the safe. Keep out of the guard penguins' torchlight and the red camera beams. Desks, plants and walls block their view. If you are spotted, the alarm sends you back to the ground floor.`,
                    button: "Start mission"
                }),
                paused: () => ({ title: "Mission paused", text: "The penguins will wait. Resume when you are ready.", button: "Resume" }),
                caught: () => ({
                    title: "Spotted!",
                    text: "A guard penguin raised the alarm. Gift Team 5 slips out and regroups on the ground floor.",
                    button: "Try again",
                    alarm: true
                }),
                cleared: () => ({
                    title: `${level.definition.name} cleared`,
                    text: `Take the stairs up to ${puzzle.levels[levelIndex + 1].name}.`,
                    button: "Climb the stairs"
                }),
                cracked: () => ({
                    title: "Access granted",
                    text: "The vault door clunks and swings open. Time to see what the penguins are hiding.",
                    button: "Open the safe"
                }),
                complete: () => ({ title: "Safe cracked", text: "Gift Team 5 slipped past the penguins and opened the safe." })
            };

            function loadLevel(index) {
                levelIndex = index;
                level = buildLevel(puzzle.levels[index]);
                player = { ...level.start, angle: -Math.PI / 2 };
                alertLevel = 0;
                safeLocked = false;
                pressed.clear();
                detectionCueActive = false;
                if (ui) prepareCanvas();
            }

            function placePlayerBesideSafe() {
                const spot = [[-1, 0], [0, 1], [1, 0], [0, -1]]
                    .map(([dx, dy]) => ({ x: level.safe.x + dx, y: level.safe.y + dy }))
                    .find((position) => !isSolid(level.map, position.x, position.y));
                if (spot) Object.assign(player, spot, { angle: Math.atan2(level.safe.y - spot.y, level.safe.x - spot.x) });
            }

            function say(message, isError = false) {
                feedback.textContent = message;
                feedback.classList.toggle("is-error", isError);
            }

            // ----- State changes -----
            function setState(next) {
                state = next;
                pressed.clear();
                if (!ui) return;
                const hadFocus = ui.root.contains(document.activeElement);
                const overlay = overlays[next]?.();
                if (overlay) {
                    ui.overlayTitle.textContent = overlay.title;
                    ui.overlayText.textContent = overlay.text;
                    ui.overlayButton.hidden = !overlay.button;
                    ui.overlayButton.textContent = overlay.button || "";
                    ui.overlay.classList.toggle("is-alarm", Boolean(overlay.alarm));
                    ui.overlay.hidden = false;
                }
                if (next === "keypad") {
                    ui.codeInput.value = "";
                    ui.keypadStatus.textContent = "";
                    ui.keypad.hidden = false;
                }
                // Move focus before hiding the old panel so focusout does not pause the game.
                if (next === "keypad") {
                    ui.codeInput.focus();
                } else if (next === "playing") {
                    ui.canvas.focus();
                } else if (hadFocus && overlay?.button) {
                    ui.overlayButton.focus();
                }
                if (!overlay) ui.overlay.hidden = true;
                if (next !== "keypad") ui.keypad.hidden = true;
                updateHud();
            }

            function raiseAlarm() {
                alarms += 1;
                alertLevel = 1;
                playSound("alarm");
                setState("caught");
                say("Spotted! The alarm sent Gift Team 5 back to the ground floor.", true);
            }

            function continueFromOverlay() {
                const previousState = state;
                if (state === "caught") {
                    loadLevel(0);
                } else if (state === "cleared") {
                    loadLevel(levelIndex + 1);
                } else if (state === "cracked") {
                    playSound("complete");
                    setState("complete");
                    onComplete();
                    return;
                }
                if (previousState === "briefing") playSound("start");
                else if (previousState === "cleared") playSound("cleared");
                say(`${level.definition.name}: find the way ${level.safe ? "to the safe" : "to the stairs"}.`);
                setState("playing");
            }

            function pause() {
                if (state === "playing") setState("paused");
            }

            function submitCode(event) {
                event.preventDefault();
                if (normalise(ui.codeInput.value) === normalise(puzzle.code)) {
                    say("Access granted. The safe is open!");
                    playSound("success");
                    setState("cracked");
                    return;
                }
                ui.keypadStatus.textContent = "ACCESS DENIED";
                ui.codeInput.select();
                playSound("denied");
            }

            function stepAwayFromSafe() {
                safeLocked = true;
                setState("playing");
            }

            // ----- Simulation -----
            function collides(x, y) {
                const r = PLAYER.radius;
                return isSolid(level.map, x - r, y - r) || isSolid(level.map, x + r, y - r) ||
                    isSolid(level.map, x - r, y + r) || isSolid(level.map, x + r, y + r);
            }

            // When a straight move is blocked but the player partly overlaps an opening, ease them into it.
            function slideTowardGap(movingAlongX, direction, step) {
                const across = movingAlongX ? player.y : player.x;
                const ahead = (movingAlongX ? player.x : player.y) + direction * (PLAYER.radius + 0.05);
                for (const lane of [Math.floor(across - PLAYER.radius), Math.floor(across + PLAYER.radius)]) {
                    const open = movingAlongX
                        ? !isSolid(level.map, ahead, lane + 0.5)
                        : !isSolid(level.map, lane + 0.5, ahead);
                    if (!open) continue;
                    const offset = lane + 0.5 - across;
                    const shift = Math.sign(offset) * Math.min(Math.abs(offset), step);
                    if (movingAlongX && !collides(player.x, player.y + shift)) player.y += shift;
                    if (!movingAlongX && !collides(player.x + shift, player.y)) player.x += shift;
                    return;
                }
            }

            function movePlayer(dt) {
                let dx = 0;
                let dy = 0;
                pressed.forEach((code) => {
                    dx += KEY_DIRECTIONS[code][0];
                    dy += KEY_DIRECTIONS[code][1];
                });
                dx = Math.sign(dx);
                dy = Math.sign(dy);
                if (!dx && !dy) return;
                const step = PLAYER.speed * dt / Math.hypot(dx, dy);
                player.angle = Math.atan2(dy, dx);
                const blockedX = dx !== 0 && collides(player.x + dx * step, player.y);
                if (dx && !blockedX) player.x += dx * step;
                const blockedY = dy !== 0 && collides(player.x, player.y + dy * step);
                if (dy && !blockedY) player.y += dy * step;
                if (blockedX && !dy) slideTowardGap(true, dx, step);
                if (blockedY && !dx) slideTowardGap(false, dy, step);
            }

            function moveGuard(guard, dt) {
                const target = guard.path[guard.target];
                const heading = Math.atan2(target.y - guard.y, target.x - guard.x);
                guard.angle = turnToward(guard.angle, heading, GUARD_TURN_SPEED * dt);
                if (guard.wait > 0) {
                    guard.wait -= dt;
                    return;
                }
                if (Math.abs(angleDifference(guard.angle, heading)) > 0.05) return;
                const remaining = distance(guard, target);
                const step = guard.speed * dt;
                if (remaining <= step) {
                    Object.assign(guard, { x: target.x, y: target.y, wait: guard.pause });
                    guard.target = (guard.target + 1) % guard.path.length;
                } else {
                    guard.x += (target.x - guard.x) / remaining * step;
                    guard.y += (target.y - guard.y) / remaining * step;
                }
            }

            function canSeePlayer(watcher) {
                const range = distance(watcher, player);
                if (range > watcher.range) return false;
                const bearing = Math.atan2(player.y - watcher.y, player.x - watcher.x);
                if (Math.abs(angleDifference(watcher.angle, bearing)) > watcher.fov / 2) return false;
                return hasLineOfSight(level.map, watcher, player);
            }

            function update(dt) {
                level.elapsed += dt;
                movePlayer(dt);
                level.guards.forEach((guard) => moveGuard(guard, dt));
                level.cameras.forEach((camera) => {
                    camera.angle = camera.facing + camera.sweep * Math.sin(level.elapsed * camera.speed);
                });

                let seen = false;
                [...level.guards, ...level.cameras].forEach((watcher) => {
                    watcher.seesPlayer = canSeePlayer(watcher);
                    seen = seen || watcher.seesPlayer;
                });
                if (level.guards.some((guard) => distance(guard, player) < CATCH_DISTANCE)) {
                    raiseAlarm();
                    return;
                }
                alertLevel = seen
                    ? alertLevel + dt / SECONDS_TO_SPOT
                    : Math.max(0, alertLevel - dt / SECONDS_TO_FORGET);
                if (seen && !detectionCueActive) {
                    detectionCueActive = true;
                    playSound("alert");
                } else if (!seen) {
                    detectionCueActive = false;
                }
                if (alertLevel >= 1) {
                    raiseAlarm();
                    return;
                }

                if (level.exit && distance(player, level.exit) < EXIT_REACH) {
                    setState("cleared");
                    say(`${level.definition.name} cleared.`);
                } else if (level.safe) {
                    const toSafe = distance(player, level.safe);
                    if (toSafe > SAFE_REACH + 0.4) safeLocked = false;
                    if (toSafe < SAFE_REACH && !safeLocked) {
                        playSound("keypad");
                        setState("keypad");
                        say("You reached the safe. Enter the passphrase.");
                    }
                }
            }

            // ----- Rendering -----
            function prepareCanvas() {
                const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
                ui.scale = TILE * pixelRatio;
                ui.canvas.width = level.columns * ui.scale;
                ui.canvas.height = level.rows * ui.scale;
                staticLayer = document.createElement("canvas");
                staticLayer.width = ui.canvas.width;
                staticLayer.height = ui.canvas.height;
                const ctx = staticLayer.getContext("2d");
                ctx.scale(ui.scale, ui.scale);
                level.map.forEach((row, y) => [...row].forEach((tile, x) => drawTile(ctx, level.map, tile, x, y)));
                updateHud();
            }

            function updateHud() {
                if (!ui) return;
                ui.floor.textContent = `${levelIndex + 1} / ${puzzle.levels.length}`;
                ui.levelName.textContent = level.definition.name;
                ui.alarms.textContent = String(alarms);
            }

            function draw() {
                const ctx = ui.context;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(staticLayer, 0, 0);
                ctx.setTransform(ui.scale, 0, 0, ui.scale, 0, 0);
                level.cameras.forEach((camera) => drawCone(ctx, level.map, camera, "255, 92, 92"));
                level.guards.forEach((guard) => drawCone(ctx, level.map, guard, "255, 214, 120"));
                if (level.safe && !safeLocked && distance(player, level.safe) < SAFE_REACH + 1.5) {
                    ctx.strokeStyle = "#e7bd72";
                    ctx.lineWidth = 0.06;
                    ctx.strokeRect(level.safe.x - 0.55, level.safe.y - 0.55, 1.1, 1.1);
                }
                level.cameras.forEach((camera) => drawCamera(ctx, camera, level.elapsed));
                level.guards.forEach((guard) => drawPenguin(ctx, guard));
                drawAgent(ctx, player);
                [...level.guards, ...level.cameras]
                    .filter((watcher) => watcher.seesPlayer && state === "playing")
                    .forEach((watcher) => drawAlertMark(ctx, watcher));
                ui.meter.style.width = `${Math.min(alertLevel, 1) * 100}%`;
                ui.meterBox.setAttribute("aria-valuenow", String(Math.round(Math.min(alertLevel, 1) * 100)));
            }

            function tick(time) {
                const dt = Math.min((time - lastTime) / 1000, 0.05);
                lastTime = time;
                if (state === "playing") update(dt);
                if (ui) {
                    draw();
                    animationFrame = window.requestAnimationFrame(tick);
                }
            }

            // ----- Input -----
            function onKeyDown(event) {
                if (event.key.startsWith("Arrow")) event.stopPropagation();
                if (event.target === ui.codeInput) {
                    if (event.key === "Escape") stepAwayFromSafe();
                    return;
                }
                if (state !== "playing") return;
                if (KEY_DIRECTIONS[event.code]) {
                    event.preventDefault();
                    event.stopPropagation();
                    pressed.add(event.code);
                } else if (event.key === "Escape" || event.key === "p" || event.key === "P") {
                    pause();
                }
            }

            function onKeyUp(event) {
                pressed.delete(event.code);
            }

            function onTouchStart(event) {
                const button = event.target.closest("[data-direction]");
                if (!button || state !== "playing") return;
                event.preventDefault();
                pressed.add(button.dataset.direction);
            }

            function onTouchEnd(event) {
                const button = event.target.closest("[data-direction]");
                if (button) pressed.delete(button.dataset.direction);
            }

            function onFocusOut(event) {
                if (!ui.root.contains(event.relatedTarget)) pause();
            }

            function onWindowBlur() {
                pressed.clear();
                pause();
            }

            function onVisibilityChange() {
                if (document.hidden) onWindowBlur();
            }

            // ----- Lifecycle -----
            loadLevel(state === "complete" ? puzzle.levels.length - 1 : 0);
            if (state === "complete") placePlayerBesideSafe();

            return {
                mount() {
                    container.innerHTML = `
                        <div class="stealth-game" id="stealth-game">
                            <div class="stealth-hud">
                                <span>FLOOR <strong id="stealth-floor"></strong></span>
                                <span id="stealth-level-name"></span>
                                <span>ALARMS <strong id="stealth-alarms"></strong></span>
                                <button class="stealth-sound" type="button" aria-pressed="true">SOUND ON</button>
                                <span class="stealth-detection">DETECTION
                                    <span class="stealth-meter" id="stealth-meter" role="meter" aria-label="Detection" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></span>
                                </span>
                            </div>
                            <div class="stealth-stage">
                                <canvas id="stealth-canvas" tabindex="0" role="img" aria-label="Top-down map of the penguin office" aria-describedby="stealth-help"></canvas>
                                <div class="stealth-overlay" id="stealth-overlay" hidden>
                                    <h3 id="stealth-overlay-title"></h3>
                                    <p id="stealth-overlay-text"></p>
                                    <button class="button button-primary" id="stealth-overlay-button" type="button"></button>
                                </div>
                                <form class="stealth-overlay stealth-keypad" id="stealth-keypad" hidden>
                                    <p class="stealth-keypad-brand">PENGUIN SECURE VAULT</p>
                                    <label for="stealth-code">Enter the passphrase</label>
                                    <input id="stealth-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">
                                    <p class="stealth-keypad-status" id="stealth-keypad-status" role="status" aria-live="assertive"></p>
                                    <div class="stealth-keypad-actions">
                                        <button class="button button-secondary" id="stealth-step-away" type="button">Step away</button>
                                        <button class="button button-primary" type="submit">Enter code</button>
                                    </div>
                                </form>
                            </div>
                            <div class="stealth-touch" aria-label="Movement controls">
                                <button type="button" data-direction="ArrowUp" aria-label="Move up">&#9650;</button>
                                <button type="button" data-direction="ArrowLeft" aria-label="Move left">&#9664;</button>
                                <button type="button" data-direction="ArrowDown" aria-label="Move down">&#9660;</button>
                                <button type="button" data-direction="ArrowRight" aria-label="Move right">&#9654;</button>
                            </div>
                            <p class="stealth-help" id="stealth-help">Move with the arrow keys or WASD (or the on-screen pad on touch screens). Yellow cones are guard penguins and red cones are security cameras; the detection meter fills while you are in view. Reach the green stairs on each floor, then the safe on the top floor. Press Escape or P to pause.</p>
                        </div>`;
                    const byId = (id) => container.querySelector(`#${id}`);
                    ui = {
                        root: byId("stealth-game"),
                        canvas: byId("stealth-canvas"),
                        overlay: byId("stealth-overlay"),
                        overlayTitle: byId("stealth-overlay-title"),
                        overlayText: byId("stealth-overlay-text"),
                        overlayButton: byId("stealth-overlay-button"),
                        keypad: byId("stealth-keypad"),
                        codeInput: byId("stealth-code"),
                        keypadStatus: byId("stealth-keypad-status"),
                        floor: byId("stealth-floor"),
                        levelName: byId("stealth-level-name"),
                        alarms: byId("stealth-alarms"),
                        meterBox: byId("stealth-meter"),
                        meter: byId("stealth-meter").firstElementChild,
                        listeners: new AbortController()
                    };
                    ui.context = ui.canvas.getContext("2d");
                    const { signal } = ui.listeners;
                    soundButton = container.querySelector(".stealth-sound");
                    soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                    soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    soundButton.addEventListener("click", () => {
                        soundEnabled = !soundEnabled;
                        soundButton.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
                        soundButton.setAttribute("aria-pressed", String(soundEnabled));
                    }, { signal });

                    const touchPad = container.querySelector(".stealth-touch");
                    ui.root.addEventListener("keydown", onKeyDown, { signal });
                    ui.root.addEventListener("keyup", onKeyUp, { signal });
                    ui.root.addEventListener("focusout", onFocusOut, { signal });
                    ui.overlayButton.addEventListener("click", continueFromOverlay, { signal });
                    ui.keypad.addEventListener("submit", submitCode, { signal });
                    byId("stealth-step-away").addEventListener("click", stepAwayFromSafe, { signal });
                    touchPad.addEventListener("pointerdown", onTouchStart, { signal });
                    ["pointerup", "pointercancel", "pointerout"].forEach((type) => touchPad.addEventListener(type, onTouchEnd, { signal }));
                    touchPad.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
                    window.addEventListener("blur", onWindowBlur, { signal });
                    document.addEventListener("visibilitychange", onVisibilityChange, { signal });

                    prepareCanvas();
                    if (isCompleted()) {
                        state = "complete";
                    } else if (state === "playing" || state === "keypad") {
                        safeLocked = state === "keypad";
                        state = "paused";
                    }
                    setState(state);
                    lastTime = performance.now();
                    animationFrame = window.requestAnimationFrame(tick);
                },
                unmount() {
                    if (!ui) return;
                    window.cancelAnimationFrame(animationFrame);
                    ui.listeners.abort();
                    pressed.clear();
                    if (state === "playing") state = "paused";
                    if (audio) {
                        audio.close().catch((error) => console.warn("Could not close stealth game audio.", error));
                        audio = null;
                    }
                    ui = null;
                }
            };
        }
    });
})();
