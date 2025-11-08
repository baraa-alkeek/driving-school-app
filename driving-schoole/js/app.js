import { supabase } from "./supabase-client.js";

/* --------------------------- المتغيرات --------------------------- */
const questionModal = document.getElementById("questionModal");
const qTextInput = document.getElementById("qText");
const qChoicesInput = document.getElementById("qChoices");
const qAnswerInput = document.getElementById("qAnswer");
const qImageInput = document.getElementById("qImage");
const qDifficultySelect = document.getElementById("qDifficulty");
const qExamIdInput = document.getElementById("qExamId");
const questionForm = document.getElementById("questionForm");
const closeModalBtn = document.getElementById("closeModal");

let editingQuestionId = null;

/* --------------------------- دوال مساعدة --------------------------- */
function parseChoices(choices) {
  if (Array.isArray(choices)) return choices;
  if (typeof choices === "string") {
    try {
      const parsed = JSON.parse(choices);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    return choices.split(",").map(c => c.trim());
  }
  return [];
}

/* --------------------------- إغلاق الـ modal --------------------------- */
if (closeModalBtn) {
  closeModalBtn.addEventListener("click", () => {
    questionModal.style.display = "none";
  });
}

/* --------------------------- تسجيل دخول المسؤول --------------------------- */
const adminLoginBtn = document.getElementById("adminLoginBtn");
if (adminLoginBtn) {
  adminLoginBtn.addEventListener("click", async () => {
    const user = document.getElementById("adminUser").value.trim();
    const pass = document.getElementById("adminPass").value.trim();
    const loginMsg = document.getElementById("loginMsg");

    if (!user || !pass) {
      if (loginMsg) loginMsg.innerHTML = "<p style='color:red'>⚠ يرجى تعبئة جميع الحقول</p>";
      return;
    }

    const { data, error } = await supabase
      .from("admins")
      .select("*")
      .eq("username", user)
      .eq("password", pass)
      .single();

    if (error || !data) {
      if (loginMsg) loginMsg.innerHTML = "<p style='color:red'>❌ بيانات غير صحيحة</p>";
      return;
    }

    localStorage.setItem("admin", user);
    window.location.href = "admin-dashboard.html";
  });
}

/* --------------------------- إضافة أو تعديل سؤال --------------------------- */
async function saveQuestion() {
  if (!questionForm) return;

  const text = qTextInput.value.trim();
  const choicesInput = qChoicesInput.value.trim();
  const answer_index = Number(qAnswerInput.value) - 1;
  const image = qImageInput.value.trim();
  const difficulty = qDifficultySelect.value;
  const exam_id = Number(qExamIdInput.value);

  if (!exam_id) { alert("أدخل رقم الامتحان"); return; }

  let choicesArray = choicesInput.split(",").map(c => c.trim());

  if (editingQuestionId) {
    const { error } = await supabase
      .from("questions")
      .update({ text, choices: JSON.stringify(choicesArray), answer_index, image, difficulty, exam_id })
      .eq("id", editingQuestionId);

    if (error) alert("❌ خطأ أثناء تعديل السؤال");
    else alert("✅ تم تعديل السؤال بنجاح");
    editingQuestionId = null;
  } else {
    const { error } = await supabase
      .from("questions")
      .insert([{ text, choices: JSON.stringify(choicesArray), answer_index, image, difficulty, exam_id }]);

    if (error) alert("❌ خطأ أثناء إضافة السؤال");
    else alert("✅ تم إضافة السؤال بنجاح");
  }

  if (questionModal) questionModal.style.display = "none";
  renderAdminQuestions();
}

if (questionForm) {
  questionForm.addEventListener("submit", e => {
    e.preventDefault();
    saveQuestion();
  });
}

/* --------------------------- عرض الأسئلة --------------------------- */
export async function renderAdminQuestions() {
  const container = document.getElementById("adminQuestions");
  if (!container) return;

  container.innerHTML = "جارِ التحميل...";
  const { data, error } = await supabase.from("questions").select("*").order("id");

  if (error) { container.innerHTML = "❌ خطأ"; console.log(error); return; }
  if (!data || data.length === 0) { container.innerHTML = "لا توجد أسئلة"; return; }

  let tableHTML = `<table>
    <thead>
      <tr>
        <th>النص</th><th>الخيارات</th><th>الجواب الصحيح</th>
        <th>الصورة</th><th>الصعوبة</th><th>الامتحان</th><th>أزرار التحكم</th>
      </tr>
    </thead>
    <tbody>`;

  data.forEach(q => {
    const choicesArr = parseChoices(q.choices);
    tableHTML += `<tr>
      <td>${q.text}</td>
      <td>${choicesArr.join(", ")}</td>
      <td>${choicesArr[q.answer_index] || ""}</td>
      <td>${q.image ? `<img src="${q.image}" width="50"/>` : ""}</td>
      <td>${q.difficulty || ""}</td>
      <td>${q.exam_id}</td>
      <td>
        <button class="btn edit-btn" data-id="${q.id}">تعديل</button>
        <button class="btn delete-btn" data-id="${q.id}">حذف</button>
      </td>
    </tr>`;
  });

  tableHTML += "</tbody></table>";
  container.innerHTML = tableHTML;

  container.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const question = data.find(q => q.id == id);
      if (!question) return;

      editingQuestionId = id;
      document.getElementById("modalTitle").innerText = "تعديل السؤال";
      qTextInput.value = question.text;
      qChoicesInput.value = parseChoices(question.choices).join(",");
      qAnswerInput.value = question.answer_index + 1;
      qImageInput.value = question.image || "";
      qDifficultySelect.value = question.difficulty || "سهل";
      qExamIdInput.value = question.exam_id;
      questionModal.style.display = "block";
    });
  });

  container.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      if (!confirm("هل أنت متأكد من حذف هذا السؤال؟")) return;
      const { error } = await supabase.from("questions").delete().eq("id", id);
      if (error) alert("❌ خطأ أثناء الحذف"); else renderAdminQuestions();
    });
  });
}

