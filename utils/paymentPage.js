const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const FAVICON_LINK = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2315803d'/%3E%3Ctext x='32' y='46' text-anchor='middle' font-family='sans-serif' font-size='42' font-weight='800' fill='white'%3ER%3C/text%3E%3C/svg%3E">`;

export const renderPaymentForm = (payment) => {
  const dueDate = new Date(payment.due_date).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const amount = Number(payment.amount).toLocaleString("en-KE");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pay Rent - ${escapeHtml(payment.month)}</title>
    ${FAVICON_LINK}
    <style>
        :root {
            --accent: #15803d;
            --accent-hover: #166534;
            --text: #1f2933;
            --muted: #64748b;
            --border: #e2e8f0;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
            font-size: 16px;
            line-height: 1.5;
            color: var(--text);
            background: #f5f6f8;
        }
        .wrap { max-width: 420px; margin: 0 auto; padding: 24px 16px 40px; }
        .brand {
            text-align: center;
            font-size: 1.25rem;
            font-weight: 800;
            color: var(--accent);
            margin: 8px 0 16px;
        }
        .card {
            background: #fff;
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 24px 20px;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
        }
        h1 { font-size: 1.25rem; margin: 0 0 4px; }
        .lead { margin: 0; color: var(--muted); }
        .amount { font-size: 2.25rem; font-weight: 800; margin: 16px 0 20px; }
        .amount span {
            font-size: 1rem;
            font-weight: 700;
            color: var(--muted);
            margin-right: 4px;
        }
        label { display: block; font-size: 0.9rem; font-weight: 600; margin-bottom: 6px; }
        input {
            display: block;
            width: 100%;
            min-height: 48px;
            padding: 0.6rem 0.8rem;
            font: inherit;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
        }
        input:focus {
            outline: 2px solid var(--accent);
            outline-offset: 1px;
            border-color: var(--accent);
        }
        .hint { font-size: 0.85rem; color: var(--muted); margin: 6px 0 0; }
        button {
            display: block;
            width: 100%;
            min-height: 48px;
            margin-top: 16px;
            font: inherit;
            font-weight: 700;
            color: #fff;
            background: var(--accent);
            border: none;
            border-radius: 8px;
            cursor: pointer;
        }
        button:hover { background: var(--accent-hover); }
        button:disabled { background: #94a3b8; cursor: not-allowed; }
        .status {
            margin-top: 16px;
            padding: 12px 14px;
            border-radius: 8px;
            text-align: center;
            font-size: 0.95rem;
        }
        .status--info { background: #eff6ff; color: #1e40af; }
        .status--success { background: #dcfce7; color: #166534; font-weight: 600; }
        .status--error { background: #fef2f2; color: #b91c1c; }
    </style>
</head>
<body>
    <main class="wrap">
        <p class="brand">Rentlord</p>

        <section class="card">
            <h1>Hi ${escapeHtml(payment.tenant_name)}</h1>
            <p class="lead">Rent for ${escapeHtml(payment.month)}, due ${dueDate}</p>
            <div class="amount"><span>KES</span>${amount}</div>

            <form id="payForm">
                <label for="phone">M-Pesa phone number</label>
                <input
                    type="tel"
                    id="phone"
                    inputmode="numeric"
                    autocomplete="tel"
                    placeholder="0712345678"
                    maxlength="10"
                    pattern="0[71][0-9]{8}"
                    title="A Safaricom number like 0712345678"
                    required
                >
                <p class="hint">You will get an M-Pesa prompt on this number.</p>
                <button type="submit" id="payBtn">Pay with M-Pesa</button>
            </form>

            <div id="status" role="status" aria-live="polite"></div>
        </section>
    </main>

    <script>
        const form = document.getElementById('payForm');
        const statusEl = document.getElementById('status');
        const btn = document.getElementById('payBtn');
        let finished = false;

        const setStatus = (text, type) => {
            statusEl.textContent = text;
            statusEl.className = text ? 'status status--' + type : '';
        };

        const resetButton = () => {
            btn.disabled = false;
            btn.textContent = 'Pay with M-Pesa';
        };

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const phone = document.getElementById('phone').value;

            btn.disabled = true;
            btn.textContent = 'Sending...';
            setStatus('', '');

            try {
                const res = await fetch(window.location.pathname + '/stkpush', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone }),
                });
                const data = await res.json();

                if (!res.ok) {
                    const message =
                        data.error ||
                        (data.errors && data.errors[0]) ||
                        'Something went wrong.';
                    setStatus(message, 'error');
                    resetButton();
                    return;
                }

                btn.textContent = 'Waiting for payment...';
                setStatus('Check your phone and enter your M-Pesa PIN.', 'info');
                pollStatus();
            } catch (err) {
                setStatus('Network error. Please try again.', 'error');
                resetButton();
            }
        });

        const pollStatus = () => {
            const interval = setInterval(async () => {
                try {
                    const res = await fetch(window.location.pathname + '/status');
                    const data = await res.json();

                    if (data.status === 'paid') {
                        finished = true;
                        clearInterval(interval);
                        form.style.display = 'none';
                        setStatus('Payment received. Thank you!', 'success');
                    } else if (data.status === 'pending') {
                        finished = true;
                        clearInterval(interval);
                        setStatus('Payment was not completed. Please try again.', 'error');
                        resetButton();
                    }
                    // still 'processing': keep polling
                } catch (err) {
                    // network blip: try again on the next tick
                }
            }, 3000);

            setTimeout(() => {
                clearInterval(interval);
                if (!finished) {
                    setStatus(
                        'This is taking longer than expected. If you entered your PIN, you will get an M-Pesa message. You can reload this page in a minute to check.',
                        'info'
                    );
                }
            }, 120000);
        };
    </script>
</body>
</html>
`;
};

export const renderMessagePage = (message) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Rentlord</title>
    ${FAVICON_LINK}
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
            font-size: 16px;
            line-height: 1.5;
            color: #1f2933;
            background: #f5f6f8;
        }
        .wrap { max-width: 420px; margin: 0 auto; padding: 24px 16px 40px; }
        .brand {
            text-align: center;
            font-size: 1.25rem;
            font-weight: 800;
            color: #15803d;
            margin: 8px 0 16px;
        }
        .card {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 28px 20px;
            text-align: center;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
        }
        .card p { margin: 0; font-size: 1.05rem; }
    </style>
</head>
<body>
    <main class="wrap">
        <p class="brand">Rentlord</p>
        <section class="card">
            <p>${escapeHtml(message)}</p>
        </section>
    </main>
</body>
</html>
`;
