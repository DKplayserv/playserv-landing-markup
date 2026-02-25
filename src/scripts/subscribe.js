const BITRIX_URL =
    'https://playserv.bitrix24.eu/rest/1/63pgtmart0gg5s61/crm.lead.add.json'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function showMessage(msgEl, text, type) {
    msgEl.textContent = text
    msgEl.className = `form__message form__message--${type}`
}

export function initSubscribe() {
    const form = document.querySelector('[data-subscribe-form]')
    if (!form) return

    const input = form.querySelector('input[type="email"]')
    const msgEl = form.querySelector('[data-subscribe-message]')
    const btn = form.querySelector('button[type="submit"]')

    form.addEventListener('submit', async (e) => {
        e.preventDefault()

        const email = input.value.trim()

        if (!email || !EMAIL_RE.test(email)) {
            showMessage(msgEl, 'Please enter a valid email address.', 'error')
            return
        }

        btn.disabled = true
        msgEl.textContent = ''
        msgEl.className = 'form__message'

        try {
            const payload = {
                fields: {
                    EMAIL: [{ VALUE: email, VALUE_TYPE: 'WORK' }],
                    SOURCE_ID: 'WEB',
                },
                params: { REGISTER_SONET_EVENT: 'Y' },
            }

            const res = await fetch(BITRIX_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            const data = await res.json()

            if (!res.ok || data.error) {
                showMessage(msgEl, 'Something went wrong. Please try again later.', 'error')
                return
            }

            showMessage(msgEl, 'Thank you! You have been subscribed.', 'success')
            input.value = ''
        } catch {
            showMessage(msgEl, 'Network error. Please try again later.', 'error')
        } finally {
            btn.disabled = false
        }
    })
}
