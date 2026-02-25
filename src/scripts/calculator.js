// ---------------------------------------------------------------------------
// Pricing configuration (single source of truth)
// ---------------------------------------------------------------------------
const PRICING = {
    price_per_ccu_per_month: 0.30,
    free_tier_ccu: 100,
    dau_to_mau_ratio: 0.30,
    peak_multipliers: { light: 2, medium: 3, high: 5 },
    default_peak_multiplier: 3,
    // "What affects your CCU?" — adjusts peak relative to average
    ccu_factors: {
        'peak-hours':     1.5,   // traffic concentrated in peak windows
        'match-size':     1.3,   // larger lobbies → higher bursts
        'regions':        0.8,   // distributed across regions → lower per-region peak
        'session-length': 1.2,   // longer sessions → more overlap
    },
    default_ccu_factor: 1,
}

// Game-type presets → pre-fill Step 3 values when a type is chosen
const GAME_PRESETS = {
    casual:  { sessionLength: 8,  sessionsPerDay: 2, intensity: 'light'  },
    coop:    { sessionLength: 30, sessionsPerDay: 2, intensity: 'medium' },
    action:  { sessionLength: 15, sessionsPerDay: 3, intensity: 'high'   },
    party:   { sessionLength: 10, sessionsPerDay: 4, intensity: 'medium' },
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function fmt(n) {
    return Math.round(n).toLocaleString('en-US')
}

function fmtMoney(n) {
    if (n < 1 && n > 0) return `$${n.toFixed(2)}`
    return `$${fmt(n)}`
}

function getPeakMultiplier(intensity) {
    return PRICING.peak_multipliers[intensity] || PRICING.default_peak_multiplier
}

function calcCost(avgCcu) {
    const billed = Math.max(0, avgCcu - PRICING.free_tier_ccu)
    return billed * PRICING.price_per_ccu_per_month
}

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------
function renderEstimate(calculator, data) {
    const out = (key) => calculator.querySelector(`[data-calc-output="${key}"]`)

    const costEl     = out('cost')
    const avgEl      = out('avg-ccu')
    const peakEl     = out('peak-ccu')
    const priceEl    = out('price-per-ccu')

    if (!data) {
        if (costEl)  costEl.textContent  = '\u2014'
        if (avgEl)   avgEl.textContent   = '\u2014'
        if (peakEl)  peakEl.textContent  = '\u2014'
        if (priceEl) priceEl.textContent = `$${PRICING.price_per_ccu_per_month.toFixed(2)}`
        return
    }

    if (costEl)  costEl.textContent  = fmtMoney(data.cost)
    if (avgEl)   avgEl.textContent   = `${fmt(data.avgCcu)} players`
    if (peakEl)  peakEl.textContent  = `${fmt(data.peakCcu)} players`
    if (priceEl) priceEl.textContent = `$${PRICING.price_per_ccu_per_month.toFixed(2)}`
}

// ---------------------------------------------------------------------------
// Programmatically update a range slider (value + gradient + display)
// ---------------------------------------------------------------------------
function setRangeValue(rangeInput, value) {
    rangeInput.value = value
    rangeInput.dispatchEvent(new Event('input', { bubbles: true }))
}

// ---------------------------------------------------------------------------
// MODE 1 — "I know my CCU"
// ---------------------------------------------------------------------------
function initManualCalculator() {
    const calculator = document.querySelector('[data-calculator="manual"]')
    if (!calculator) return

    const ccuInput        = calculator.querySelector('[data-calc-input="manual-ccu"]')
    const ccuFactorRadios = calculator.querySelectorAll('[data-calc-input="ccu-factor"]')
    const intensityRadios = calculator.querySelectorAll('[data-calc-input="manual-intensity"]')

    function getIntensity() {
        const checked = calculator.querySelector('[data-calc-input="manual-intensity"]:checked')
        return checked ? checked.value : null
    }

    function getCcuFactor() {
        const checked = calculator.querySelector('[data-calc-input="ccu-factor"]:checked')
        if (!checked) return PRICING.default_ccu_factor
        return PRICING.ccu_factors[checked.value] || PRICING.default_ccu_factor
    }

    function update() {
        const avgCcu = Math.round(+ccuInput.value)
        const intensity = getIntensity()
        const peakMultiplier = getPeakMultiplier(intensity)
        const ccuFactor = getCcuFactor()
        const peakCcu = Math.round(avgCcu * peakMultiplier * ccuFactor)
        const cost = calcCost(avgCcu)

        renderEstimate(calculator, { avgCcu, peakCcu, cost })
    }

    ccuInput.addEventListener('input', update)
    ccuFactorRadios.forEach(r => r.addEventListener('change', update))
    intensityRadios.forEach(r => r.addEventListener('change', update))

    // Initial render
    update()
}

// ---------------------------------------------------------------------------
// MODE 2 — "Help me estimate"
// ---------------------------------------------------------------------------
function initAutoCalculator() {
    const calculator = document.querySelector('[data-calculator="auto"]')
    if (!calculator) return

    const gameRadios       = calculator.querySelectorAll('[data-calc-input="game-type"]')
    const mauInput         = calculator.querySelector('[data-calc-input="mau"]')
    const sessionInput     = calculator.querySelector('[data-calc-input="session-length"]')
    const sessionsSelect   = calculator.querySelector('[data-calc-input="sessions-per-day"]')
    const intensityRadios  = calculator.querySelectorAll('[data-calc-input="auto-intensity"]')

    let gameTypeSelected = false

    // --- Helpers to read current values ---
    function getGameType() {
        const checked = calculator.querySelector('[data-calc-input="game-type"]:checked')
        return checked ? checked.value : null
    }

    function getMau()            { return +mauInput.value }
    function getSessionLength()  { return +sessionInput.value }

    function getSessionsPerDay() {
        const val = sessionsSelect?.dataset.value
        return val ? +val : null
    }

    function getIntensity() {
        const checked = calculator.querySelector('[data-calc-input="auto-intensity"]:checked')
        return checked ? checked.value : null
    }

    // --- Apply a game-type preset to Step 3 controls ---
    function applyPreset(type) {
        const preset = GAME_PRESETS[type]
        if (!preset) return

        // Session length slider
        if (sessionInput) {
            setRangeValue(sessionInput, preset.sessionLength)
        }

        // Sessions per day — programmatically click the matching option
        if (sessionsSelect) {
            const option = sessionsSelect.querySelector(
                `.select__option[data-value="${preset.sessionsPerDay}"]`
            )
            if (option) option.click()
        }

        // Intensity radio
        const radio = calculator.querySelector(
            `[data-calc-input="auto-intensity"][value="${preset.intensity}"]`
        )
        if (radio) {
            radio.checked = true
            radio.dispatchEvent(new Event('change', { bubbles: true }))
        }
    }

    // --- Compute & render ---
    function update() {
        if (!gameTypeSelected) {
            renderEstimate(calculator, null)
            return
        }

        const mau            = getMau()
        const sessionLength  = getSessionLength()
        const sessionsPerDay = getSessionsPerDay()
        const intensity      = getIntensity()

        if (!sessionsPerDay || !intensity) {
            renderEstimate(calculator, null)
            return
        }

        const dau = mau * PRICING.dau_to_mau_ratio
        const avgOnlineMinutes = sessionsPerDay * sessionLength
        const avgCcu = Math.round((dau * avgOnlineMinutes) / (24 * 60))
        const peakCcu = Math.round(avgCcu * getPeakMultiplier(intensity))
        const cost = calcCost(avgCcu)

        renderEstimate(calculator, { avgCcu, peakCcu, cost })
    }

    // --- Event listeners ---
    gameRadios.forEach(r => r.addEventListener('change', () => {
        gameTypeSelected = true
        applyPreset(r.value)
        update()
    }))

    mauInput.addEventListener('input', update)
    sessionInput.addEventListener('input', update)

    if (sessionsSelect) {
        sessionsSelect.addEventListener('select:change', update)
    }

    intensityRadios.forEach(r => r.addEventListener('change', update))

    // Initial render (placeholders)
    renderEstimate(calculator, null)
}

// ---------------------------------------------------------------------------
// Public init
// ---------------------------------------------------------------------------
export function initCalculator() {
    initManualCalculator()
    initAutoCalculator()
}
