export const ActivityTypesEnum = {
  // Multiple Choice
  MCQ: "mcq",
  MCQ_WITH_IMAGES: "mcq-with-images",
  MCQ_WITH_OPTIONS: "mcq-with-options",
  CIRCLE_WORDS: "circle-words",
  CIRCLE_UNDERLINE_WORDS: "circle-underline-words",
  CIRCLE_WORDS_MULTIPLE: "circle-words-multiple",
  MCQ_SENTENCE_SLASH: "mcq-sentence-slash",

  // Highlight & Erase
  HIGHLIGHT_AND_ERASE: "highlight-and-erase",

  // Fill-in-the-blanks
  FIB: "fill-in-the-blank",
  FIB_COMPLETE: "complete-fib",
  FIB_TABLE: "table-fib",
  FIB_SIMPLE: "simple-fib",
  FIB_ONE: "one-fib",
  FIB_SIMPLE_IMAGE: "SimpleFibImage",
  FIB_ALPHABET: "fib_alphabet",
  FIB_WORD_BANK: "fib-word-bank",
  FIB_SENTENCE_BLANKS: "fib-sentence-blanks",
  FIB_WITH_INLINE: "fib_with_InLine",
  FIB_WITH_SIMPLE: "fib_with_Simple",
  SENTENCE_CORRECTION: "sentence-correction",
  NAME_PICTURE: "name_pictures",
  FIB_CORRECT_INCORRECT: "fib-correct-incorrect",

  // Drag & Drop
  DND: "dnd-with-img",
  ARRANGE_ORDER: "arrange-order",

  // Matching
  MATCHING_IMAGE: "matching-image",
  MATCHING_IMAGE_3COL: "matching-image-3col",
  MATCHING_TEXT_NUMBER: "matching-text-number",
  MATCHING_TEXT_LETTER: "matching-text-letter",

  // Underline & Rewrite
  UNDERLINE_WORDS: "underline-words",

  // True / False
  TRUE_AND_FALSE: "true-or-false",

  // Color Box
  COLOR_BOX: "color-box",

  // Extra
  MATCH_ACTIVITY: "match_activity",
  ALPHABETICAL_ORDER: "alphabetical-order",
  ALPHABETICAL_SENTENCE: "alphabetical-sentence",
  PICTURE_DESCRIPTION_MATCH: "picture-description-match",
  FIB_ABILITY_CHART: "fib-ability-chart",
  ESSAY_PLAN_FILL: "essay-plan-fill",
  SENTENCE_TICK: "sentence-tick",
  GROUP_SORTING: "group-sorting",
  SELECT_AND_TICK: "select-and-tick",
  IMG_FILL_IN_BLANK: "img-fillin-blanks",
  CATEGORIZE_SENTENCE: "categorize-sentence",
  FORMING_WORDS: "forming-words",
  RHYMING_WORDS: "rhyming-words",
  WRITE_OPPOSITES: "write-opposites",
  SINGULAR_PLURAL: "singular-plural",
  LISTEN_AND_PLAY: "listen-and-play",
  LISTEN_AND_NUMBER: "listen-number",
  CHART_TABLE: "chart-table",
  WORD_FORMATION: "word-formation",

  COMPOUND_NOUNS_PICTURES: "compound-nouns-pictures",

  SLEEP_DEBATE_PHRASAL: "sleep-debate-phrasal-verbs",
} as const;

export type ActivityTypesEnum =
  (typeof ActivityTypesEnum)[keyof typeof ActivityTypesEnum];