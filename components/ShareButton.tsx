"use client";
import { useState } from "react";

export default function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ text, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button className="share mono" onClick={share}>
      <span className="br">[</span>
      {copied ? "COPIED" : "SHARE THE MISERY"}
      <span className="br">]</span>
    </button>
  );
}
