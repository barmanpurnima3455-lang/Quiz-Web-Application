import { useEffect, useRef, useState } from "react";
import "./App.css";
import { indianQuestions } from "./questions";

const TOTAL_QUESTIONS = 10;
const TIME_PER_QUESTION = 15;

function App() {
  const [playerName, setPlayerName] = useState("");
  const [started, setStarted] = useState(false);

  const [category, setCategory] = useState("Mixed");

  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState([]);
  const [answer, setAnswer] = useState("");

  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const [count, setCount] = useState(1);
  const [score, setScore] = useState(0);
  const [quizOver, setQuizOver] = useState(false);

  const [timer, setTimer] = useState(TIME_PER_QUESTION);

  const [leaderboard, setLeaderboard] = useState([]);

  const usedQuestions = useRef(new Set());
  const apiQueue = useRef([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("leaderboard")) || [];
    setLeaderboard(saved);
  }, []);

  const saveScore = () => {
    const entry = { name: playerName || "Player", score };

    const updated = [...leaderboard, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    setLeaderboard(updated);
    localStorage.setItem("leaderboard", JSON.stringify(updated));
  };

  const decodeHTML = (html) => {
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  };

  const fetchBatch = async () => {
    try {
      const res = await fetch(
        "https://opentdb.com/api.php?amount=10&type=multiple"
      );
      const data = await res.json();

      const formatted = data.results.map((q) => {
        const correct = decodeHTML(q.correct_answer);
        const incorrect = q.incorrect_answers.map(decodeHTML);

        return {
          question: decodeHTML(q.question),
          options: [...incorrect, correct].sort(() => Math.random() - 0.5),
          answer: correct,
        };
      });

      apiQueue.current = [...apiQueue.current, ...formatted];
    } catch (e) {
      console.log("API error");
    }
  };

  const getFilteredQuestions = () => {
    if (category === "Mixed") return indianQuestions;
    return indianQuestions.filter((q) => q.category === category);
  };

  const fetchQuestion = async () => {
    setSelected(null);
    setSubmitted(false);
    setTimer(TIME_PER_QUESTION);

    const useIndian = Math.random() < 0.6;

    if (useIndian) {
      const pool = getFilteredQuestions();

      const available = pool.filter(
        (q) => !usedQuestions.current.has(q.question)
      );

      if (available.length > 0) {
        const q =
          available[Math.floor(Math.random() * available.length)];

        usedQuestions.current.add(q.question);

        setQuestion(q.question);
        setOptions(q.options);
        setAnswer(q.answer);
        return;
      }
    }

    // API fallback
    if (apiQueue.current.length < 5) fetchBatch();

    while (apiQueue.current.length > 0) {
      const q = apiQueue.current.shift();

      if (!usedQuestions.current.has(q.question)) {
        usedQuestions.current.add(q.question);

        setQuestion(q.question);
        setOptions(q.options);
        setAnswer(q.answer);
        return;
      }
    }

    const fallback = indianQuestions.find(
      (q) => !usedQuestions.current.has(q.question)
    );

    if (fallback) {
      usedQuestions.current.add(fallback.question);
      setQuestion(fallback.question);
      setOptions(fallback.options);
      setAnswer(fallback.answer);
    }
  };

  useEffect(() => {
    if (started) {
      fetchBatch();
      fetchQuestion();
    }
  }, [started]);


  useEffect(() => {
    if (!started || submitted || quizOver) return;

    if (timer === 0) {
      handleSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer, submitted, started, quizOver]);

  const handleSubmit = () => {
    if (submitted) return;

    setSubmitted(true);

    if (selected === answer) {
      setScore((prev) => prev + 1);
    }

    setTimeout(() => {
      if (count === TOTAL_QUESTIONS) {
        setQuizOver(true);
        saveScore();
      } else {
        setCount((prev) => prev + 1);
        fetchQuestion();
      }
    }, 1200);
  };

  const restartQuiz = () => {
    usedQuestions.current.clear();
    apiQueue.current = [];
    setScore(0);
    setCount(1);
    setQuizOver(false);
    setStarted(false);
  };

 
  if (!started) {
    return (
      <div className="container">
        <h1>🧠 Quiz Game</h1>

        <input
          placeholder="Enter your name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
        />

        <select onChange={(e) => setCategory(e.target.value)}>
          <option value="Mixed">Mixed</option>
          <option value="History">History</option>
          <option value="Polity">Polity</option>
          <option value="Geography">Geography</option>
          <option value="Economy">Economy</option>
          <option value="Culture">Culture</option>
        </select>

        <button onClick={() => setStarted(true)}>Start Quiz</button>
      </div>
    );
  }


  if (quizOver) {
    return (
      <div className="container">
        <h2>🎉 Quiz Completed</h2>
        <h3>
          {playerName} Score: {score}/{TOTAL_QUESTIONS}
        </h3>

        <h3>🏆 Leaderboard</h3>
        <ol>
          {leaderboard.map((p, i) => (
            <li key={i}>
              {p.name} - {p.score}
            </li>
          ))}
        </ol>

        <button onClick={restartQuiz}>Restart</button>
      </div>
    );
  }


  return (
    <div className="container">
      <h2>
        {playerName} | Score: {score}
      </h2>

      <div className="timer">⏱ {timer}s</div>

      <h3>{question}</h3>

      <div className="options">
        {options.map((opt, i) => (
          <button
            key={i}
            onClick={() => setSelected(opt)}
            className={
              submitted
                ? opt === answer
                  ? "correct"
                  : opt === selected
                  ? "wrong"
                  : ""
                : opt === selected
                ? "selected"
                : ""
            }
          >
            {opt}
          </button>
        ))}
      </div>

      {!submitted && (
        <button
          onClick={handleSubmit}
          disabled={!selected}
          className="submit"
        >
          Submit
        </button>
      )}
    </div>
  );
}

export default App;