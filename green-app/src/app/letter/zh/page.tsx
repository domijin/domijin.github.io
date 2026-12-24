"use client";

import { useEffect } from "react";

// The Chinese letter has been taken down for now; hand any legacy links to the
// English letter instead of leaving a broken page.
export default function Page() {
  useEffect(() => {
    window.location.replace("/letter/");
  }, []);
  return (
    <main className="letterPaper" style={{ padding: "4rem 1.5rem", fontFamily: "Georgia, serif" }}>
      <p>
        The Chinese letter has been taken down for now.{" "}
        <a href="/letter/" style={{ textDecoration: "underline" }}>
          Read the letter in English →
        </a>
      </p>
    </main>
  );
}