/* --------------------------- تنزيل الأسئلة و النتائج --------------------------- */
const downloadQuestionsBtn = document.getElementById("downloadQuestionsBtn");
if (downloadQuestionsBtn) {
  downloadQuestionsBtn.addEventListener("click", async () => {
    const { data } = await supabase.from("questions").select("*");
    if (!data) return;
    const wsData = data.map(q => ({
      النص: q.text,
      الخيارات: parseChoices(q.choices).join(","),
      الجواب_الصحيح: parseChoices(q.choices)[q.answer_index] || "",
      الصورة: q.image,
      الصعوبة: q.difficulty,
      الامتحان: q.exam_id
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "الأسئلة");
    XLSX.writeFile(wb, "Questions.xlsx");
  });
}

const downloadResultsBtn = document.getElementById("downloadResultsBtn");
if (downloadResultsBtn) {
  downloadResultsBtn.addEventListener("click", async () => {
    const { data } = await supabase.from("results").select("*");
    if (!data) return;
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "النتائج");
    XLSX.writeFile(wb, "Results.xlsx");
  });
}

/* --------------------------- إدارة كلمات مرور الامتحانات --------------------------- */
const addExamBtn = document.getElementById("addExamBtn");
const examPasswordInput = document.getElementById("examPassword");
const examStartInput = document.getElementById("examStart");
const examIdInput = document.getElementById("examIdInput");
const examsList = document.getElementById("examsList");

if (addExamBtn) {
  addExamBtn.addEventListener("click", async () => {
    const password = examPasswordInput.value.trim();
    const start_time = examStartInput.value;
    const exam_id = Number(examIdInput.value);
    if (!password || !start_time || !exam_id) { alert("أدخل كل الحقول"); return; }

    const { error } = await supabase.from("exam_passwords").insert([{ exam_id, password, start_time }]);
    if (error) return alert("فشل إنشاء الامتحان: " + error.message);
    alert("تم إنشاء الامتحان بنجاح");
    examPasswordInput.value = ""; examStartInput.value = ""; examIdInput.value = "";
    loadExamPasswords();
  });
}

async function loadExamPasswords() {
  if (!examsList) return;
  const { data, error } = await supabase.from("exam_passwords").select("*").order("start_time");
  if (error) return examsList.innerHTML = "خطأ";

  examsList.innerHTML = data.map(e => `
    <div class="exam-row">
      امتحان #${e.exam_id} - ${e.password} - يبدأ: ${new Date(e.start_time).toLocaleString()}
      <button data-id="${e.id}" class="btn delExam">حذف</button>
    </div>
  `).join("");

  document.querySelectorAll(".delExam").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      await supabase.from("exam_passwords").delete().eq("id", id);
      loadExamPasswords();
    });
  });
}
loadExamPasswords();
async function renderResults() {
  const tableBody = document.querySelector("#resultsTable tbody");
  if (!tableBody) return;

  const { data, error } = await supabase.from("results").select("*");

  if (error) {
    tableBody.innerHTML = "<tr><td colspan='3'>❌ خطأ أثناء جلب النتائج</td></tr>";
    return;
  }

  if (!data || data.length === 0) {
    tableBody.innerHTML = "<tr><td colspan='3'>لا توجد نتائج</td></tr>";
    return;
  }

  tableBody.innerHTML = "";
  data.forEach(r => {
    tableBody.innerHTML += `
      <tr>
        <td>${r.student_name}</td>
        <td>${r.score}</td>
        <td>${r.evaluation ?? ""}</td>
      </tr>
    `;
  });
}

renderResults();

/* --------------------------- أزرار لوحة المسؤول --------------------------- */
const showQuestionsBtn = document.getElementById("showQuestionsBtn");
if (showQuestionsBtn) showQuestionsBtn.addEventListener("click", renderAdminQuestions);

const addQuestionBtn = document.getElementById("addQuestionBtn");
if (addQuestionBtn) {
  addQuestionBtn.addEventListener("click", () => {
    editingQuestionId = null;
    document.getElementById("modalTitle").innerText = "إضافة سؤال";
    if (questionForm) questionForm.reset();
    if (questionModal) questionModal.style.display = "block";
  });
}
