export const renderPaymentForm = (payment) => `
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pay Rent — ${payment.month}</title>
    <style>
        body { font-family: sans-serif; max-width: 400px; margin: 40px auto; padding: 0 16px; }
        h1 { font-size: 20px; }
        .amount { font-size: 32px; font-weight: bold; margin: 16px 0; }
        input, button { width: 100%; padding: 12px; font-size: 16px; margin-top: 8px; box-sizing: border-box; }
        button { background: #2ecc71; color: white; border: none; border-radius: 6px; cursor: pointer; }
        button:disabled { background: #ccc; }
        #status { margin-top: 16px; text-align: center; color: #555; }
    </style>
</head>
<body>
    <h1>Hi ${payment.tenant_name}</h1>
    <p>Rent for ${payment.month}, due ${new Date(payment.due_date).toDateString()}</p>
    <div class="amount">KES ${Number(payment.amount).toLocaleString()}</div>

    <form id="payForm">
        <input type="tel" id="phone" placeholder="07XXXXXXXX" required>
        <button type="submit" id="payBtn">Pay with M-Pesa</button>
    </form>
    <div id="status"></div>

    <script>
        const form = document.getElementById('payForm');
        const statusEl = document.getElementById('status');
        const btn = document.getElementById('payBtn');
        const payToken = window.location.pathname.split('/').pop();

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const phone = document.getElementById('phone').value;

            btn.disabled = true;
            btn.textContent = 'Sending...';
            statusEl.textContent = '';

            try {
                const res = await fetch(window.location.pathname + '/stkpush', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone }),
                });
                const data = await res.json();

                if (!res.ok) {
                    statusEl.textContent = data.error || 'Something went wrong.';
                    btn.disabled = false;
                    btn.textContent = 'Pay with M-Pesa';
                    return;
                }

                statusEl.textContent = 'Check your phone and enter your M-Pesa PIN...';
                pollStatus();
            } catch (err) {
                statusEl.textContent = 'Network error. Please try again.';
                btn.disabled = false;
                btn.textContent = 'Pay with M-Pesa';
            }
        });

        const pollStatus = () => {
            const interval = setInterval(async () => {
                const res = await fetch(window.location.pathname + '/status');
                const data = await res.json();

                if (data.status === 'paid') {
                    clearInterval(interval);
                    statusEl.textContent = 'Payment received. Thank you!';
                    btn.style.display = 'none';
                } else if (data.status === 'pending') {
                    clearInterval(interval);
                    statusEl.textContent = 'Payment was not completed. Please try again.';
                    btn.disabled = false;
                    btn.textContent = 'Pay with M-Pesa';
                }
                // if still 'processing', keep polling
            }, 3000);

            setTimeout(() => clearInterval(interval), 120000); // stop after 2 minutes
        };
    </script>
</body>
</html>
`;

export const renderMessagePage = (message) => `
<!DOCTYPE html>
<html>
<head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Rentlord</title></head>
<body style="font-family: sans-serif; max-width: 400px; margin: 80px auto; text-align: center; padding: 0 16px;">
    <p>${message}</p>
</body>
</html>
`;
