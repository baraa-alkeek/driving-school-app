import { supabase } from "./supabase-client.js";

const startBtn = document.getElementById("startExamBtn");
const studentNameInput = document.getElementById("studentName");
const examPasswordInput = document.getElementById("examPassword");
const loginMessage = document.getElementById("loginMessage");

function showMessage(text, isError = true) {
  loginMessage.style.display = "block";
  loginMessage.style.background = isError ? "#dc2626" : "#16a34a";
  loginMessage.style.color = "white";
  loginMessage.innerText = text;
}

startBtn.addEventListener("click", async () => {

  const studentName = studentNameInput.value.trim();
  const examPassword = examPasswordInput.value.trim();

  if (!studentName || !examPassword) {
    showMessage("⚠️ الرجاء تعبئة جميع الحقول");
    return;
  }

  // ✅ تحقق من كلمة مرور الامتحان
  const { data: exam, error } = await supabase
    .from("exam_passwords")
    .select("*")
    .eq("password", examPassword)
    .single();

  if (error || !exam) {
    showMessage("❌ كلمة مرور الامتحان غير صحيحة");
    return;
  }

  const exam_id = exam.id;

  // ✅ تحقق هل الطالب قدم مسبقًا
  const { data: existing, error: resError } = await supabase
    .from("results")
    .select("*")
    .eq("student_name", studentName)
    .eq("exam_id", exam_id)
    .maybeSingle();

  if (existing) {
    showMessage("⚠️ لقد قمت بأداء هذا الامتحان مسبقًا ولا يمكنك دخوله مرة أخرى");
    return;
  }

  // ✅ حفظ بيانات الطالب مؤقتًا
  localStorage.setItem("student_name", studentName);
  localStorage.setItem("exam_id", exam_id);

  // ✅ توجه للامتحان
  window.location.href = "student-exam.html";
});
