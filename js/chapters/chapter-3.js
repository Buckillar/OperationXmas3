window.OperationXmas.chapters.push({
    id: "chapter-3",
    title: "Chapter Three",
    scenes: [
        {
            page: 1,
            title: "Inside the safe",
            text: "The safe was full of money, and some paper files. You don't want to end up on the naughty list so take photos of the files and replace everything. You then escape the way you entered.",
            image: "image/story/c3p1.jpeg",
            alt: "Gift Team 5 inside the safe."
        
        },
        {
            page: 2,
            title: "The London safehouse",
            text: "The London safehouse was impeccable, filled with Cocoa dispensers and all the candy canes a hungry Gift Team could eat. Poring over the photos of the files there doesn't seem to be anything obvious.",
            image: "image/story/c3p2.jpeg",
            alt: "Gift Team 5 at the London safehouse."
        
        },
        {
            page: 3,
            title: "One last try",
            text: "Claus AI is no help either. This is a predicament. Have you been led on a wild-goose chase? It makes no sense. One last try... The first photo was some HR complaints filed by a Penguin who loved the rules too much and seemed to make all the other Penguins' lives a misery.",
            image: "image/story/c3p3.jpeg",
            alt: "Gift Team 5 reviewing the first photo."
        },
        {
            page: 4,
            title: "The back of the map",
            text: "The 3rd file was empty except a map of the London underground, 4th file showed more HR complaints. In the background of the photo you could see where you flicked over the map in your haste to photograph all the files, there was some handwriting on the back of it!",
            image: "image/story/c3p4.jpeg",
            alt: "The back of the map with handwriting."
        },
        {
            page: 5,
            title: "The next clue",
            text: "Claus AI enhanced the image, the handwriting was a web address. Maybe this is the next clue? You enter a website address into your laptop and have a look...",
            image: "image/story/c3p5.jpeg",
            alt: "Gift Team 5 entering the web address."
        }
    ],
    puzzle: {
        type: "crossword",
        title: "The Christmas Film Crossword",
        prompt: "The handwritten address opens a Christmas film crossword website. Solve its clues to uncover your next destination. You can consult the photographed Underground map at any time.",
        rows: 11,
        columns: 15,
        entries: [
            { number: 1, direction: "across", row: 0, column: 8, answer: "EIGHT", clue: "How many couples are featured in Love Actually? Write the number as a word. (5)" },
            { number: 1, direction: "down", row: 0, column: 8, answer: "ELF", clue: "Which Christmas film features a journey through the Candy Cane forest to New York? (3)" },
            { number: 2, direction: "down", row: 0, column: 12, answer: "TURBOMAN", clue: "In Jingle All the Way, which action figure is Arnold Schwarzenegger desperate to buy? (5,3)" },
            { number: 3, direction: "down", row: 0, column: 14, answer: "HUGHGRANT", clue: "In Love Actually, who plays the newly elected Prime Minister? (4,5)" },
            { number: 4, direction: "down", row: 1, column: 2, answer: "CLARENCE", clue: "What is the guardian angel's name in It's a Wonderful Life? (8)" },
            { number: 5, direction: "down", row: 2, column: 6, answer: "COURTROOM", clue: "What type of room is the last third of Miracle on 34th Street mostly set in? (5,4)" },
            { number: 6, direction: "across", row: 4, column: 0, answer: "PARIS", clue: "Which European city are the McCallisters flying to when they leave Kevin behind? (5)" },
            { number: 7, direction: "across", row: 4, column: 9, answer: "ZERO", clue: "What is the ghost dog's name in The Nightmare Before Christmas? (4)" },
            { number: 8, direction: "across", row: 6, column: 2, answer: "NAKATOMIPLAZA", clue: "In Die Hard, what is the name of the Los Angeles tower taken over by Hans Gruber's gang? (8,5)" },
            { number: 9, direction: "across", row: 10, column: 6, answer: "MISTLETOE", clue: "In Batman Returns, what decoration do Batman and Cat Woman say 'can be deadly if you eat it'? (9)" }
        ],
        hint: "Where the Holly coloured lines cross.",
        map: "image/puzzle3/London-tube-map-2026.png",
        station: "Notting Hill Gate"
    }
});
