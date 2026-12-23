import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Bus,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Heart,
  Info,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  MountainSnow,
  ShieldCheck,
  Shirt,
  Snowflake,
  Sparkles,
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
            <div className="eyebrow">
              <span className="little-dot" /> 2026 HEWS{" "}
              <span className="eyebrow-divider">/</span> WINTER ADVENTURES
            </div>
            <p className="hero-kicker">A little snow. A lot of memories.</p>
            <h1 id="page-title">
              Let’s hit the{" "}
              <span>
                slopes!
                <svg viewBox="0 0 250 16" aria-hidden="true">
                  <path d="M3 10Q115-4 247 9M40 15Q145 3 221 13" />
                </svg>
              </span>
            </h1>
            <p className="hero-title">
              Ski Camp Survey <span>·</span> <Chinese>滑雪营问卷调查</Chinese>
            </p>
            <p className="hero-description">
              A snowy day, new friends, and a little adventure.
              <br />
              Tell us about yourself — we’ll take care of the rest.
            </p>
            <Chinese className="hero-description-zh">
              在雪地里结识新朋友，开启冬日冒险。
              <br />
              告诉我们您的基本信息，一起准备出发吧！
            </Chinese>
            <a href="#survey" className="hero-link">
              Let’s get ready <Chinese>准备出发</Chinese>
              <ArrowDown size={16} />
            </a>
          </div>
          <div className="hero-art">
            <span className="art-spark spark-one" aria-hidden="true">
              ✳
            </span>
            <span className="art-spark spark-two" aria-hidden="true">
              ✧
            </span>
            <div className="mascot-frame">
              <img
                src={`${import.meta.env.BASE_URL}images/mascot.png`}
                alt="Hanyang’s blue-maned lion in a Santa hat, riding a sleigh with a little reindeer friend / 戴着圣诞帽的汉阳蓝鬃狮子和小伙伴一起乘坐雪橇"
                width="576"
                height="576"
              />
            </div>
            <div className="art-note">
              <Heart size={14} /> See you in the snow!
              <Chinese>雪场见！</Chinese>
            </div>
            <span className="snow-dot snow-dot-one" aria-hidden="true" />
            <span className="snow-dot snow-dot-two" aria-hidden="true" />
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
                MARK YOUR CALENDAR <Chinese>活动日期</Chinese>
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
                OUR SNOWY DESTINATION <Chinese>活动地点</Chinese>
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
                LEARN & ENJOY <Chinese>滑雪课程</Chinese>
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
                  <span className="section-icon">
                    <Snowflake size={22} />
                  </span>
                  <div>
                    <h2 id="survey-heading">A little about you</h2>
                    <Chinese>出发之前，先认识一下您</Chinese>
                  </div>
                  <span className="time-tag">
                    <Clock3 size={13} /> ~2 min<Chinese>约2分钟</Chinese>
                  </span>
                </div>
                <p className="intro">
                  Dear students, please complete this survey to help us prepare
                  a safe and enjoyable ski camp for the Hanyang ERICA Winter
                  School. Your answers will be kept confidential.
                </p>
                <Chinese className="intro-zh">
                  亲爱的同学，请填写本问卷，帮助我们为您安排安全、愉快的汉阳
                  ERICA 冬季学校滑雪营。您填写的所有信息将予以保密。
                </Chinese>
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
                      {fields.map((field, index) => (
                        <div className="field" key={field.name}>
                          <label htmlFor={field.name}>
                            <span className="field-number">0{index + 1}</span>
                            <span>
                              {field.label} <span className="required">*</span>
                              <Chinese>{field.zh}</Chinese>
                            </span>
                          </label>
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
                              errors[field.name]
                                ? `${field.name}-error`
                                : undefined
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
                        <span className="field-number">05</span>
                        <span>
                          What’s your ski level?{" "}
                          <span className="required">*</span>
                          <Chinese>您的滑雪水平是？</Chinese>
                        </span>
                      </legend>
                      <p id="level-help" className="level-help">
                        Every adventure starts somewhere. Pick the one that
                        feels like you.
                        <Chinese>
                          每一次冒险都有起点，请选择最符合您情况的一项。
                        </Chinese>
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
                            <span
                              className={`level-symbol ${level.value}`}
                              aria-hidden="true"
                            >
                              {level.symbol}
                            </span>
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
                <span className="eyebrow">ONE DAY, MANY MEMORIES</span>
                <h2 id="schedule-heading">
                  Your day in the snow <Snowflake size={20} />
                </h2>
                <Chinese>滑雪营当日行程</Chinese>
              </div>
              <div className="schedule-date">
                <CalendarDays size={16} />
                <span>
                  JAN 23, 2027 · SAT<Chinese>2027年1月23日 · 星期六</Chinese>
                </span>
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
                      {lesson && (
                        <span className="lesson-tag">
                          2-hour lesson <Chinese>2小时课程</Chinese>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="lesson-total">
                <MountainSnow size={26} />
                <span>
                  <strong>A little practice, a lot of fun.</strong>
                  <Chinese>共4小时滑雪课程，快乐学习！</Chinese>
                </span>
              </div>
            </section>
            <section className="packing-card">
              <div className="packing-title">
                <Sparkles size={20} />
                <h3>
                  A warm little reminder<Chinese>温馨小提醒</Chinese>
                </h3>
              </div>
              <p>
                Bring warm layers, gloves, and your best winter spirit. See you
                on the slopes!
              </p>
              <Chinese>记得带上保暖衣物、手套和好心情。我们雪场见！</Chinese>
              <span className="packing-heart" aria-hidden="true">
                ♡
              </span>
            </section>
            <p className="sidebar-note">
              Made for a winter to remember.
              <Chinese>一起创造难忘的冬日回忆。</Chinese>
              <span aria-hidden="true">✧ &nbsp; ❄ &nbsp; ✧</span>
            </p>
          </aside>
        </div>
        <div className="bottom-note">
          <Snowflake size={18} />
          <span>
            New friends. Fresh snow. Your winter story.
            <Chinese>新朋友，初雪，属于您的冬日故事。</Chinese>
          </span>
          <Snowflake size={18} />
        </div>
      </main>
      <footer>
        <span>
          HANYANG UNIVERSITY ERICA <span className="footer-divider">/</span>{" "}
          2026 WINTER SCHOOL
        </span>
        <span>
          Made with a little winter magic <Heart size={12} />
        </span>
      </footer>
      <SecretDoor />
    </>
  );
}

export default App;
