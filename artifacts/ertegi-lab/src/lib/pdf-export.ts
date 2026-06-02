export interface PdfStory {
  title: string;
  description: string;
  category: string;
  coverEmoji: string;
  content: string;
  images?: string[];
}

function categoryLabel(cat: string): string {
  if (cat === "fairy-tale") return "Ертегі";
  if (cat === "comic") return "Комикс";
  if (cat === "cartoon") return "Мультфильм";
  return "Басқа";
}

export function exportStoryToPdf(story: PdfStory) {
  const win = window.open("", "_blank");
  if (!win) {
    alert("Браузер терезені ашуға рұқсат бермеді. Pop-up блокерін өшіріңіз.");
    return;
  }

  const coverImage =
    story.images && story.images.length > 0
      ? `<div style="text-align:center;margin-bottom:24px;">
           <img src="${story.images[0]}" alt="cover"
                style="max-width:220px;max-height:220px;border-radius:16px;
                       box-shadow:0 4px 20px rgba(0,0,0,.15);object-fit:cover;" />
         </div>`
      : `<div style="text-align:center;font-size:80px;margin-bottom:24px;line-height:1;">${story.coverEmoji}</div>`;

  const paragraphs = story.content
    .split("\n")
    .map((line) =>
      line.trim()
        ? `<p style="margin:0 0 18px;line-height:1.9;text-align:justify;font-size:16px;">${line}</p>`
        : `<div style="height:10px;"></div>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8" />
  <title>${story.title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Nunito', 'Segoe UI', Arial, sans-serif;
      color: #1a1a2e;
      background: #fff;
      padding: 0;
    }

    .page {
      max-width: 680px;
      margin: 0 auto;
      padding: 56px 60px;
    }

    /* Header stripe */
    .header-stripe {
      background: linear-gradient(135deg, #7c3aed, #ec4899);
      border-radius: 0 0 32px 32px;
      padding: 36px 60px 40px;
      color: #fff;
      margin-bottom: 40px;
      text-align: center;
    }
    .header-stripe .badge {
      display: inline-block;
      background: rgba(255,255,255,.22);
      border: 1.5px solid rgba(255,255,255,.35);
      border-radius: 99px;
      padding: 4px 14px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .06em;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .header-stripe h1 {
      font-size: 30px;
      font-weight: 900;
      line-height: 1.25;
      margin-bottom: 10px;
    }
    .header-stripe p {
      font-size: 15px;
      opacity: .85;
      font-weight: 600;
      line-height: 1.6;
    }

    .cover-wrap { margin-bottom: 36px; }

    .content-title {
      font-size: 13px;
      font-weight: 800;
      color: #7c3aed;
      text-transform: uppercase;
      letter-spacing: .08em;
      border-left: 4px solid #7c3aed;
      padding-left: 12px;
      margin-bottom: 20px;
    }

    .content-body {
      color: #1a1a2e;
    }

    .footer {
      margin-top: 48px;
      padding-top: 20px;
      border-top: 2px dashed #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #94a3b8;
      font-weight: 700;
    }

    @media print {
      body { background: #fff; }
      .page { padding: 0; max-width: 100%; }
      .header-stripe { border-radius: 0; margin-bottom: 32px; padding: 28px 40px 32px; }
      .no-print { display: none !important; }
    }

    /* Print button */
    .print-bar {
      position: fixed;
      bottom: 20px;
      right: 20px;
      display: flex;
      gap: 10px;
      z-index: 999;
    }
    .print-bar button {
      padding: 12px 22px;
      border-radius: 14px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 800;
      cursor: pointer;
      border: none;
      transition: transform .15s, box-shadow .15s;
    }
    .print-bar button:active { transform: translateY(2px); }
    .btn-print {
      background: linear-gradient(135deg, #7c3aed, #ec4899);
      color: #fff;
      box-shadow: 0 4px 16px rgba(124,58,237,.35);
    }
    .btn-close {
      background: #f1f5f9;
      color: #475569;
      box-shadow: 0 2px 8px rgba(0,0,0,.08);
    }
  </style>
</head>
<body>

  <!-- Fixed print bar -->
  <div class="print-bar no-print">
    <button class="btn-close" onclick="window.close()">✕ Жабу</button>
    <button class="btn-print" onclick="window.print()">🖨 PDF сақтау</button>
  </div>

  <!-- Header stripe -->
  <div class="header-stripe">
    <div class="badge">📚 Ertegi Lab · ${categoryLabel(story.category)}</div>
    <h1>${story.title}</h1>
    <p>${story.description}</p>
  </div>

  <div class="page">
    <!-- Cover image or emoji -->
    <div class="cover-wrap">${coverImage}</div>

    <!-- Story text -->
    <div class="content-title">✦ Ертегі мәтіні</div>
    <div class="content-body">${paragraphs}</div>

    <!-- Footer -->
    <div class="footer">
      <span>Ertegi Lab — Қазақша ертегілер кітапханасы</span>
      <span>${new Date().toLocaleDateString("kk-KZ", { year: "numeric", month: "long", day: "numeric" })}</span>
    </div>
  </div>

</body>
</html>`;

  win.document.write(html);
  win.document.close();
}
