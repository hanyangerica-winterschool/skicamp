import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DoorOpen, X } from "lucide-react";

// An Easter egg reveals the entrance only. Database access requires admin auth.
export default function SecretDoor() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const heading = document.getElementById("page-title");
    if (!heading) return;
    const inspect = () =>
      setVisible(/\bhews!/i.test(heading.textContent || ""));
    const observer = new MutationObserver(inspect);
    observer.observe(heading, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    inspect();
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <aside className="secret-door" aria-label="관리자 비밀의 문">
      <span className="secret-door-icon">
        <DoorOpen size={23} />
      </span>
      <div>
        <strong>You found the winter door.</strong>
        <p>관리자 로그인 후 설문 CSV를 내려받을 수 있어요.</p>
        <Link to="/secret">
          비밀의 문 들어가기 <span aria-hidden="true">→</span>
        </Link>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="비밀의 문 숨기기"
      >
        <X size={17} />
      </button>
    </aside>
  );
}
