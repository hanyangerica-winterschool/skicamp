export const CAMP_DATE = "2027-01-23";
export const EMPTY_FORM = {
  studentId: "",
  email: "",
  englishName: "",
  university: "",
  skiLevel: "",
  consent: false,
};

export const fields = [
  {
    name: "studentId",
    label: "ERICA student ID",
    zh: "汉阳大学 ERICA 学号",
    placeholder: "Your student ID / 请输入学号",
    autoComplete: "off",
    maxLength: 30,
  },
  {
    name: "email",
    label: "Email address",
    zh: "邮箱",
    help: "Please enter the email address you used when registering.",
    helpZh: "请填写报名时使用的邮箱地址。",
    placeholder: "you@example.com",
    type: "email",
    autoComplete: "email",
    maxLength: 254,
  },
  {
    name: "englishName",
    label: "Name in English",
    zh: "英文姓名（与护照一致）",
    placeholder: "As shown on your passport / 与护照一致",
    autoComplete: "name",
    maxLength: 120,
  },
  {
    name: "university",
    label: "Home university",
    zh: "所在大学（请用英文填写）",
    placeholder: "University name in English / 大学英文名称",
    autoComplete: "organization",
    maxLength: 200,
  },
];

export const levels = [
  {
    value: "beginner",
    label: "Beginner",
    zh: "初级",
    description: "New to skiing or learning the basics.",
    detail: "第一次滑雪，或正在学习基础动作。",
    symbol: "●",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    zh: "中级",
    description: "I can turn and stop on easy slopes.",
    detail: "能在初级雪道上转弯和停止。",
    symbol: "◆",
  },
  {
    value: "advanced",
    label: "Advanced",
    zh: "高级",
    description: "Confident on steeper, varied slopes.",
    detail: "能自信地应对较陡及不同类型的雪道。",
    symbol: "◆◆",
  },
];

export function validateSurvey(values) {
  const errors = {};
  for (const field of fields) {
    const value = values[field.name]?.trim() || "";
    if (!value)
      errors[field.name] = ["Please fill in this field.", "请填写此项。"];
    else if (value.length > field.maxLength)
      errors[field.name] = ["This answer is too long.", "填写内容过长。"];
  }
  if (
    values.studentId?.trim() &&
    !/^[A-Za-z0-9-]+$/.test(values.studentId.trim())
  )
    errors.studentId = [
      "Use letters, numbers, or hyphens.",
      "请使用字母、数字或连字符。",
    ];
  if (
    values.email?.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
  )
    errors.email = ["Enter a valid email address.", "请输入有效的邮箱地址。"];
  if (!levels.some((level) => level.value === values.skiLevel))
    errors.skiLevel = ["Please choose your ski level.", "请选择您的滑雪水平。"];
  if (values.consent !== true)
    errors.consent = ["Please agree before submitting.", "请先同意后再提交。"];
  return errors;
}

export function toPayload(values) {
  return {
    camp_date: CAMP_DATE,
    student_id: values.studentId.trim().toUpperCase(),
    email: values.email.trim().toLowerCase(),
    english_name: values.englishName.trim(),
    home_university: values.university.trim(),
    ski_level: values.skiLevel,
    privacy_consent: values.consent === true,
  };
}

export async function saveSurvey(client, values) {
  if (!client) throw new Error("not-configured");
  if (Object.keys(validateSurvey(values)).length)
    throw new Error("invalid-survey");
  // Do not select the inserted row: participants have INSERT permission only.
  const { error } = await client
    .from("ski_camp_responses")
    .insert(toPayload(values));
  if (error) throw error;
}
