import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bus,
  CalendarDays,
  Check,
  CheckCircle2,
  Info,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  MountainSnow,
  ShieldCheck,
  Shirt,
  Snowflake,
  Utensils,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import SecretDoor from "./components/SecretDoor.jsx";
import {
  EMPTY_FORM,
  fields,
  levels,
  saveSurvey,
  validateSurvey,
} from "./lib/survey";

const schedule = [
  {
    time: "06:00",
    title: "Departure from the dormitory",
    zh: "从宿舍出发",
    icon: Bus,
  },
  {
    time: "08:30 – 10:00",
    title: "Arrival & gear rental",
    zh: "抵达雪场 · 租借雪服及装备",
    icon: Shirt,
  },
  {
    time: "10:00 – 12:00",
    title: "Morning ski lesson",
    zh: "上午滑雪课程",
    icon: MountainSnow,
    lesson: true,
  },
  {
    time: "12:00 – 13:30",
    title: "Lunch & a little rest",
    zh: "午餐及休息",
    icon: Utensils,
  },
  {
    time: "13:30 – 15:30",
    title: "Afternoon ski lesson",
    zh: "下午缆车滑雪课程",
    icon: MountainSnow,
    lesson: true,
  },
  {
    time: "15:30 – 16:30",
    title: "Return gear & get ready",
    zh: "归还雪服及装备 · 准备返程",
    icon: Shirt,
  },
  {
    time: "17:00",
    title: "Departure from the resort",
    zh: "乘车离开滑雪场",
    icon: Bus,
  },
];

function Chinese({ children, className = "" }) {
  return (
    <span lang="zh-Hans" className={`zh ${className}`}>
      {children}
    </span>
  );
}

function ErrorText({ error, id }) {
  return error ? (
    <p className="field-error" id={id}>
      {error[0]} <Chinese>{error[1]}</Chinese>
    </p>
  ) : null;
}

