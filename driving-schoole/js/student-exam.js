import { supabase } from "./supabase-client.js";

const examBox = document.getElementById("exam-box");
const confirmBtn = document.getElementById("confirmBtn");
const submitBtn = document.getElementById("submitExamBtn");
const student_name = localStorage.getItem("student_name");
const exam_id = localStorage.getItem("exam_id");

const totalQuestions = 15;
const examDuration = 15 * 60;
let questions = [];
let currentQuestion = 0;
let selectedAnswer = null;
let answers = [];
let timerInterval;

// خلط الأسئلة
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// تحميل الأسئلة
async function loadQuestions() {
  const { data, error } = await supabase.from("questions").select("*");
  if (error || !data || data.length === 0) {
    examBox.innerHTML = "❌ لا توجد أسئلة متاحة";
    return;
  }

  questions = shuffleArray(data).slice(0, totalQuestions);
  renderQuestion();
}

// عرض سؤال واحد
function renderQuestion() {
  if (currentQuestion >= questions.length) {
    submitBtn.style.display = "block";
    confirmBtn.style.display = "none";
    examBox.innerHTML = "<h3>لقد انتهيت من جميع الأسئلة، اضغط على تسليم الامتحان</h3>";
    return;
  }

  const q = questions[currentQuestion];
  const choices = Array.isArray(q.choices) ? q.choices : JSON.parse(q.choices);

  examBox.innerHTML = `<h3>${currentQuestion + 1}. ${q.text}</h3>`;
  choices.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.innerText = c;
    btn.addEventListener("click", () => {
      selectedAnswer = i;
      Array.from(examBox.querySelectorAll(".choice-btn")).forEach(b => b.style.backgroundColor = "#0ea5e9");
      btn.style.backgroundColor = "#0284c7";
      confirmBtn.style.display = "inline-block";
    });
    examBox.appendChild(btn);
  });
}

// تأكيد الإجابة
confirmBtn.addEventListener("click", () => {
  if (selectedAnswer === null) return;
  answers[currentQuestion] = selectedAnswer;
  selectedAnswer = null;
  currentQuestion++;
  confirmBtn.style.display = "none";
  renderQuestion();
});

// مؤقت الامتحان
function startTimer() {
  let timeLeft = examDuration;
  const timerDiv = document.getElementById("timer");
  timerInterval = setInterval(() => {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDiv.innerText = `الوقت المتبقي: ${minutes}:${seconds.toString().padStart(2,"0")}`;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      submitExam();
    }
    timeLeft--;
  }, 1000);
}

// تسليم الامتحان
async function submitExam() {
  clearInterval(timerInterval);
  let score = 0;
  questions.forEach((q, index) => {
    if (answers[index] === q.answer_index) score++;
  });

  const { error } = await supabase.from("results").insert([{
    student_name,
    exam_id,
    score,
    total: totalQuestions,
    answers: JSON.stringify(answers),
    created_at: new Date()
  }]);

  if (error) {
    alert("❌ خطأ أثناء حفظ النتائج");
    console.log(error);
    return;
  }

  window.location.href = "student-result.html?score=" + score;
}

submitBtn.addEventListener("click", submitExam);

// بداية الامتحان
loadQuestions();
startTimer();
