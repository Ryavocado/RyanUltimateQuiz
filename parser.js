// parser.js
//
// Faithful reimplementation of the original repo's `load_qs_results.py`.
// No DOM access, no I/O — pure functions so it can run in the browser or in Node.
//
// Original format (from load_qs_results.py):
//   * read utf-8, split on '\n' (universal newlines)
//   * line = line.strip(' ')                       -> strip ASCII spaces only, both ends
//   * skip empty lines
//   * a new question block starts when line[0].isdigit()
//   * question id  = line[:line.find('.')]         (Python slicing quirk: no '.' -> x[:-1])
//   * answer line  = re.search(r'[a-z].*(Go to .+)', line)
//   * answer text  = whole line
//   * letter       = line[:line.find(')')]         (Python slicing quirk: no ')' -> x[:-1])
//   * target       = line[line.find('(Go to ')+len('(Go to ') : line.find(')', ...)]
//   * blocks with a single line are skipped
//   * results.txt: lines 'key: value', key=before first ':', value=rest.strip()

const ANSWER_RE = /[a-z].*\(Go to .+\)/;
const GO_TO = "(Go to ";

function isAnswer(line) {
  return ANSWER_RE.test(line);
}

function locateNextQuestion(x) {
  const goto = x.indexOf(GO_TO) + GO_TO.length;
  const end = x.indexOf(")", goto);
  return x.substring(goto, end);
}

function locateQuestionId(x) {
  const dot = x.indexOf(".");
  // Python `x[:x.find('.')]`; find returns -1 -> x[:-1]
  return dot === -1 ? x.slice(0, -1) : x.substring(0, dot);
}

function locateAnswerLetter(x) {
  const paren = x.indexOf(")");
  // Python `x[:x.find(')')]`; find returns -1 -> x[:-1]
  return paren === -1 ? x.slice(0, -1) : x.substring(0, paren);
}

function stripSpaces(line) {
  // Python str.strip(' ') — spaces only, not tabs/newlines
  return line.replace(/^ +/, "").replace(/ +$/, "");
}

function firstCharIsDigit(line) {
  if (line.length === 0) return false;
  const c = line.charCodeAt(0);
  return c >= 48 && c <= 57; // '0'..'9'
}

/**
 * Parse the quiz text.
 * Returns { questions: Object<id, Question>, order: string[] }.
 * Question = { id, text, answers: Answer[] }
 * Answer   = { text, target, letter, parentId }
 */
export function parseQuiz(text) {
  let s = String(text);
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1); // strip UTF-8 BOM
  const lines = s.split(/\r\n|\n|\r/); // universal newlines
  const blocks = [];
  let current = [];

  for (const raw of lines) {
    const line = stripSpaces(raw);
    if (line === "") continue;
    if (firstCharIsDigit(line)) {
      blocks.push(current);
      current = [];
    }
    current.push(line);
  }
  blocks.push(current);

  const questions = Object.create(null);
  const order = [];

  for (const block of blocks) {
    if (block.length <= 1) continue; // len(q)==1 -> skip

    const qText = block[0];
    const id = locateQuestionId(qText);

    // Python dict: first-seen key order, later duplicate keys overwrite in place
    const answersByLetter = new Map();
    for (const line of block) {
      if (!isAnswer(line)) continue;
      const letter = locateAnswerLetter(line);
      answersByLetter.set(letter, {
        text: line,
        target: locateNextQuestion(line),
        letter,
        parentId: id,
      });
    }

    questions[id] = {
      id,
      text: qText,
      answers: [...answersByLetter.values()],
    };
    order.push(id);
  }

  return { questions, order };
}

/**
 * Parse results.txt -> Object<key, value>. Lines without ':' are skipped.
 */
export function parseResults(text) {
  const results = Object.create(null);
  let s = String(text);
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1); // strip UTF-8 BOM
  for (const line of s.split(/\r\n|\n|\r/)) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.substring(0, colon); // key not stripped (mirrors original)
    const value = line.substring(colon + 1).trim();
    results[key] = value;
  }
  return results;
}

export function isResultId(id) {
  return typeof id === "string" && id.charAt(0) === "R";
}
