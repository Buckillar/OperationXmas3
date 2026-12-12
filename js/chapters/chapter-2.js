window.OperationXmas.chapters.push({
    id: "chapter-2",
    title: "Chapter Two",
    endMessage: "End of Chapter Two. More intel coming soon.",
    scenes: [
        {
            page: 1,
            title: "The long wait",
            text: "The encrypted data began decrypting; progress was slow but the trip back to port was going to take a while, so you crack open a Minty Iced Cocoa and relax.",
            image: "image/story/c2p1.jpeg",
            alt: "Gift Team 5 waits as the data decrypts on the laptop."
            
        },
        {
            page: 2,
            title: "Coal sack",
            text: "Decryption revealed coordinates to London and a single phrase: Coal sack. Gift Team 5 need to get to London and quickly. It looks like the coordinates point to an office. Not knowing what to expect, you turn up at the London office. It's swarming with Penguins! You are going to have to wait until dusk.",
            image: "image/story/c2p2.jpeg",
            alt: "Gift Team 5 arrives at the London office."
        },
        {
            page: 3,
            title: "The London office",
            text: "Dusk arrives, and the Penguins have left for the evening. You can still see guards, and there are cameras to avoid, but you must see what is happening in this building and what is so important about the phrase “Coal Sack”!",
            image: "image/story/c2p3.jpeg",
            alt: "Gift Team 5 prepares to infiltrate the London office."
        }
    ],
    // Map key: # wall, . floor, D desk, P plant, S start, E stairs to the next floor, V safe.
    // Positions are [column, row] from the top-left (0-based). Camera "facing" is in
    // degrees: 0 = right, 90 = down, 180 = left, 270 = up; "sweep" swings either side.
    // Guards walk their path in a loop; a two-point path walks back and forth.
    puzzle: {
        type: "stealth",
        title: "Infiltrate the London office",
        prompt: "Sneak Gift Team 5 up four floors of the penguin office to the safe. Avoid the guard penguins and security cameras: getting caught raises the alarm and sends you back to the ground floor. Crack the safe with the phrase from Clive's data drive to unlock the next chapter.",
        code: "Coal sack",
        levels: [
            {
                name: "Ground floor: Reception",
                map: [
                    "####################",
                    "#S....#............#",
                    "#.....#..DD....DD..#",
                    "#..P..#............#",
                    "#.....#..DD....DD..#",
                    "#..................#",
                    "#.....#............#",
                    "###.######.#########",
                    "#..................#",
                    "#..DD...DD...DD....#",
                    "#..................#",
                    "#P...............E.#",
                    "####################"
                ],
                guards: [
                    { path: [[1, 8], [12, 8], [12, 10], [1, 10]] }
                ],
                cameras: [
                    { at: [18, 8], facing: 160, sweep: 30, range: 5 }
                ]
            },
            {
                name: "First floor: Open-plan office",
                map: [
                    "####################",
                    "#E.................#",
                    "#..DD..DD..DD..DD..#",
                    "#..................#",
                    "#..DD..DD..DD..DD..#",
                    "#..................#",
                    "########.####.######",
                    "#...........#......#",
                    "#.DD...DD...#..P...#",
                    "#...........#......#",
                    "#.DD...DD..........#",
                    "#...........#....S.#",
                    "####################"
                ],
                guards: [
                    { path: [[1, 5], [18, 5]], speed: 1.6 },
                    { path: [[18, 3], [1, 3]], speed: 1.4 }
                ],
                cameras: [
                    { at: [1, 7], facing: 15, sweep: 30, range: 7 },
                    { at: [18, 1], facing: 180, sweep: 25, range: 7 }
                ]
            },
            {
                name: "Second floor: Security operations",
                map: [
                    "####################",
                    "#S..#..............#",
                    "#...#..DD...DD..P..#",
                    "#..................#",
                    "########.######.####",
                    "#..................#",
                    "#..DD...DD...DD....#",
                    "#..................#",
                    "####.#######.#######",
                    "#..................#",
                    "#..DD...DD...DD....#",
                    "#P...............E.#",
                    "####################"
                ],
                guards: [
                    { path: [[5, 3], [18, 3]], speed: 1.7, pause: 0.6 },
                    { path: [[18, 7], [1, 7]], speed: 1.8, pause: 0.6 },
                    { path: [[1, 9], [15, 9]], speed: 1.6 }
                ],
                cameras: [
                    { at: [1, 5], facing: 10, sweep: 35, range: 7 },
                    { at: [18, 9], facing: 155, sweep: 40, range: 6 }
                ]
            },
            {
                name: "Top floor: The vault",
                map: [
                    "####################",
                    "#S.#.........#....V#",
                    "#..#..P...P..#.....#",
                    "#..#.........#..D..#",
                    "#..#####.#####.#####",
                    "#..................#",
                    "#..................#",
                    "#####.######.###.###",
                    "#.......#.....#....#",
                    "#..DD...#..D..#....#",
                    "#.......#.....#..P.#",
                    "#..P...............#",
                    "####################"
                ],
                guards: [
                    { path: [[1, 6], [18, 6]], speed: 1.7 },
                    { path: [[4, 11], [18, 11]], speed: 1.5 }
                ],
                cameras: [
                    { at: [18, 5], facing: 180, sweep: 25, range: 7 },
                    { at: [18, 3], facing: 200, sweep: 35, range: 5 }
                ]
            }
        ]
    }
});
