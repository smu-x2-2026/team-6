"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Sprite";

/** 화면 위에 겹쳐 뜨는 공책. Esc나 바깥을 누르면 닫힌다 */
export default function Sheet({ title, icon, onClose, children }: { title: string; icon: string; onClose: () => void; children: ReactNode }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    return () => before?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="ov sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="scr note">
        <div className="rings" aria-hidden="true" />
        <div className="bar2"><h1 className="pt"><Icon name={icon} /> {title}</h1><button ref={close} className="btn n-btn sm" onClick={onClose}>닫기</button></div>
        {children}
      </div>
    </div>
  );
}
