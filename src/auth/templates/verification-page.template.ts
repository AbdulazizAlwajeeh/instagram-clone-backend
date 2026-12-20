export function buildVerificationPageHtml(params: {
    title: string;
    message: string;
    isSuccess: boolean;
}): string {
    const { title, message, isSuccess } = params;
    const accentColor = isSuccess ? '#16a34a' : '#dc2626';

    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${title}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          margin: 0;
          background-color: #f9fafb;
          color: #111827;
          padding: 1rem;
        }
        .card {
          background: white;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
          max-width: 400px;
          text-align: center;
        }
        h1 { color: ${accentColor}; margin-top: 0; }
        p { color: #4b5563; line-height: 1.5; margin-bottom: 1.5rem; }
        .btn {
          display: inline-block;
          background-color: #111827;
          color: white;
          text-decoration: none;
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>${title}</h1>
        <p>${message}</p>
      </div>
    </body>
    </html>
  `;
}
