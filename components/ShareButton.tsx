"use client";
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";

export default function ShareButton({ text }: { text: string }) {
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ text, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast.success("Link copied", { description: "Paste it somewhere a City fan will see it." });
    } catch {
      toast.error("Couldn't copy the link", { description: url });
    }
  };
  return (
    <Button className="share mono" onClick={share} pendingAnnouncement="Sharing">
      <span className="br" aria-hidden="true">[</span>
      SHARE THE MISERY
      <span className="br" aria-hidden="true">]</span>
    </Button>
  );
}
