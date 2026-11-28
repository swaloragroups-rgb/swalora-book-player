window.QUIZ_DATA = {
    title: "Insert any of these vowel pairs to make meaningful words. ",
    type: "listen-and-play",
    description: "Arrange the words correctly.",

     fib_sentence_blanks: {
        titlePrefix: "A",
        title: "Scan and listen to the dialogues. Fill in the blanks with the phrases from the box.",
        wordBox: [
            "You’re very kind.",
            "Don’t mention it.",
            "Thank you so much.",
            "You’re welcome.",
            "I am very grateful.",
            "That’s alright!"
        ],
        image: "",
        questions: [
            {
                id: 1,
                sentence: "<h1>Tourist:</h1> Hello, could you please tell me the way to the railway station?\n<strong>Man:</strong> Sure, go straight, then take a right turn. The station is just a short walk from there.\n <strong>Tourist:</strong> ........... \n<strong>Man:</strong> ...........",
                answers: ["Thank you so much.", "You’re welcome."]
            },
            {
                id: 2,
                sentence: "<strong>Patient:</strong> Doctor, I have high fever.\n<strong>Doctor:</strong> Don’t worry. Come and see me in the morning tomorrow.\n<strong>Patient:</strong> Doctor, I am not sure if I will be able to come in the morning. My mother has to go to work tomorrow. Could you suggest some medicine I can take? I will come in the evening.\n<strong>Doctor:</strong> Okay, take one tablet after breakfast.\n<strong>Patient:</strong> ...........\n<strong>Doctor:</strong> ...........", 
                answers: ["I am very grateful.", "That’s alright!"]
            },
            {
                id: 3,
                sentence: "<strong>Old Woman:</strong> Officer, could you please help me cross the road? I can’t do it on my own in this much traffic!\n<strong>Traffic policeman:</strong> Of course! Let me help you.\n<strong>Old woman:</strong> I can’t thank you enough! ...........\n<strong>Traffic Policeman:</strong> ........... Glad I could be of help.",
                answers: ["You’re very kind.", "Don’t mention it."]
            }
        ]
    },

    listen_and_play: {
        "type": "listen-and-play",
        "title": "Listen and learn the words",
        "words": [
            {
                "id": 1,
                "word": "communication",
                "audio": ""
            },
            {
                "id": 2,
                "word": "consequences",
                "audio": ""
            },
            {
                "id": 3,
                "word": "digital natives",
                "audio": ""
            },
            {
                "id": 4,
                "word": "drawbacks",
                "audio": ""
            },
            {
                "id": 5,
                "word": "enormous",
                "audio": ""
            },
            {
                "id": 6,
                "word": "furthermore",
                "audio": ""
            },
            {
                "id": 7,
                "word": "global village",
                "audio": "audios/global village.mp3"
            },
            {
                "id": 8,
                "word": "hackers",
                "audio": "audios/hackers.mp3"
            },
            {
                "id": 9,
                "word": "philosopher",
                "audio": "audios/philosopher.mp3"
            },
            {
                "id": 10,
                "word": "potential",
                "audio": "audios/potential.mp3"
            },
            {
                "id": 11,
                "word": "prediction",
                "audio": "audios/prediction.mp3"
            },
            {
                "id": 12,
                "word": "revolution",
                "audio": "audios/revolution.mp3"
            },
            {
                "id": 13,
                "word": "snail mail",
                "audio": "audios/snail mail.mp3"
            },
            {
                "id": 14,
                "word": "streaming",
                "audio": "audios/streaming.mp3"
            },
            {
                "id": 15,
                "word": "town square",
                "audio": "audios/town square.mp3"
            }
        ]
    },

    mcq_with_options: {
        image: "./images/2.png",
        questions: [
            {
                question: "What is the capital of India?",
                options: ["Mumbai", "Kolkata", "New Delhi", "Chennai"],
                correctIndex: 2
            },
            {
                question: "Which planet is known as the Red Planet?",
                options: ["Venus", "Mars", "Jupiter", "Saturn"],
                correctIndex: 1
            },
            {
                question: "How many days are there in a week?",
                options: ["5", "6", "7", "8"],
                correctIndex: 2
            },
            {
                question: "Which animal is called the King of the Jungle?",
                options: ["Tiger", "Elephant", "Lion", "Bear"],
                correctIndex: 2
            },
            {
                question: "What colour are the leaves of a plant?",
                options: ["Red", "Blue", "Yellow", "Green"],
                correctIndex: 3
            },
            {
                question: "Which is the largest ocean in the world?",
                options: ["Atlantic Ocean", "Indian Ocean", "Pacific Ocean", "Arctic Ocean"],
                correctIndex: 2
            }
        ]
    },


    match_activity: {
        backgroundImage: "./images/1.png",
        title: "Match.",
        leftItems: [
            { id: 1, label: "dog" },
            { id: 2, label: "cat" },
            { id: 3, label: "hat" },
            { id: 4, label: "igloo" },
            { id: 5, label: "umbrella" },
            { id: 6, label: "egg" },
            { id: 7, label: "apple" },
            { id: 8, label: "orange" },
            { id: 9, label: "banana" }
        ],
        rightItems: [
            { letter: "a", text: "orange", correctMatch: 8 },
            { letter: "b", text: "apple", correctMatch: 7 },
            { letter: "c", text: "cat", correctMatch: 2 },
            { letter: "d", text: "egg", correctMatch: 6 },
            { letter: "e", text: "dog", correctMatch: 1 },
            { letter: "f", text: "umbrella", correctMatch: 5 },
            { letter: "g", text: "igloo", correctMatch: 4 },
            { letter: "h", text: "hat", correctMatch: 3 },
            { letter: "i", text: "banana", correctMatch: 9 }
        ]
    },


    fib_with_OneBlank: {
        titlePrefix: "A",
        title: "Write the past participle form of the verbs below.",
        image: "./images/2.png",
        wordBox: ["come", "given", "put", "eaten", "known", "heard", "made", "found", "seen", "done", "had", "written", "run", "got", "slept", "told"],
        questions: [
            { id: 1, word: "come", answer: "come" },
            { id: 2, word: "give", answer: "given" },
            { id: 3, word: "put", answer: "put" },
            { id: 4, word: "eat", answer: "eaten" },
            { id: 5, word: "know", answer: "known" },
            { id: 6, word: "hear", answer: "heard" },
            { id: 7, word: "make", answer: "made" },
            { id: 8, word: "find", answer: "found" },
            { id: 9, word: "see", answer: "seen" },
            { id: 10, word: "do", answer: "done" },
            { id: 11, word: "have", answer: "had" },
            { id: 12, word: "write", answer: "written" },
            { id: 13, word: "run", answer: "run" },
            { id: 14, word: "get", answer: "got" },
            { id: 15, word: "sleep", answer: "slept" },
            { id: 16, word: "tell", answer: "told" }
        ]
    },

    //---------------------------------------------------------------------------
    // Highlight & Erase

    highlight_and_erase: {
        title: "Highlight the correct words.",
        image: "./images/2.png",
        questions: [
            {
                words: ["The", "boy", "and", "the", "girl", "are", "in", "the", "park."],
                correctIndices: [1, 4, 8]
            },
            {
                words: ["Cats", "miaow."],
                correctIndices: [0]
            },
            {
                words: ["I", "keep", "the", "water", "in", "the", "pot."],
                correctIndices: [3, 6]
            },
            {
                words: ["Dad", "makes", "soup."],
                correctIndices: [0, 2]
            },
            {
                words: ["We", "like", "apples", "and", "bananas."],
                correctIndices: [2, 4]
            },
            {
                words: ["Your", "house", "is", "big."],
                correctIndices: [1]
            }
        ]
    },

    word_formation: {
        title: "Prefix, Suffix & Compound Words",
        description: "Form new words by combining prefixes, suffixes, or base words.",
        questions: [
            // Prefixes
            {
                id: 1,
                part1: { text: "", isBlank: true, answer: "un" },
                part2: { text: "fair", isBlank: false },
                result: { text: "", isBlank: true, answer: "unfair" }
            },
            {
                id: 2,
                part1: { text: "", isBlank: true, answer: "dis" },
                part2: { text: "agree", isBlank: false },
                result: { text: "", isBlank: true, answer: "disagree" }
            },
            {
                id: 3,
                part1: { text: "", isBlank: true, answer: "re" },
                part2: { text: "fill", isBlank: false },
                result: { text: "", isBlank: true, answer: "refill" }
            },
            // Suffixes
            {
                id: 4,
                part1: { text: "hurt", isBlank: false },
                part2: { text: "", isBlank: true, answer: "ful" },
                result: { text: "", isBlank: true, answer: "hurtful" }
            },
            {
                id: 5,
                part1: { text: "perform", isBlank: false },
                part2: { text: "", isBlank: true, answer: "er" },
                result: { text: "", isBlank: true, answer: "performer" }
            },
            {
                id: 6,
                part1: { text: "forget", isBlank: false },
                part2: { text: "", isBlank: true, answer: "ful" },
                result: { text: "", isBlank: true, answer: "forgetful" }
            },
            // Compound Words
            {
                id: 7,
                part1: { text: "sun", isBlank: false },
                part2: { text: "flower", isBlank: false },
                result: { text: "", isBlank: true, answer: "sunflower" }
            },
            {
                id: 8,
                part1: { text: "rain", isBlank: false },
                part2: { text: "coat", isBlank: false },
                result: { text: "", isBlank: true, answer: "raincoat" }
            }
        ]
    },

    fib_correct_incorrect: {
        titlePrefix: "B",
        title: "Underline the pronoun and write its person, number and gender.",

        questions: [
            {
                id: 1,
                sentence: "The coach trained them.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Plural",
                gender: "Common"
            },
            {
                id: 2,
                sentence: "You are very polite.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "2nd",
                number: "Singular/Plural",
                gender: "Common"
            },
            {
                id: 3,
                sentence: "We are going to the museum.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "1st",
                number: "Plural",
                gender: "Common"
            },
            {
                id: 4,
                sentence: "I love reading storybooks.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "1st",
                number: "Singular",
                gender: "Common"
            },
            {
                id: 5,
                sentence: "He is playing cricket.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Singular",
                gender: "Masculine"
            },
            {
                id: 6,
                sentence: "She is dancing on the stage.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Singular",
                gender: "Feminine"
            },
            {
                id: 7,
                sentence: "They are reading books.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Plural",
                gender: "Common"
            },
            {
                id: 8,
                sentence: "The teacher spoke to him.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Singular",
                gender: "Masculine"
            },
            {
                id: 9,
                sentence: "It is trying to go under the table.",
                incorrect: null,
                correct: null,
                correct_sentence: null,
                noun: null,
                noun_case: null,
                person: "3rd",
                number: "Singular",
                gender: "Neuter"
            }
        ]
    },

    compound_nouns_pictures: {
        titlePrefix: "D",
        title: "Identify the compound nouns from the pictures given below.",
        questions: [
            {
                id: 1,
                part1: { image: "./images/1.png", text: null },
                part2: { image: "./images/2.png", text: null },
                answer: "sunflower"
            },
            {
                id: 2,
                part1: { image: "./images/3.png", text: null },
                part2: { image: "./images/4.png", text: null },
                answer: "raincoat"
            },
            {
                id: 3,
                part1: { image: "./images/1.png", text: null },
                part2: { image: "./images/2.png", text: null },
                answer: "starfish"
            },
            {
                id: 4,
                part1: { image: "./images/3.png", text: null },
                part2: { image: "./images/4.png", text: null },
                answer: "cupcake"
            }
            ,
            {
                id: 1,
                part1: { image: null, text: "sun" },
                part2: { image: null, text: "flower" },
                answer: "sunflower"
            },
            {
                id: 2,
                part1: { image: null, text: "rain" },
                part2: { image: null, text: "coat" },
                answer: "raincoat"
            },
            {
                id: 3,
                part1: { image: null, text: "star" },
                part2: { image: null, text: "fish" },
                answer: "starfish"
            },
            {
                id: 4,
                part1: { image: null, text: "cup" },
                part2: { image: null, text: "cake" },
                answer: "cupcake"
            }
        ]
    },

    mcq: {
        backgroundImage: "./images/background.png",
        questions: [
            {
                question: "Which word is an emphasising adjective?",
                options: ["big", "very", "green", "fast"],
                correctIndex: 1
            },
            {
                question: "Identify the emphasising adjective in, 'She told the actual truth about the event.'",
                options: ["event", "truth", "told", "actual"],
                correctIndex: 3
            },
            {
                question: "Which is an indefinite adjective?",
                options: ["Indian", "each", "tired", "noisy"],
                correctIndex: 1
            },
            {
                question: "Choose the sentence with an indefinite adjective.",
                options: [
                    "This is the real reason.",
                    "Few students finished early.",
                    "He found his own pen.",
                    "That is a red apple."
                ],
                correctIndex: 1
            },
            {
                question: "What does the adjective own show in this sentence: 'She wrote her own speech.'",
                options: ["colour", "time", "ownership", "size"],
                correctIndex: 2
            }
        ]
    },

    //----------------------------Fill in the blanks-----------------------------------------------

    fib_with_img: {
        backgroundImage: "",

        // Vowel pair word bank shown at top (ee | ai | us | ea | ie | ou | oi)
        chips: ["ee", "ai", "us", "ea", "ie", "ou", "oi"],

        questions: [
            // Row 1
            {
                id: 1,
                image: "./images/1.png",               // add image path here e.g. "./images/language.png"
                placeholder: "lang________ge",
                prefix: "lang",
                suffix: "ge",
                blanks: "uaaaa",            // correct answer: language
            },
            {
                id: 2,
                image: "",               // add image path here e.g. "./images/early.png"
                placeholder: "__rly",
                prefix: "",
                suffix: "rly",
                blanks: "ea",            // correct answer: early
            },
            {
                id: 3,
                image: "",               // add image path here e.g. "./images/treat.png"
                placeholder: "tr__t",
                prefix: "tr",
                suffix: "t",
                blanks: "ea",            // correct answer: treat
            },

            // Row 2
            {
                id: 4,
                image: "",               // add image path here e.g. "./images/exclaimed.png"
                placeholder: "excl__med",
                prefix: "excl",
                suffix: "med",
                blanks: "ai",            // correct answer: exclaimed
            },
            {
                id: 5,
                image: "",               // add image path here e.g. "./images/sweat.png"
                placeholder: "sw__t",
                prefix: "sw",
                suffix: "t",
                blanks: "ea",            // correct answer: sweat
            },
            {
                id: 6,
                image: "",               // add image path here e.g. "./images/belief.png"
                placeholder: "bel__f",
                prefix: "bel",
                suffix: "f",
                blanks: "ie",            // correct answer: belief
            },

            // Row 3
            {
                id: 7,
                image: "",               // add image path here e.g. "./images/teach.png"
                placeholder: "t__ch",
                prefix: "t",
                suffix: "ch",
                blanks: "ea",            // correct answer: teach
            },
            {
                id: 8,
                image: "",               // add image path here e.g. "./images/voice.png"
                placeholder: "v__ce",
                prefix: "v",
                suffix: "ce",
                blanks: "oi",            // correct answer: voice
            },
            {
                id: 9,
                image: "",               // add image path here e.g. "./images/search.png"
                placeholder: "s__rch",
                prefix: "s",
                suffix: "rch",
                blanks: "ea",            // correct answer: search
            },

            // Row 4
            {
                id: 10,
                image: "",               // add image path here e.g. "./images/load.png"
                placeholder: "l__d",
                prefix: "l",
                suffix: "d",
                blanks: "oa",            // correct answer: load
            },
            {
                id: 11,
                image: "",               // add image path here e.g. "./images/peanut.png"
                placeholder: "p__nut",
                prefix: "p",
                suffix: "nut",
                blanks: "ea",            // correct answer: peanut
            },
            {
                id: 12,
                image: "",               // add image path here e.g. "./images/house.png"
                placeholder: "h__se",
                prefix: "h",
                suffix: "se",
                blanks: "ou",            // correct answer: house
            },
        ]
    },

    fib_with_table: {
        backgroundImage: "NULL",
        title: "D. Write the naming words in the correct columns.",
        wordBank: [
            "parrot", "lion", "monkey", "child", "mall",
            "jeep", "teacher", "giraffe", "hat",
            "baker", "museum", "office", "grass",
            "tailor", "bank", "stone"
        ],
        categories: [
            {
                title: "Person",
                answers: ["child", "teacher", "baker", "tailor"]
            },
            {
                title: "Animal and Bird",
                answers: ["parrot", "lion", "monkey", "giraffe"]
            },
            {
                title: "Place",
                answers: ["mall", "museum", "office", "bank"]
            },
            {
                title: "Thing",
                answers: ["jeep", "hat", "grass", "stone"]
            }
        ]
    },


    fib_with_InLine: {
        backgroundImage: "NULL",
        title: "Complete. Use the opposites of the words in brackets.",
        wordBox: ["has", "have", "Can"],
        questions: [
            { id: 1, before: " Puchku is too", after: "(tall) to reach the top shelves.", answer: "short" },
            { id: 2, before: "I", after: "(hate) the smell of coffee.", answer: "love" },
            { id: 3, before: "Arpit keeps his books on the ", after: " (bottom) shelf.", answer: "top" },
            { id: 4, before: "Please", after: " (pull) the door to open it.", answer: "push" },
            { id: 5, before: "My bag is ", after: "(light) today.", answer: "heavy" },
        ]
    },

    fib_with_Simple: {
        title: "Who is it? Choose words from the box.",
        wordBox: ["grandma", "daddy", "mummy", "me", "grandpa"],
        questions: [
            {
                id: 1,
                text: "my mother's father",
                answer: "grandpa",
                prefilled: "grandpa"
            },
            {
                id: 2,
                text: "my grandfather's daughter",
                answer: "mummy"
            },
            {
                id: 3,
                text: "my mother's daughter/son",
                answer: "me"
            },
            {
                id: 4,
                text: "my grandmother's son",
                answer: "daddy"
            },
            {
                id: 5,
                text: "my father's mother",
                answer: "grandma"
            }
        ]
    },

    fib_alphabet: {
        title: "Fill in the missing letters.",
        letters: [
            "a", "b", "c", "d", "_", "f", "g", "h", "_", "j", "k", "l", "m",
            "n", "_", "p", "q", "r", "s", "t", "_", "v", "w", "x", "y", "z"
        ],
        answers: {
            4: "e",
            8: "i",
            14: "o",
            20: "u"
        }
    },

    Fib_Simple_Image: {
        title: "Look at the pictures. Unscramble the letters to form words.",
        questions: [
            {
                id: 1,
                image: "./images/1.png",
                scrambled: "ymumm",
                answer: "mummy"
            },
            {
                id: 2,
                image: "./images/2.png",
                scrambled: "ddyda",
                answer: "daddy"
            },
            {
                id: 3,
                image: "./images/3.png",
                scrambled: "pagandr",
                answer: "grandpa"
            },
            {
                id: 4,
                image: "./images/4.png",
                scrambled: "gmarand",
                answer: "grandma"
            },
            {
                id: 5,
                image: "./images/5.png",
                scrambled: "theorb",
                answer: "brother"
            },
            {
                id: 6,
                image: "./images/6.png",
                scrambled: "tersis",
                answer: "sister"
            }
        ]
    },

    fib_word_bank: {
        title: "Complete Maisha's description of her birthday party. Use the verbs below.",
        storyTitle: "My Birthday",
        wordBank: ["sings", "comes", "watch", "have", "late", "listen"],
        blanks: [
            { answer: "comes" },
            { answer: "sings" },
            { answer: "have" },
            { answer: "listen" },
            { answer: "late" },
            { answer: "watch" }
        ],
        paragraphs: [
            { type: "text", value: "My birthday is always fun! In the morning, my little sister " },
            { type: "blank", blankIndex: 0 },
            { type: "text", value: "into my bedroom with a lot of balloons. She " },
            { type: "blank", blankIndex: 1 },
            { type: "text", value: "Happy Birthday to me. Then, my parents give me a present. I often get money or clothes. But this year, I want the entire Harry Potter book series." },
            { type: "text", value: "In the afternoon, I usually " },
            { type: "blank", blankIndex: 2 },
            { type: "text", value: "a party. My friends come to my house. We " },
            { type: "blank", blankIndex: 3 },
            { type: "text", value: "to music and play party games in the garden. Everyone likes the egg and spoon race!" },
            { type: "text", value: "My best friend sometimes stays till " },
            { type: "blank", blankIndex: 4 },
            { type: "text", value: "evening at my house. In the evening, we " },
            { type: "blank", blankIndex: 5 },
            { type: "text", value: "a film and eat popcorn. We never go to bed before 11 o'clock at night! I love birthdays!" }
        ]
    },



    sentence_correction: {
        titlePrefix: "C",
        title: "Correct the errors in the following sentences.",
        questions: [
            {
                id: 1,
                sentence: "I saw a interesting movie last week.",
                answer: "I saw an interesting movie last week."
            },
            {
                id: 2,
                sentence: "I want to eat a apple, but there is an orange in my bag.",
                answer: "I want to eat an apple, but there is an orange in my bag."
            },
            {
                id: 3,
                sentence: "My friend has the pet dog. The dog is friendly and playful.",
                answer: "My friend has a pet dog. The dog is friendly and playful."
            },
            {
                id: 4,
                sentence: "Masha speaks an Italian and an English.",
                answer: "Masha speaks Italian and English."
            },
            {
                id: 5,
                sentence: "We are planning a exciting trip to Paris next year.",
                answer: "We are planning an exciting trip to Paris next year."
            },
            {
                id: 1,
                sentence: "I saw a interesting movie last week.",
                answer: "I saw an interesting movie last week."
            },
            {
                id: 2,
                sentence: "I want to eat a apple, but there is an orange in my bag.",
                answer: "I want to eat an apple, but there is an orange in my bag."
            },
            {
                id: 3,
                sentence: "My friend has the pet dog. The dog is friendly and playful.",
                answer: "My friend has a pet dog. The dog is friendly and playful."
            },
            {
                id: 4,
                sentence: "Masha speaks an Italian and an English.",
                answer: "Masha speaks Italian and English."
            },
            {
                id: 5,
                sentence: "We are planning a exciting trip to Paris next year.",
                answer: "We are planning an exciting trip to Paris next year."
            },
            {
                id: 1,
                sentence: "I saw a interesting movie last week.",
                answer: "I saw an interesting movie last week."
            },
            {
                id: 2,
                sentence: "I want to eat a apple, but there is an orange in my bag.",
                answer: "I want to eat an apple, but there is an orange in my bag."
            },
            {
                id: 3,
                sentence: "My friend has the pet dog. The dog is friendly and playful.",
                answer: "My friend has a pet dog. The dog is friendly and playful."
            },
            {
                id: 4,
                sentence: "Masha speaks an Italian and an English.",
                answer: "Masha speaks Italian and English."
            },
            {
                id: 5,
                sentence: "We are planning a exciting trip to Paris next year.",
                answer: "We are planning an exciting trip to Paris next year."
            }
        ]
    },

    img_fillin_blanks: {
        backgroundImage: "./images/image.png",
        question: [
            { id: 1, text: "I am Tarun. I ____ a football.", answer: "have" },
            { id: 2, text: "Look at Hira. She ____ a cat.", answer: "has" },
            { id: 3, text: "Neha and Aman ____ sweets.", answer: "have" },
            { id: 4, text: "Dad ____ a hat.", answer: "has" },
            { id: 5, text: "Look at Rohan and Anay! They ____ a dog.", answer: "have" },
            { id: 6, text: "Pam and Kim ____ an umbrella.", answer: "have" },
        ],
    },

    //---------------------------------------------------------------------------
    // Circle Words

    circle_words: {
        questions: [
            {
                question: "Row 1",
                options: ["diary", "photo", "Diksha", "curtain"],
                correctIndex: 2
            },
            {
                question: "Row 2",
                options: ["policeman", "postman", "soldier", "Jatin"],
                correctIndex: 3
            },
            {
                question: "Row 3",
                options: ["India Gate", "mall", "road", "street"],
                correctIndex: 0
            },
            {
                question: "Row 4",
                options: ["town", "New Delhi", "village", "city"],
                correctIndex: 1
            },
            {
                question: "Row 5",
                options: ["zebra", "camel", "sheep", "Simba"],
                correctIndex: 3
            },
            {
                question: "Row 6",
                options: ["kite", "crow", "June", "sparrow"],
                correctIndex: 2
            }
        ]
    },

    circle_underline_words: {
        titlePrefix: "B",
        title: "Circle the common naming words. Underline the special naming words.",
        instruction: "",
        image: "",
        wordBank: [],
        questions: [
            {
                id: 1,
                words: ["Sasha", "has", "a", "kite"],
                circle: ["kite"],
                underline: ["Sasha"]
            },
            {
                id: 2,
                words: ["Tanya", "eats", "an", "apple"],
                circle: ["apple"],
                underline: ["Tanya"]
            },
            {
                id: 3,
                words: ["There", "is", "a", "book", "on", "the", "table"],
                circle: ["book", "table"],
                underline: []
            },
            {
                id: 4,
                words: ["I", "like", "to", "eat", "sandwiches", "at", "Bread", "Corner"],
                circle: ["sandwiches"],
                underline: ["Bread", "Corner"]
            },
            {
                id: 5,
                words: ["I", "go", "to", "Central", "Park"],
                circle: [],
                underline: ["Central", "Park"]
            },
            {
                id: 6,
                words: ["My", "dad", "is", "in", "the", "kitchen"],
                circle: ["dad", "kitchen"],
                underline: []
            },
            {
                id: 7,
                words: ["My", "birthday", "is", "in", "March"],
                circle: ["birthday"],
                underline: ["March"]
            },
            {
                id: 8,
                words: ["The", "baby", "is", "on", "the", "bed"],
                circle: ["baby", "bed"],
                underline: []
            }
        ]
    },

    circle_rhyming_words: {
        type: "circle-words-multiple",
        title: "Select the word that rhymes the same as the first word.",
        questions: [
            { id: 1, word: "place", options: ["five", "face", "star"], correctIndices: [1] },
            { id: 2, word: "moon", options: ["spoon", "lion", "sun"], correctIndices: [0] },
            { id: 3, word: "door", options: ["kite", "more", "plate"], correctIndices: [1] },
            { id: 4, word: "shine", options: ["six", "lace", "nine"], correctIndices: [2] },
            { id: 5, word: "star", options: ["far", "light", "shoe"], correctIndices: [0] },
            { id: 6, word: "air", options: ["bow", "there", "tree"], correctIndices: [1] }
        ]
    },

    //---------------------------------------------------------------------------
    // MCQ

    mcq_with_images: {
        questions: [
            {
                question: "Which image shows a 'rat'?",
                options: [
                    { label: "Cat", image: "/mcq-images/dog.png" },
                    { label: "Rat", image: "/mcq-images/rat.png" },
                    { label: "Penguin", image: "/mcq-images/penguin.png" },
                    { label: "Dog", image: "/mcq-images/dog.png" }
                ],
                correctIndex: 1
            },
            {
                question: "Identify the 'umbrella'.",
                options: [
                    { label: "Bag", image: "/mcq-images/bag.png" },
                    { label: "Pen", image: "/mcq-images/pen.png" },
                    { label: "Umbrella", image: "/mcq-images/umbrella.png" },
                    { label: "Dog", image: "/mcq-images/dog.png" }
                ],
                correctIndex: 2
            },
            {
                question: "Who is the 'girl'?",
                options: [
                    { label: "Boy", image: "/mcq-images/boy.png" },
                    { label: "Woman", image: "/mcq-images/woman.png" },
                    { label: "Girl", image: "/mcq-images/girl.png" },
                    { label: "Man", image: "/mcq-images/boy3.png" }
                ],
                correctIndex: 2
            },
            {
                question: "Which one is a 'bag'?",
                options: [
                    { label: "Pen", image: "/mcq-images/pen.png" },
                    { label: "Bag", image: "/mcq-images/bag.png" },
                    { label: "Umbrella", image: "/mcq-images/umbrella.png" },
                    { label: "Rat", image: "/mcq-images/rat.png" }
                ],
                correctIndex: 1
            }
        ]
    },

    mcq_with_options: {
        image: "./images/2.png",
        questions: [
            {
                question: "What is the capital of India?",
                options: ["Mumbai", "Kolkata", "New Delhi", "Chennai"],
                correctIndex: 2
            },
            {
                question: "Which planet is known as the Red Planet?",
                options: ["Venus", "Mars", "Jupiter", "Saturn"],
                correctIndex: 1
            },
            {
                question: "How many days are there in a week?",
                options: ["5", "6", "7", "8"],
                correctIndex: 2
            },
            {
                question: "Which animal is called the King of the Jungle?",
                options: ["Tiger", "Elephant", "Lion", "Bear"],
                correctIndex: 2
            },
            {
                question: "What colour are the leaves of a plant?",
                options: ["Red", "Blue", "Yellow", "Green"],
                correctIndex: 3
            },
            {
                question: "Which is the largest ocean in the world?",
                options: ["Atlantic Ocean", "Indian Ocean", "Pacific Ocean", "Arctic Ocean"],
                correctIndex: 2
            }
        ]
    },

    mcq_sentence_slash: {
        title: "Choose the correct naming word.",
        questions: [
            {
                id: 1,
                text: "",
                image: "./images/1.png",
                options: ["chair", "table"],
                correctIndex: 0
            },
            {
                id: 2,
                image: "./images/2.png",
                options: ["glasses", "shoes"],
                correctIndex: 1
            },
            {
                id: 3,
                image: "./images/3.png",
                options: ["hat", "sock"],
                correctIndex: 0
            },
            {
                id: 4,
                image: "./images/4.png",
                options: ["bed", "pillow"],
                correctIndex: 1
            }
        ]
    },

    //---------------------------------------------------------------------------
    // Drag & Drop

    dnd_with_img: {
        questions: [
            { question: null, options: null, image: "./DNDdata/images/1.png", answer: "tiger" },
            { question: null, options: null, image: "./DNDdata/images/2.png", answer: "fish" },
            { question: null, options: null, image: "./DNDdata/images/3.png", answer: "turtle" },
            { question: null, options: null, image: "./DNDdata/images/4.png", answer: "hen" },
            { question: null, options: null, image: "./DNDdata/images/5.png", answer: "cat" },
            { question: null, options: null, image: "./DNDdata/images/6.png", answer: "pigeon" },
        ],
        words: ["tiger", "fish", "turtle", "hen", "cat", "pigeon", "fish", "turtle", "hen", "cat", "pigeon", "tiger"]
    },

    arrange_order: {
        questions: [
            {
                id: 1,
                words: ["street", "boy", "went", "across", "the", "the"],
                answer: ["The", "boy", "went", "across", "the", "street"]
            },
            {
                id: 2,
                words: ["across", "the", "girl", "the", "road", "walked"],
                answer: ["The", "girl", "walked", "across", "the", "road"]
            },
            {
                id: 3,
                words: ["ran", "in", "the", "park", "Billy"],
                answer: ["Billy", "ran", "in", "the", "park"]
            },
            {
                id: 4,
                words: ["Emily", "jumped", "a", "off", "chair"],
                answer: ["Emily", "jumped", "off", "a", "chair"]
            }
        ]
    },

    //---------------------------------------------------------------------------
    // Matching

    matching_image: {
        titlePrefix: "A",
        title: "Match the pictures with the correct answers.",
        pairs: [
            {
                id: 1,
                leftImage: "./matching_img_to_img/images/1A.png",
                leftText: "I have bread",
                rightImage: "./matching_img_to_img/images/4B.png",
                rightText: "and butter for breakfast."
            },
            {
                id: 2,
                leftImage: "./matching_img_to_img/images/2A.png",
                leftText: "Mum buys a pen",
                rightImage: "./matching_img_to_img/images/3B.png",
                rightText: "and a notebook."
            },
            {
                id: 3,
                leftImage: "./matching_img_to_img/images/3A.png",
                leftText: "You have a brother",
                rightImage: "./matching_img_to_img/images/1B.png",
                rightText: "and a sister."
            },
            {
                id: 4,
                leftImage: "./matching_img_to_img/images/4A.png",
                leftText: "The carpenter makes a table",
                rightImage: "./matching_img_to_img/images/2B.png",
                rightText: "and a chair."
            }
        ]
    },

    matching_image_3col: {
        pairs: [
            {
                id: 1,
                leftText: "The boy is tired",
                leftImage: "./images/demonstratives_scene.png",
                rightText: "he is still running.",
                rightImage: "./images/demonstratives_scene.png",
                correctConnector: "but"
            },
            {
                id: 2,
                leftText: "I have crayons",
                leftImage: "",
                rightText: "sketch pens.",
                rightImage: "",
                correctConnector: "and"
            },
            {
                id: 3,
                leftText: "Do you want warm",
                leftImage: "",
                rightText: "cold water?",
                rightImage: "",
                correctConnector: "or"
            },
            {
                id: 4,
                leftText: "It is hot",
                leftImage: "",
                rightText: "sunny today.",
                rightImage: "",
                correctConnector: "and"
            },
            {
                id: 5,
                leftText: "My dress is old",
                leftImage: "",
                rightText: "it is beautiful",
                rightImage: "",
                correctConnector: "but"
            }
        ],
        connectors: ["and", "or", "but"]
    },

    matching_text_number: {
        title: "Match.",
        backgroundImage: "",
        items: [
            { number: 1, image: "./images/1.png" },
            { number: 2, image: "./images/2.png" },
            { number: 3, image: "./images/3.png" },
            { number: 4, image: "./images/4.png" },
            { number: 5, image: "./images/5.png" },
            { number: 6, image: "./images/6.png" }
        ],
        options: [
            { id: "a", text: "pigeon", correctNumber: 6 },
            { id: "b", text: "hen", correctNumber: 4 },
            { id: "c", text: "cat", correctNumber: 5 },
            { id: "d", text: "fish", correctNumber: 2 },
            { id: "e", text: "tiger", correctNumber: 1 },
            { id: "f", text: "turtle", correctNumber: 3 }
        ]
    },

    matching_image_number: {
        pairs: [
            {
                id: 1,
                leftImage: "./matching_img_to_img/images/1A.png",
                leftText: "I have bread",
                rightImage: "./matching_img_to_img/images/4B.png",
                rightText: "and butter for breakfast."
            },
            {
                id: 2,
                leftImage: "./matching_img_to_img/images/2A.png",
                leftText: "Mum buys a pen",
                rightImage: "./matching_img_to_img/images/3B.png",
                rightText: "and a notebook."
            },
            {
                id: 3,
                leftImage: "./matching_img_to_img/images/3A.png",
                leftText: "You have a brother",
                rightImage: "./matching_img_to_img/images/1B.png",
                rightText: "and a sister."
            },
            {
                id: 4,
                leftImage: "./matching_img_to_img/images/4A.png",
                leftText: "The carpenter makes a table",
                rightImage: "./matching_img_to_img/images/2B.png",
                rightText: "and a chair."
            }
        ]
    },

    matching_text_letter: {
        titlePrefix: "D",
        title: "Match each quote to its correct plot element.",
        leftItems: [
            { id: 1, word: '\u201cGrandfather, my kite has gone!\u201d', correct: "c" },
            { id: 2, word: '\u201cEveryone had heard of the \'Dragon Kite\' that Mehmood had built, and word went around that it possessed supernatural powers.\u201d', correct: "a" },
            { id: 3, word: '\u201cNow everyone hurried, in a heat of hope, and delicate things like kites and daydreams were trampled underfoot.\u201d', correct: "b" },
            { id: 4, word: '\u201cThere is a great affinity between trees and men. We grow at much the same pace, if we are not hurt or starved or cut down.\u201d', correct: "d" },
            { id: 5, word: '\u201cThe butterfly left the old man\'s beard and flew to the mimosa tree, and a sudden gust of wind caught the torn \u2026\u201d', correct: "e" }
        ],
        rightItems: [
            { letter: "a", text: "Exposition" },
            { letter: "b", text: "Rising Action" },
            { letter: "c", text: "Conflict / Theme" },
            { letter: "d", text: "Reflection / Symbolism" },
            { letter: "e", text: "Resolution" }
        ]
    },

    match_rhyming_words: {
        type: "matching-text-letter",
        title: "A. Match the words in column A with the words in column B to make sentences.",
        questions: [
            { id: 1, leftText: "Bunny Rabbit finds a", answer: "e" },
            { id: 2, leftText: "It wants to eat", answer: "f" },
            { id: 3, leftText: "Just then, its friends", answer: "a" },
            { id: 4, leftText: "They are", answer: "b" },
            { id: 5, leftText: "Bunny Rabbit has", answer: "d" },
            { id: 6, leftText: "It cuts the big carrot", answer: "c" },
            { id: 7, leftText: "Everyone gets", answer: "h" },
            { id: 8, leftText: "They all", answer: "g" }
        ],
        rightOptions: [
            { id: "a", text: "come." },
            { id: "b", text: "hungry." },
            { id: "c", text: "into four pieces." },
            { id: "d", text: "a good idea." },
            { id: "e", text: "big, red carrot." },
            { id: "f", text: "the carrot." },
            { id: "g", text: "enjoy the meal." },
            { id: "h", text: "one piece." }
        ]
    },

    //---------------------------------------------------------------------------
    // Underline & Rewrite

    underline_words: {
        questions: [
            {
                sentence: "Shreya lives in mumbai.",
                underlinedWord: "mumbai",
                correctAnswer: "Mumbai"
            },
            {
                sentence: "Neema buys two pen.",
                underlinedWord: "pen",
                correctAnswer: "pens"
            },
            {
                sentence: "We live in a small Village.",
                underlinedWord: "Village",
                correctAnswer: "village"
            },
            {
                sentence: "Sahil buys one books.",
                underlinedWord: "books",
                correctAnswer: "book"
            },
            {
                sentence: "ruchika has many crayons.",
                underlinedWord: "ruchika",
                correctAnswer: "Ruchika"
            },
            {
                sentence: "Elly is the name of this Elephant.",
                underlinedWord: "Elephant",
                correctAnswer: "elephant"
            },
            {
                sentence: "Farah is in odisha.",
                underlinedWord: "odisha",
                correctAnswer: "Odisha"
            },
            {
                sentence: "Let us play with three doll.",
                underlinedWord: "doll",
                correctAnswer: "dolls"
            }
        ]
    },

    //---------------------------------------------------------------------------
    // True / False

    true_or_false: {
        title: "A. Select Yes or No.",
        questions: [
            {
                statement: "The family is in Africa. ",
                options: [{ label: "Yes", isCorrect: true }, { label: "No", isCorrect: false }]
            },
            {
                statement: "The baby elephant is near its father. ",
                options: [{ label: "Yes", isCorrect: true }, { label: "No", isCorrect: false }]
            },
            {
                statement: "The giraffes are short.",
                options: [{ label: "Yes", isCorrect: false }, { label: "No", isCorrect: true }]
            },
            {
                statement: "The family goes to a park. ",
                options: [{ label: "Yes", isCorrect: false }, { label: "No", isCorrect: true }]
            },
            {
                statement: "The family runs when they see a crocodile.",
                options: [{ label: "Yes", isCorrect: true }, { label: "No", isCorrect: false }]
            }
        ]
    },

    //---------------------------------------------------------------------------
    // Color Box

    color_box: {
        questions: [
            {
                id: 1,
                sentence: "I am Rashi",
                options: [".", "?"],
                correctIndex: 0
            },
            {
                id: 2,
                sentence: "Do you like ice cream",
                options: [".", "?"],
                correctIndex: 1
            },
            {
                id: 3,
                sentence: "The monkeys are on the tree",
                options: [".", "?"],
                correctIndex: 0
            },
            {
                id: 4,
                sentence: "Are Shalu and Ira present today",
                options: [".", "?"],
                correctIndex: 1
            },
            {
                id: 5,
                sentence: "The lions sleep under the tree",
                options: [".", "?"],
                correctIndex: 0
            },
            {
                id: 6,
                sentence: "What are you making for lunch",
                options: [".", "?"],
                correctIndex: 1
            }
        ]
    },

    //---------------------------------------------------------------------------
    // Extra / Unique

    alphabetical_order: {
        type: "alphabetical-order",
        title: "Arrange these words in alphabetical order.",
        questions: [
            {
                id: 1,
                words: ["cat", "apple", "dog", "fish", "ball"],
                answers: ["apple", "ball", "cat", "dog", "fish"]
            },
            {
                id: 2,
                words: ["zebra", "hat", "queen", "cap", "monkey"],
                answers: ["cap", "hat", "monkey", "queen", "zebra"]
            },
            {
                id: 3,
                words: ["sun", "tree", "baby", "leaf", "cloud"],
                answers: ["baby", "cloud", "leaf", "sun", "tree"]
            },
            {
                id: 4,
                words: ["kite", "fan", "doll", "ant", "egg"],
                answers: ["ant", "doll", "egg", "fan", "kite"]
            },
            {
                id: 5,
                words: ["orange", "grapes", "banana", "pear", "kiwi"],
                answers: ["banana", "grapes", "kiwi", "orange", "pear"]
            }
        ]
    },

    alphabetical_sentence: {
        questions: [
            {
                words: ["tree", "tent", "tiger", "table", "tomato"],
                answer: ["table", "tent", "tiger", "tomato", "tree"]
            },
            {
                words: ["rabbit", "ring", "run", "ready", "round"],
                answer: ["rabbit", "ready", "ring", "round", "run"]
            },
            {
                words: ["fear", "fainted", "first", "front", "food"],
                answer: ["fainted", "fear", "first", "food", "front"]
            },
            {
                words: ["ink", "ill", "ice", "ivy", "idea"],
                answer: ["ice", "idea", "ill", "ink", "ivy"]
            },
            {
                words: ["baker", "bench", "bring", "bloom", "bigger"],
                answer: ["baker", "bench", "bigger", "bloom", "bring"]
            },
            {
                words: ["love", "lawn", "lion", "luck", "leaf"],
                answer: ["lawn", "leaf", "lion", "love", "luck"]
            }
        ]
    },

    picture_description_match: {
        titlePrefix: "D",
        title: "Look at the pictures. Choose the correct description to match each picture and write it below the picture. There are two extra statements.",
        statements: [
            { label: "a", text: "Max has got glasses." },
            { label: "b", text: "James has got short, curly hair." },
            { label: "c", text: "Molly has got three fish." },
            { label: "d", text: "Kelly's favourite subject is math." },
            { label: "e", text: "Becky has got a little brother." },
            { label: "f", text: "Dan loves art." }
        ],
        items: [
            { id: 1, image: "/images/1.png", correct: "e" },
            { id: 2, image: "/images/2.png", correct: "b" },
            { id: 3, image: "/images/3.png", correct: "c" },
            { id: 4, image: "/images/4.png", correct: "a" }
        ]
    },

    ability_chart_fill: {
        titlePrefix: "B",
        title: "Complete the sentences about what Vijay, Padma and Maya can and cannot do. Use the chart below.",
        chartImage: "/images/image.png",
        questions: [
            { id: 1, textBefore: "Vijay", textAfter: "cut vegetables.", answer: "cannot" },
            { id: 2, textBefore: "Padma", textAfter: "clean the table.", answer: "can" },
            { id: 3, textBefore: "Maya", textAfter: "swim.", answer: "cannot" },
            { id: 4, textBefore: "Padma", textAfter: "cook pasta.", answer: "cannot" },
            { id: 5, textBefore: "Vijay", textAfter: "bake a cake.", answer: "can" },
            { id: 6, textBefore: "Maya", textAfter: "clean the table.", answer: "can" },
            { id: 1, textBefore: "Vijay", textAfter: "cut vegetables.", answer: "cannot" },
            { id: 2, textBefore: "Padma", textAfter: "clean the table.", answer: "can" },
            { id: 3, textBefore: "Maya", textAfter: "swim.", answer: "cannot" },
            { id: 4, textBefore: "Padma", textAfter: "cook pasta.", answer: "cannot" },
            { id: 5, textBefore: "Vijay", textAfter: "bake a cake.", answer: "can" },
        ]
    },

    chart_table: {
        title: "Complete the chart.",
        wordBank: [
            "small", "bigger", "easiest", "most exciting",
            "less", "least", "best", "comfortable",
            "more comfortable", "funnier", "funniest",
            "least", "best", "comfortable",
            "more comfortable", "funnier", "funniest",
        ],
        categories: [
            {
                title: "Positive",
                answers: [null, "big", "easy", "exciting", "little", "good", null, "funny", "little", "good", null, "funny"]
            },
            {
                title: "Comparative",
                answers: ["smaller", null, "easier", "more exciting", null, "better", null, null, "smaller", null, "easier", "more exciting", null, "better", null, null]
            },
            {
                title: "Superlative",
                answers: ["smallest", "biggest", null, null, null, null, "most comfortable", null, "smallest", "biggest", null, null, null, null, "most comfortable", null]
            }
        ],
        correctAnswers: {
            "Positive": ["small", "big", "easy", "exciting", "little", "good", "comfortable", "funny"],
            "Comparative": ["smaller", "bigger", "easier", "more exciting", "less", "better", "more comfortable", "funnier"],
            "Superlative": ["smallest", "biggest", "easiest", "most exciting", "least", "best", "most comfortable", "funniest"]
        }
    },

    sentence_tick: {
        type: "sentence-tick",
        format: "single",
        title: "What happens when the body does not get food?",
        questions: [
            { id: 1, text: "We have lots of energy.", isSentence: false },
            { id: 2, text: "We have no energy.", isSentence: true },
            { id: 3, text: "We become more fit.", isSentence: false },
            { id: 4, text: "We become too weak.", isSentence: true },
            { id: 5, text: "We fall ill.", isSentence: true }
        ]
    },

    essay_plan_fill: {
        titlePrefix: "B",
        title: "Read the model essay and complete the plan. Use the words below. Does the writer agree or disagree with the statement in the task?",
        image: "",
        wordBank: ["reasons", "opinion", "sum up", "details", "topic"],
        questions: [
            { id: 1, textBefore: "Para 1: Introduce a", textAfter: "of the essay in your own words. Give your", answer: "topic" },
            { id: 2, textBefore: "", textAfter: ".", answer: "opinion" },
            { id: 3, textBefore: "Para 2: Give two or three", textAfter: "to support your opinion. Give", answer: "reasons" },
            { id: 4, textBefore: "", textAfter: "to explain each reason.", answer: "details" },
            { id: 5, textBefore: "Para 3:", textAfter: "and give your opinion again.", answer: "sum up" }
        ]
    },

    sleep_debate_phrasal_verbs: {
        questions: "B. Choose the correct answer.",
        title: "THE SLEEP DEBATE",
        passages: [
            {
                textBefore: "Studies have shown that teens need nine hours of sleep every night, but this doesn't usually happen. The problem is their natural body clock keeps them awake until about 11:00 p.m., but then they have to get up early for school. Students say that it can be difficult to",
                options: ["keep up", "down"],
                correct: "keep up",
                textAfter: "with schoolwork when they're so tired. As a result, more and more schools are changing their start time from 8:00 a.m. to 9:30 a.m., but some teens are worried they will have to"
            },
            {
                options: ["drop out", "on"],
                correct: "drop out",
                textAfter: "of after-school activities because school will finish later and they will have less free time. What do you think? Should the school day start later?"
            },
            {
                speaker: "Tina",
                textBefore: "Yes! I've just",
                options: ["signed out", "up"],
                correct: "signed up",
                textAfter: "for extra lessons after school to help me"
            },
            {
                options: ["get away", "through"],
                correct: "get through",
                textAfter: "the exams. I'm too busy to go to bed early."
            },
            {
                speaker: "Matt",
                textBefore: "Being tired isn't an excuse for",
                options: ["falling behind", "off"],
                correct: "falling behind",
                textAfter: "with schoolwork. Starting the day later won't improve things."
            },
            {
                speaker: "Lily",
                textBefore: "You just need self-control. Most teens",
                options: ["stay up", "down"],
                correct: "stay up",
                textAfter: "late because they're too busy chatting on their phones or watching videos."
            }
        ]
    },

    categorize_sentence: {
        type: "categorize-sentence",
        title: "B. Write 'S' for statement and 'Q' for question.",
        questions: [
            { id: 1, text: "Ashu has black hair.", answer: "S" },
            { id: 2, text: "What is this animal?", answer: "Q" },
            { id: 3, text: "Who is your teacher?", answer: "Q" },
            { id: 4, text: "Seema drinks milk.", answer: "S" },
            { id: 5, text: "Rishi swims in the pool.", answer: "S" },
            { id: 6, text: "What time is it?", answer: "Q" }
        ]
    },

    forming_words: {
        type: "forming-words",
        title: "Rearrange the letters for the pictures to form their names.",
        questions: [
            { id: 1, jumbled: "o y b", answer: "boy" },
            { id: 2, jumbled: "u n s", answer: "sun" },
            { id: 3, jumbled: "h i s f", answer: "fish" },
            { id: 4, jumbled: "e h e s p", answer: "sheep" },
            { id: 5, jumbled: "p l e a p", answer: "apple" },
            { id: 6, jumbled: "c a h r i", answer: "chair" },
            { id: 7, jumbled: "e n p i c l", answer: "pencil" },
            { id: 8, jumbled: "a r p k", answer: "park" },
            { id: 9, jumbled: "a r c o r t", answer: "carrot" },
            { id: 10, jumbled: "r c a s n y o", answer: "crayons" },
            { id: 11, jumbled: "t l a n p", answer: "plant" },
            { id: 12, jumbled: "o s p t i a l h", answer: "hospital" }
        ]
    },

    rhyming_words: {
        type: "rhyming-words",
        title: "C. Fill in the rhyming words. Use the picture clues.",
        questions: [
            {
                id: 1,
                before: "1. The", bold: "bat", middle: "is on a", after: ".",
                image: "./images/mat.png", answer: "mat"
            },
            {
                id: 2,
                before: "2. I see a", bold: "goat", middle: "and a", after: ".",
                image: "./images/ship.png", answer: "boat"
            },
            {
                id: 3,
                before: "3. The", bold: "ball", middle: "goes over the", after: ".",
                image: "./images/wall.png", answer: "wall"
            },
            {
                id: 4,
                before: "4. I have to", bold: "look", middle: "for my", after: ".",
                image: "./images/book.png", answer: "book"
            },
            {
                id: 5,
                before: "5. I", bold: "bake", middle: "a", after: "every Sunday with my mum.",
                image: "./images/cake.png", answer: "cake"
            }
        ]
    },

    write_opposites: {
        type: "write-opposites",
        title: "Write the opposites.",
        questions: [
            {
                id: 1,
                left: { text: "hot", image: "./images/hot.png", hasInput: false },
                right: { text: "", image: "./images/cold.png", hasInput: true, answer: "cold" }
            },
            {
                id: 2,
                left: { text: "big", image: "./images/elephant.png", hasInput: false },
                right: { text: "", image: "./images/mouse.png", hasInput: true, answer: "small" }
            },
            {
                id: 3,
                left: { text: "inside", image: "./images/inside.png", hasInput: false },
                right: { text: "", image: "./images/outside.png", hasInput: true, answer: "outside" }
            },
            {
                id: 4,
                left: { text: "", image: "./images/happy.png", hasInput: true, answer: "happy" },
                right: { text: "sad", image: "./images/sad.png", hasInput: false }
            },
            {
                id: 5,
                left: { text: "", image: "./images/stand.png", hasInput: true, answer: "stand" },
                right: { text: "sit", image: "./images/sit.png", hasInput: false }
            },
            {
                id: 6,
                left: { text: "", image: "./images/clean.png", hasInput: true, answer: "clean" },
                right: { text: "dirty", image: "./images/dirty.png", hasInput: false }
            }
        ]
    },

    singular_plural: {
        title: "Complete.",
        headers: ["one", "more than one"],
        questions: [
            { id: 1, singular: "bag", plural: "bags", answerKey: "singular" },
            { id: 2, singular: "school", plural: "schools", answerKey: "singular" },
            { id: 3, singular: "friend", plural: "friends", answerKey: "plural" },
            { id: 4, singular: "book", plural: "books", answerKey: "plural" },
            { id: 5, singular: "lunchbox", plural: "lunchboxes", answerKey: "singular" }
        ]
    },

    number_activity: {
        title: "Listen and number.",
        questions: [
            { id: 1, image: "/images/1.png", correct: "b" },
            { id: 2, image: "/images/2.png", correct: "a" },
            { id: 3, image: "/images/3.png", correct: "d" },
            { id: 4, image: "/images/4.png", correct: "c" },
        ]
    },

    name_pictures: {
        title: "Name the pictures. Use the words below.",
        backgroundImage: "./images/background.png",
        wordBank: ["tree", "fish", "flower", "safari"],
        questions: [
            { id: 1, image: "./images/1.png", answer: "safari" },
            { id: 2, image: "./images/2.png", answer: "tree" },
            { id: 3, image: "./images/3.png", answer: "flower" },
            { id: 4, image: "./images/4.png", answer: "fish" }
        ]
    },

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

    group_sorting: {
        wordBank: [
            { id: 1, text: "he", image: "" },
            { id: 2, text: "I", image: null },
            { id: 3, text: "they", image: "" },
            { id: 4, text: "it", image: null },
            { id: 5, text: "we", image: null },
            { id: 6, text: "you", image: null },
            { id: 7, text: "she", image: "" }
        ],
        groups: [
            { id: "am", label: "am", image: "", answers: ["I"] },
            { id: "is", label: "is", image: "", answers: ["he", "she", "it"] },
            { id: "are", label: "are", image: "", answers: ["you", "we", "they"] }
        ]
    },

    img_fillin_blanks: {
        backgroundImage: "./images/image.png",
        question: [
            { id: 1, text: "I am Tarun. I ____ a football.", answer: "have" },
            { id: 2, text: "Look at Hira. She ____ a cat.", answer: "has" },
            { id: 3, text: "Neha and Aman ____ sweets.", answer: "have" },
            { id: 4, text: "Dad ____ a hat.", answer: "has" },
            { id: 5, text: "Look at Rohan and Anay! They ____ a dog.", answer: "have" },
            { id: 6, text: "Pam and Kim ____ an umbrella.", answer: "have" },
        ],
    },

};