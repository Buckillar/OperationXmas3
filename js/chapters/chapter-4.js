window.OperationXmas.chapters.push({
    id: "chapter-4",
    title: "Chapter Four",
    scenes: [
        {
            page: 1,
            title: "An empty station",
            text: "Notting Hill Gate station is empty with no one around, there is no sign of Penguin activity either. This is truly a first for Gift Team 5! You dial through to Headquarters to see if they can help.",
            image: "image/story/c4p1.jpeg",
            alt: "Notting Hill Gate station is empty."
        
        },
        {
            page: 2,
            title: "Clive's latest intel",
            text: "HQ patch you straight through to the Naughty and Nice List team who have information from Clive again. According to Clive the Penguins were joking about the bosses love of Barry Blotter the Squid with Magical Ink! They used this to inspire the secret section of the station.",
            image: "image/story/c4p2.jpeg",
            alt: "Clive's latest intel."
        },
        {
            page: 3,
            title: "Platform 3 and 6/8ths",
            text: "Ahh of course Barry Blotter rode the Coral Shell Express from platform 3 and 6/8ths. Gift Team 5 rush to platform 3 and look around. Thermal imaging picks up a colder than usual spot between some of the columns and more worn than other brick. Oh this is too easy!",
            image: "image/story/c4p3.jpeg",
            alt: "Platform 3 and 6/8ths."
        },
        {
            page: 4,
            title: "The secret train",
            text: "Pressing in the brick opens up a door an underground tunnel, time to go explore. Going down the tunnel seems familiar, its very much like the tunnel in the underground secret base on the Island off of Argentina you explored last year. Oh look another secret train sneak on to! Gift Team 5 sneak onto the train.",
            image: "image/story/c4p4.jpeg",
            alt: "The secret train."
        },
        {
            page: 5,
            title: "The robot's test",
            text: "As you board the empty train a robot penguin security officer approaches you from no where! To remain on this train you much pass my test that all Penguins know. If you don't you will be detained! Please go to the nearest terminal to start the test.",
            image: "image/story/c4p5.jpeg",
            alt: "The robot's test."
        }
    ],
    puzzle: {
        type: "terminal",
        title: "Penguin security clearance",
        prompt: "The robot penguin directs you to an old terminal. Pass all three tests to stay aboard the secret train.",
        totalParts: 3,
        steps: [
            {
                title: "Animal alterations",
                instruction: "You can change one letter in each of these words to make an animal. Then if you go back to the original letters that you changed from top to bottom, they spell another animal. What is it?",
                words: ["CULTURE", "HURTLE", "WHILE", "TIMER", "PEAR"],
                answer: "chimp"
            },
            {
                title: "Animal sequence",
                instruction: "Looking at the list of animal names below, which of the following would logically come next?",
                words: ["Aardvark", "Rabbit", "Raccoon", "Haddock", "Honeybee"],
                answer: "giraffe"
            },
            {
                title: "Animal fractions",
                instruction: "Which animal is half goat and one third cow?",
                answer: "cat"
            }
        ]
    }
});
