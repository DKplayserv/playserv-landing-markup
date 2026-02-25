// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const GET_POLLS_URL = 'https://getpolls-svkowdyrra-uc.a.run.app'
const VOTE_URL = (pollId) => `https://castvote-svkowdyrra-uc.a.run.app/${pollId}`

// ---------------------------------------------------------------------------
// Browser fingerprint (lightweight, no external deps)
// ---------------------------------------------------------------------------
async function getFingerprint() {
    const parts = []

    // Screen
    parts.push(`${screen.width}x${screen.height}x${screen.colorDepth}`)

    // Timezone + language
    parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone)
    parts.push(navigator.language)

    // Platform
    parts.push(navigator.platform)

    // Canvas fingerprint
    try {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        canvas.width = 200
        canvas.height = 50
        ctx.textBaseline = 'top'
        ctx.font = '14px Arial'
        ctx.fillStyle = '#f60'
        ctx.fillRect(125, 1, 62, 20)
        ctx.fillStyle = '#069'
        ctx.fillText('PlayServ fp', 2, 15)
        ctx.fillStyle = 'rgba(102,204,0,0.7)'
        ctx.fillText('PlayServ fp', 4, 17)
        parts.push(canvas.toDataURL())
    } catch {
        parts.push('no-canvas')
    }

    // Hash via SubtleCrypto
    const data = new TextEncoder().encode(parts.join('|'))
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------
function renderPollData(pollCard, percentages) {
    const items = pollCard.querySelectorAll('[data-poll-option]')
    items.forEach(item => {
        const option = item.dataset.pollOption
        const pct = percentages[option] ?? 0
        const percentEl = item.querySelector('[data-poll-percent]')
        const barEl = item.querySelector('[data-poll-bar]')
        if (percentEl) percentEl.textContent = `${pct}%`
        if (barEl) barEl.style.width = `${pct}%`
    })
}

function disableVoteButtons(pollCard) {
    const buttons = pollCard.querySelectorAll('[data-poll-vote]')
    buttons.forEach(btn => {
        btn.disabled = true
        btn.querySelector('.btn__label').textContent = 'Voted'
    })
}

function isAlreadyVoted(pollId) {
    return localStorage.getItem(`poll_voted_${pollId}`) === '1'
}

function markAsVoted(pollId) {
    localStorage.setItem(`poll_voted_${pollId}`, '1')
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------
async function fetchPolls() {
    try {
        const res = await fetch(GET_POLLS_URL)
        if (!res.ok) return null
        return await res.json()
    } catch {
        return null
    }
}

async function castVote(pollId, option, fingerprint) {
    const res = await fetch(VOTE_URL(pollId), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ option, fingerprint }),
    })
    return await res.json()
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
export async function initPoll() {
    const pollCards = document.querySelectorAll('[data-poll]')
    if (!pollCards.length) return

    // Generate fingerprint once
    const fingerprint = await getFingerprint()

    // Load current results
    const data = await fetchPolls()
    if (data) {
        pollCards.forEach(card => {
            const pollId = card.dataset.poll
            if (data[pollId]) {
                renderPollData(card, data[pollId].percentages)
            }
        })
    }

    // Disable buttons for already-voted polls
    pollCards.forEach(card => {
        const pollId = card.dataset.poll
        if (isAlreadyVoted(pollId)) {
            disableVoteButtons(card)
        }
    })

    // Attach vote handlers
    pollCards.forEach(card => {
        const pollId = card.dataset.poll
        const buttons = card.querySelectorAll('[data-poll-vote]')

        buttons.forEach(btn => {
            btn.addEventListener('click', async () => {
                if (isAlreadyVoted(pollId)) return

                const item = btn.closest('[data-poll-option]')
                if (!item) return
                const option = item.dataset.pollOption

                // Disable all buttons in this poll immediately
                disableVoteButtons(card)
                markAsVoted(pollId)

                try {
                    const result = await castVote(pollId, option, fingerprint)
                    if (result.percentages) {
                        renderPollData(card, result.percentages)
                    }
                } catch {
                    // Vote was already saved locally; just keep disabled
                }
            })
        })
    })
}
