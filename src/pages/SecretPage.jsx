import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Snowflake,
  Users,
} from "lucide-react";
import { createAdminClient } from "../lib/supabase.js";
import {
  downloadCsv,
  fetchAllResponses,
  getResponseCount,
  requireAdmin,
  responsesToCsv,
} from "../lib/admin.js";
import "./secret.css";

const IDLE_LIMIT = 15 * 60 * 1000;

export default function SecretPage() {
  const [client] = useState(createAdminClient);
  const [phase, setPhase] = useState("locked");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [count, setCount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const request = useRef(null);
  const closing = useRef(false);
  const alive = useRef(false);
  const lastActivity = useRef(Date.now());
  const readyHeading = useRef(null);

  useEffect(() => {
    alive.current = true;
    window.scrollTo(0, 0);
    const { data } =
      client?.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT" && alive.current && !closing.current) {
          request.current?.abort();
          setPhase("locked");
          setPassword("");
          setCount(null);
          setBusy(false);
          setProgress(0);
          setNotice("");
        }
      }) || {};
    client?.auth.startAutoRefresh();
    return () => {
      alive.current = false;
      request.current?.abort();
      data?.subscription.unsubscribe();
      client?.auth.stopAutoRefresh();
      void client?.auth.signOut({ scope: "local" }).catch(() => {});
    };
  }, [client]);

  useEffect(() => {
    if (phase !== "ready") return;
    readyHeading.current?.focus();
    lastActivity.current = Date.now();
    const touch = () => {
      lastActivity.current = Date.now();
    };
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity.current >= IDLE_LIMIT) void lockDoor();
    }, 15000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", touch);
    };
  }, [phase]);

  async function lockDoor() {
    if (closing.current) return;
    closing.current = true;
    request.current?.abort();
    setPhase("locking");
    setPassword("");
    setCount(null);
    setBusy(false);
    setProgress(0);
    setNotice("");
    setError("");
    // A reload also discards the in-memory session if the network is offline.
    await Promise.race([
      client?.auth.signOut({ scope: "local" }).catch(() => {}),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
    window.location.replace(import.meta.env.BASE_URL);
  }

  async function login(event) {
    event.preventDefault();
    if (!client || phase !== "locked") return;
    const controller = new AbortController();
    request.current = controller;
    setPhase("checking");
    setError("");
    setNotice("");
    try {
      const { error: authError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      controller.signal.throwIfAborted();
      if (authError) throw new Error("login-failed");
      await requireAdmin(client, controller.signal);
      const total = await getResponseCount(client, controller.signal);
      controller.signal.throwIfAborted();
      setCount(total);
      setPhase("ready");
    } catch (failure) {
      if (controller.signal.aborted || !alive.current || closing.current) {
        void client.auth.signOut({ scope: "local" }).catch(() => {});
        return;
      }
      await client.auth.signOut({ scope: "local" }).catch(() => {});
      if (!alive.current || closing.current) return;
      setPhase("locked");
      setError(
        failure.message === "login-failed"
          ? "이메일 또는 비밀번호를 확인해 주세요."
          : failure.message === "not-authorized"
            ? "관리자로 등록된 계정만 들어갈 수 있습니다."
            : "관리자 권한을 확인하지 못했습니다. 네트워크와 Supabase 관리자 설정을 확인해 주세요.",
      );
    } finally {
      if (alive.current) setPassword("");
    }
  }

  async function exportCsv() {
    if (busy || phase !== "ready" || closing.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    setNotice("");
    setProgress(0);
    try {
      const rows = await fetchAllResponses(client, {
        signal: controller.signal,
        onProgress: (total) => {
          if (alive.current && !closing.current) setProgress(total);
        },
      });
      controller.signal.throwIfAborted();
      const csv = responsesToCsv(rows);
      controller.signal.throwIfAborted();
      downloadCsv(csv);
      setCount(rows.length);
      setNotice(
        `${rows.length.toLocaleString()}개의 응답을 CSV 파일로 내보냈습니다.`,
      );
    } catch (failure) {
      if (controller.signal.aborted || !alive.current || closing.current)
        return;
      if (failure.message === "not-authorized") {
        await client.auth.signOut({ scope: "local" }).catch(() => {});
        if (!alive.current || closing.current) return;
        setPhase("locked");
        setCount(null);
        setError(
          "관리자 권한 또는 세션이 만료되었습니다. 다시 로그인해 주세요.",
        );
      } else {
        setError(
          "응답을 모두 가져오지 못해 파일을 만들지 않았습니다. 연결을 확인하고 다시 시도해 주세요.",
        );
      }
    } finally {
      if (alive.current && !closing.current) setBusy(false);
    }
  }

  return (
    <main className="admin-page" lang="ko">
      <header className="admin-header">
        <span className="admin-brand">
          <Snowflake size={22} /> HANYANG ERICA <span>WINTER SCHOOL</span>
        </span>
        <button
          className="admin-back"
          onClick={lockDoor}
          disabled={phase === "locking"}
        >
          <ArrowLeft size={15} /> 설문으로 돌아가기
        </button>
      </header>
      <section
        className={`admin-panel ${phase === "ready" ? "admin-panel-wide" : ""}`}
      >
        <div className="admin-eyebrow">
          <span /> HEWS · THE SECRET ROOM
        </div>
        {phase === "locking" ? (
          <div className="admin-locking" role="status">
            <LockKeyhole size={38} />
            <h1>문을 잠그고 있어요.</h1>
            <p>조회 중인 응답과 로그인 상태를 정리합니다.</p>
          </div>
        ) : phase === "ready" ? (
          <>
            <div className="admin-title-row">
              <div>
                <h1 ref={readyHeading} tabIndex={-1}>
                  겨울의 기록 보관함
                </h1>
                <p>스키캠프 설문 응답을 한곳에서 내려받으세요.</p>
              </div>
              <span className="admin-unlocked">
                <ShieldCheck size={14} /> 관리자 인증 완료
              </span>
            </div>
            <div className="admin-stats">
              <div>
                <Users size={23} />
                <span>
                  이번 캠프 응답
                  <strong>
                    {count?.toLocaleString() ?? "—"}
                    <small>명</small>
                  </strong>
                </span>
              </div>
              <div>
                <Snowflake size={23} />
                <span>
                  스키캠프 일정
                  <strong className="admin-date">
                    2027. 01. 23<small>토요일</small>
                  </strong>
                </span>
              </div>
            </div>
            <div className="admin-export-card">
              <span className="admin-file-icon">
                <FileSpreadsheet size={30} />
              </span>
              <div>
                <h2>전체 응답 CSV</h2>
                <p>
                  학번, 이메일, 영문 이름, 소속 대학, 스키 수준,
                  <br className="desktop-break" /> 동의 여부와 제출 시각을
                  포함합니다.
                </p>
              </div>
              <span className="admin-file-tag">UTF-8 · EXCEL</span>
            </div>
            <button
              type="button"
              className="primary-button admin-download"
              onClick={exportCsv}
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={19} /> 응답 가져오는 중…{" "}
                  {progress.toLocaleString()}개
                </>
              ) : (
                <>
                  <Download size={19} /> CSV 다운로드 <ArrowRight size={18} />
                </>
              )}
            </button>
            <p className="admin-csv-note">
              Excel에서 한글을 읽을 수 있는 CSV입니다. 학번의 앞자리 0을
              유지하려면 Excel의 ‘데이터 → 텍스트/CSV에서’로 가져온 뒤 학번 열
              형식을 ‘텍스트’로 지정해 주세요.
            </p>
            {notice && (
              <p className="admin-success" role="status">
                <CheckCircle2 size={17} />
                {notice}
              </p>
            )}
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <div className="admin-lock-row">
              <span>
                <LockKeyhole size={14} /> 15분간 활동이 없으면 자동으로
                잠깁니다.
              </span>
              <button type="button" onClick={lockDoor}>
                <LockKeyhole size={15} /> 문 잠그기
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="admin-door-art">
              <div className="admin-key">
                <KeyRound size={34} strokeWidth={1.5} />
              </div>
              <span aria-hidden="true">✧</span>
              <span aria-hidden="true">✳</span>
            </div>
            <h1>비밀의 문을 찾았네요.</h1>
            <p className="admin-intro">
              이곳은 스키캠프 운영진을 위한 공간입니다.
              <br />
              관리자 계정으로 문을 열어 주세요.
            </p>
            <form className="admin-login" onSubmit={login}>
              <fieldset disabled={phase === "checking" || !client}>
                <legend className="sr-only">관리자 로그인</legend>
                <label htmlFor="admin-email">
                  관리자 이메일
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    placeholder="admin@example.com"
                    required
                    maxLength={254}
                  />
                </label>
                <label htmlFor="admin-password">
                  비밀번호
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    placeholder="비밀번호를 입력하세요"
                    required
                    maxLength={256}
                  />
                </label>
                <button className="primary-button" type="submit">
                  {phase === "checking" ? (
                    <>
                      <LoaderCircle className="spin" size={18} /> 권한 확인 중…
                    </>
                  ) : (
                    <>
                      <KeyRound size={17} /> 문 열기 <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </fieldset>
            </form>
            {!client && (
              <p className="admin-error" role="alert">
                Supabase가 연결되지 않았습니다. 운영자에게 문의해 주세요.
              </p>
            )}
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <p className="admin-login-note">
              <ShieldCheck size={15} /> 등록된 관리자만 응답을 조회할 수
              있습니다.
            </p>
          </>
        )}
      </section>
      <p className="admin-footer">
        <Snowflake size={13} /> Little door. Precious winter memories.
      </p>
    </main>
  );
}
