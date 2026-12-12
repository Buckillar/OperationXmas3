window.OperationXmas.chapters.push({
    id: "chapter-7",
    title: "Chapter Seven",
    scenes: [
        {
            page: 1,
            title: "A narrow escape",
            text: "The snowmobile came sliding to a stop. You still have a little time, you have saved the North Pole, now to save yourself and any one nearby!",
            image: "image/story/c7p1.jpeg",
            alt: "Gift Team 5 gathers at the snowy North Pole as Santa's sleigh flies overhead."
        },
        {
            page: 2,
            title: "Inside the bomb",
            text: "You scramble around the back of the snowmobile, the bombs outer casing has loosened in the excitement of its travels! You remove the outer casing and look at the inside.",
            image: "image/story/c7p2.jpeg",
            alt: "Gift Team 5 gathers at the snowy North Pole as Santa's sleigh flies overhead."
        }
    ],
    puzzle: {
        type: "bomb-disarm",
        title: "Disarm the bomb",
        prompt: "Tune both frequency sliders to find four signals. Decode their transmissions to discover the four-digit code.",
        signals: [
            { frequency: [18, 74], position: 2, digit: 0 },
            { frequency: [38, 24], position: 4, digit: 6 },
            { frequency: [67, 84], position: 1, digit: 7 },
            { frequency: [86, 41], position: 3, digit: 2 }
        ]
    },
    endMessage: "The bomb is safe and the North Pole is secure."
});
