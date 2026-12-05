document.getElementById('year').textContent=new Date().getFullYear();
const toggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('#nav');
toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',open)});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));

// LIVE AGE COUNTER

const birthDate = new Date("2002-10-15T18:05:00+05:30");

function updateAge() {
    const now = new Date();

    let years = now.getFullYear() - birthDate.getFullYear();

    function addMonths(date, months) {
        const result = new Date(date);
        const day = result.getDate();

        result.setDate(1);
        result.setMonth(result.getMonth() + months);

        const lastDay = new Date(
            result.getFullYear(),
            result.getMonth() + 1,
            0
        ).getDate();

        result.setDate(Math.min(day, lastDay));
        return result;
    }

    let anniversary = addMonths(birthDate, years * 12);

    if (anniversary > now) {
        years--;
        anniversary = addMonths(birthDate, years * 12);
    }

    let months =
        (now.getFullYear() - anniversary.getFullYear()) * 12 +
        now.getMonth() - anniversary.getMonth();

    let monthDate = addMonths(anniversary, months);

    if (monthDate > now) {
        months--;
        monthDate = addMonths(anniversary, months);
    }

    let remaining = now - monthDate;

    const days = Math.floor(remaining / 86400000);
    remaining %= 86400000;

    const hours = Math.floor(remaining / 3600000);
    remaining %= 3600000;

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);

    document.getElementById("ageDisplay").innerHTML =
        `${years} yr · ${months} month<br>` +
        `${days} days · ${String(hours).padStart(2, "0")} hr<br>` +
        `${String(minutes).padStart(2, "0")} min · ` +
        `${String(seconds).padStart(2, "0")} sec`;
}

updateAge();
setInterval(updateAge, 1000);

// BACKGROUND MUSIC ON SCROLL

const music = document.getElementById("backgroundMusic");
const musicPrompt = document.getElementById("musicPrompt");

let musicStarted = false;

async function startBackgroundMusic() {
    if (musicStarted) return;

    try {
        await music.play();

        musicStarted = true;
        musicPrompt.style.display = "none";

        window.removeEventListener("scroll", handleScroll);
    } catch (error) {
        musicPrompt.style.display = "block";
    }
}

function handleScroll() {
    if (window.scrollY > 10) {
        startBackgroundMusic();
    }
}

window.addEventListener("scroll", handleScroll, {
    passive: true
});

musicPrompt.addEventListener("click", startBackgroundMusic);

// STOP MUSIC WHEN VISITOR LEAVES THE WEBSITE

document.addEventListener("visibilitychange", function () {

    if (document.hidden) {
        music.pause();
    }

});

// Also stop music when the page is being closed or navigated away

window.addEventListener("pagehide", function () {
    music.pause();
});
