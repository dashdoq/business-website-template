"use client";

/** Replaces the whole document when even the layout fails, so it can't rely on anything else. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#f9f4ea", color: "#2c2825", fontFamily: "Georgia, serif", padding: "10vh 8vw" }}>
        <h1 style={{ fontWeight: 500 }}>woolup is having a moment</h1>
        <p>We can&apos;t show this page right now. Try again in a minute.</p>
        <button type="button" onClick={reset} style={{ font: "inherit", padding: "0.7rem 1.2rem", background: "#a8492a", color: "#fff", border: 0, borderRadius: 4 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