function App() {
  const [values, setValues] = useState({ ...EMPTY_FORM });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [submitError, setSubmitError] = useState(null);
  const formRef = useRef(null);
  const successRef = useRef(null);
  const submitting = useRef(false);
  const completed =
    fields.filter((field) => values[field.name].trim()).length +
    Number(Boolean(values.skiLevel));

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  function update(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setSubmitError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const nextErrors = validateSurvey(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const first = Object.keys(nextErrors)[0];
      formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      return;
    }
    if (!supabase) {
      setSubmitError([
        "Submissions are not open yet. Please try again later.",
        "问卷提交尚未开放，请稍后再试。",
      ]);
      return;
    }
    submitting.current = true;
    setStatus("submitting");
    setSubmitError(null);
    try {
      await saveSurvey(supabase, values);
      setStatus("success");
      setValues({ ...EMPTY_FORM });
    } catch (error) {
      setStatus("idle");
      setSubmitError(
        error.code === "23505"
          ? [
              "A response for this student ID has already been submitted. Please contact the Winter School team for changes.",
              "此学号已提交过问卷。如需修改，请联系冬季学校工作人员。",
            ]
          : [
              "We could not confirm your submission. Your answers are still here; please check your connection and try again. If the issue continues, contact the Winter School team.",
              "暂时无法确认提交结果。您的填写内容已保留，请检查网络后重试。如仍有问题，请联系冬季学校工作人员。",
            ],
      );
    } finally {
      submitting.current = false;
    }
  }

  return (
    <>
      <a className="skip-link" href="#survey">
        Skip to survey / 跳转至问卷
      </a>
      <header className="site-header">
        <a
          className="brand"
          href="#top"
          aria-label="Hanyang ERICA Winter School home"
        >
          <span className="brand-icon">
            <Snowflake size={27} strokeWidth={1.6} />
          </span>
          <span>
            <strong>
              HANYANG <span>ERICA</span>
            </strong>
            <small>INTERNATIONAL WINTER SCHOOL</small>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#schedule">
            The day <Chinese>当日行程</Chinese>
          </a>
          <a href="#survey" className="nav-survey">
            Your survey <ArrowRight size={15} />
            <Chinese>填写问卷</Chinese>
          </a>
        </nav>
      </header>

      <main id="top" className="page-shell">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <div className="eyebrow">2026 HEWS · WINTER SCHOOL</div>
            <h1 id="page-title">
              Let’s hit the <span>slopes!</span>
            </h1>
            <p className="hero-title">
              Ski Camp Survey <span>·</span> <Chinese>滑雪营问卷调查</Chinese>
            </p>
          </div>
          <div className="hero-art">
            <div className="mascot-frame">
              <img
                src={`${import.meta.env.BASE_URL}images/mascot.png`}
                alt="Hanyang’s blue-maned lion in a Santa hat, riding a sleigh with a little reindeer friend / 戴着圣诞帽的汉阳蓝鬃狮子和小伙伴一起乘坐雪橇"
                width="576"
                height="576"
              />
            </div>
          </div>
        </section>

        <section
          className="camp-facts"
          aria-label="Camp at a glance / 滑雪营信息"
        >
          <div className="fact">
            <span className="fact-icon">
              <CalendarDays />
            </span>
            <div>
              <small>
                Date <Chinese>日期</Chinese>
              </small>
              <strong>
                January 23, 2027 <span>Sat</span>
              </strong>
              <Chinese>2027年1月23日 · 星期六</Chinese>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <MapPin />
            </span>
            <div>
              <small>
                Location <Chinese>地点</Chinese>
              </small>
              <strong>Phoenix Park</strong>
              <Chinese>凤凰滑雪场 · 휘닉스파크</Chinese>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <MountainSnow />
            </span>
            <div>
              <small>
                Lessons <Chinese>课程</Chinese>
              </small>
              <strong>4 hours of ski lessons</strong>
              <Chinese>上午 2 小时 + 下午 2 小时</Chinese>
            </div>
          </div>
        </section>

        <div className="main-grid">
          <section
            id="survey"
            className="survey-card"
            aria-labelledby="survey-heading"
          >
            {status === "success" ? (
              <div
                className="success"
                ref={successRef}
                tabIndex={-1}
                role="status"
              >
                <span className="success-icon">
                  <CheckCircle2 size={42} />
                </span>
                <p className="eyebrow">ALL SET FOR THE SNOW</p>
                <h2 id="survey-heading">Thank you, snow much!</h2>
                <Chinese className="success-zh">
                  提交成功，感谢您的填写！
                </Chinese>
                <p>
                  Your response has been saved.
                  <br />
                  We can’t wait to see you at ski camp.
                </p>
                <Chinese>您的问卷已保存，期待在滑雪营与您相见。</Chinese>
                <div className="success-date">
                  <CalendarDays size={20} />
                  <span>
                    January 23, 2027 · Phoenix Park
                    <Chinese>2027年1月23日 · 凤凰滑雪场</Chinese>
                  </span>
                </div>
                <a className="primary-button" href="#schedule">
                  Explore the day <Chinese>查看行程</Chinese>
                  <ArrowRight size={17} />
                </a>
              </div>
            ) : (
              <>
                <div className="card-heading">
                  <div>
                    <h2 id="survey-heading">Your information</h2>
                    <Chinese>您的基本信息</Chinese>
                  </div>
                </div>
                <div className="form-progress">
                  <span>
                    <span className="required">*</span> Required fields{" "}
                    <Chinese>必填项</Chinese>
                  </span>
                  <span>
                    {completed} / 5 <Chinese>已填写</Chinese>
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Questions completed / 已填写题数"
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-valuenow={completed}
                >
                  <div style={{ width: `${(completed / 5) * 100}%` }} />
                </div>

                {!supabase && (
                  <div className="preview-notice">
                    <Info size={17} />
                    <p>
                      Survey preview — submissions are not open yet.
                      <Chinese>问卷预览 — 暂未开放提交。</Chinese>
                    </p>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  ref={formRef}
                  aria-busy={status === "submitting"}
                >
                  <fieldset
                    disabled={status === "submitting"}
                    className="form-fields"
                  >
                    <legend className="sr-only">
                      Your information / 您的信息
                    </legend>
                    <div className="fields-grid">
                      {fields.map((field) => (
                        <div className="field" key={field.name}>
                          <label htmlFor={field.name}>
                            <span>
                              {field.label} <span className="required">*</span>
                              <Chinese>{field.zh}</Chinese>
                            </span>
                          </label>
                          {field.help && (
                            <p className="field-help" id={`${field.name}-help`}>
                              {field.help}
                              <Chinese>{field.helpZh}</Chinese>
                            </p>
                          )}
                          <input
                            id={field.name}
                            name={field.name}
                            type={field.type || "text"}
                            value={values[field.name]}
                            onChange={(event) =>
                              update(field.name, event.target.value)
                            }
                            placeholder={field.placeholder}
                            maxLength={field.maxLength}
                            autoComplete={field.autoComplete}
                            required
                            aria-invalid={Boolean(errors[field.name])}
                            aria-describedby={
                              [
                                field.help && `${field.name}-help`,
                                errors[field.name] && `${field.name}-error`,
                              ].filter(Boolean).join(" ") || undefined
                            }
                          />
                          <ErrorText
                            error={errors[field.name]}
                            id={`${field.name}-error`}
                          />
                        </div>
                      ))}
                    </div>

                    <fieldset
                      className="level-field"
                      aria-describedby={
                        errors.skiLevel ? "skiLevel-error" : "level-help"
                      }
                    >
                      <legend>
                        <span>
                          What’s your ski level?{" "}
                          <span className="required">*</span>
                          <Chinese>您的滑雪水平是？</Chinese>
                        </span>
                      </legend>
                      <p id="level-help" className="level-help">
                        Select one level. <Chinese>请选择一项。</Chinese>
                      </p>
                      <div className="level-options">
                        {levels.map((level) => (
                          <label
                            key={level.value}
                            className={`level-card ${values.skiLevel === level.value ? "selected" : ""}`}
                          >
                            <input
                              type="radio"
                              name="skiLevel"
                              value={level.value}
                              checked={values.skiLevel === level.value}
                              onChange={() => update("skiLevel", level.value)}
                              required
                              aria-invalid={Boolean(errors.skiLevel)}
                            />
                            <span className="radio-mark" aria-hidden="true">
                              {values.skiLevel === level.value && (
                                <Check size={12} />
                              )}
                            </span>
                            <strong>{level.label}</strong>
                            <Chinese>{level.zh}</Chinese>
                            <span className="level-description">
                              {level.description}
                            </span>
                            <Chinese className="level-detail">
                              {level.detail}
                            </Chinese>
                          </label>
                        ))}
                      </div>
                      <ErrorText error={errors.skiLevel} id="skiLevel-error" />
                    </fieldset>

                    <div className="privacy-note">
                      <ShieldCheck size={20} />
                      <p>
                        Your information is used only to organize this ski camp
                        and arrange suitable lessons.
                        <Chinese>
                          您的信息仅用于本次滑雪营的组织与课程安排。
                        </Chinese>
                      </p>
                    </div>
                    <label className="consent">
                      <input
                        type="checkbox"
                        name="consent"
                        checked={values.consent}
                        onChange={(event) =>
                          update("consent", event.target.checked)
                        }
                        required
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={
                          errors.consent ? "consent-error" : undefined
                        }
                      />
                      <span>
                        I agree to the collection and use of my information for
                        this ski camp. <span className="required">*</span>
                        <Chinese>
                          我同意为本次滑雪营收集和使用我的个人信息。
                        </Chinese>
                      </span>
                    </label>
                    <ErrorText error={errors.consent} id="consent-error" />
                  </fieldset>
                  {submitError && (
                    <div className="submit-error" role="alert">
                      {submitError[0]}
                      <Chinese>{submitError[1]}</Chinese>
                    </div>
                  )}
                  <button
                    type="submit"
                    className="primary-button submit-button"
                    disabled={status === "submitting" || !supabase}
                  >
                    {status === "submitting" ? (
                      <>
                        <LoaderCircle className="spin" size={19} />
                        Submitting… <Chinese>提交中…</Chinese>
                      </>
                    ) : (
                      <>
                        Send my response <Chinese>提交问卷</Chinese>
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                  <p className="submit-caption">
                    <LockKeyhole size={12} /> Your answers stay confidential.{" "}
                    <Chinese>您的回答将予以保密。</Chinese>
                  </p>
                </form>
              </>
            )}
          </section>

          <aside className="sidebar">
            <section
              id="schedule"
              className="schedule-card"
              aria-labelledby="schedule-heading"
            >
              <div className="schedule-heading">
                <h2 id="schedule-heading">Camp schedule</h2>
                <Chinese>滑雪营当日行程</Chinese>
              </div>
              <ol className="timeline">
                {schedule.map(({ time, title, zh, icon: Icon, lesson }) => (
                  <li key={time} className={lesson ? "lesson" : ""}>
                    <span className="timeline-icon">
                      <Icon size={17} strokeWidth={1.7} />
                    </span>
                    <div>
                      <time>{time}</time>
                      <h3>{title}</h3>
                      <Chinese>{zh}</Chinese>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </main>
      <footer>
        <span>
          HANYANG UNIVERSITY ERICA <span className="footer-divider">/</span>{" "}
          2026 WINTER SCHOOL
        </span>
      </footer>
      <SecretDoor />
    </>
  );
}

export default App;
