window.QUIZ_DATA = {
    title: "Select AND Tick",
    type: "select-and-tick",
    name: "select_and_tick",
    description: "",

    select_and_tick: {
        questions: [
            {
                id: 1,
                before: "They", options: ["am", "are"], after: "brothers.", correctWord: "are",
                images: [
                    { id: "a", src: "/images/q1a.png", correct: false },
                    { id: "b", src: "/images/q1b.png", correct: true }
                ]
            },
            {
                id: 2,
                before: "The cat", options: ["is", "am"], after: "black.", correctWord: "is",
                images: [
                    { id: "a", src: "/images/q2a.png", correct: true },
                    { id: "b", src: "/images/q2b.png", correct: false }
                ]
            },
            {
                id: 3,
                before: "You", options: ["is", "are"], after: "eight.", correctWord: "are",
                images: [
                    { id: "a", src: "/images/q3a.png", correct: false },
                    { id: "b", src: "/images/q3b.png", correct: true }
                ]
            },
            {
                id: 4,
                before: "The cat", options: ["is", "am"], after: "black.", correctWord: "is",
                images: [
                    { id: "a", src: "/images/q2a.png", correct: true },
                    { id: "b", src: "/images/q2b.png", correct: false }
                ]
            },
            {
                id: 5,
                before: "You", options: ["is", "are"], after: "eight.", correctWord: "are",
                images: [
                    { id: "a", src: "/images/q3a.png", correct: false },
                    { id: "b", src: "/images/q3b.png", correct: true }
                ]
            }
        ]
    },

};
