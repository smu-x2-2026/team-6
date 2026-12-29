"use client";
import { useEffect, useState } from "react";
import type { Game } from "@/lib/game";
import { SHARE, shareCopy, shareMessage } from "@/lib/share";
import { Icon } from "./Sprite";

/** 결과 화면의 '결과 공유' 버튼. 휴대폰에서는 공유 창을 열고, 공유 창이 없는 브라우저에서는 글을 복사해 준다 */
export default function ShareButton({ game }: { game: Game }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  const message = shareMessage(game);
  if (!message) return null;

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(message);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // 공유 창을 그냥 닫았다
      }
    }
    const text = shareCopy(message);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt(SHARE.prompt, text); // 복사도 못 하는 브라우저: 글을 보여 주고 직접 복사하게 한다
    }
  };
  return (
    <button className="btn n-btn" onClick={share}>
      {!copied && <Icon name="spark" />} <span aria-live="polite">{copied ? SHARE.copied : SHARE.button}</span>
    </button>
  );
}
