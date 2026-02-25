import '../styles/index.scss'
import { initMobileMenu } from './mobileMenu'
import { initCarousel } from './swiper'
import { initTabs } from './tabs'
import { initRange } from './range'
import { initStepper } from './stepper'
import { initSelect } from './select'
import { initVideoModal } from './modal'
import { initActiveNav } from './activeNav'
import { initCalculator } from './calculator'
import { initSubscribe } from './subscribe'
import { initPoll } from './poll'

document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu()
    initCarousel()
    initTabs()
    initRange()
    initStepper()
    initSelect()
    initVideoModal()
    initActiveNav()
    initCalculator()
    initSubscribe()
    initPoll()
})
