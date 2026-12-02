const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originElement = document.querySelector("#origin-text p");
let originText = originElement.textContent;
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm-value");
const errorDisplay = document.querySelector("#error-count");
const scoreList = document.querySelector("#score-list");

// localStorage key for the saved top scores
const SCORES_KEY = "typingTestTopScores";


// Paragraphs to type; one is picked at random on each "Start over":
const paragraphs = [
    "Apple Jacks, Fruit Loops, Cookie Crisp",
    "Words words words yadda yadda yadda",
    "Hey there!!! :D",
    "Comp 484",
    "Javascript, css, html",
    "Hello goodbye"
];


// Timer state: [minutes, seconds, hundredths, total hundredths elapsed]
let timer = [0, 0, 0, 0];
let interval = null;
let timerRunning = false;

// Error tracking for the current session
let errorCount = 0;
let previousLength = 0;
let testComplete = false;

// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {
    return time <= 9 ? "0" + time : time;
}


// Format a count of hundredths as mm:ss:hh
function formatTime(totalHundredths) {
    const minutes = Math.floor(totalHundredths / 6000);
    const seconds = Math.floor((totalHundredths % 6000) / 100);
    const hundredths = totalHundredths % 100;
    return leadingZero(minutes) + ":" + leadingZero(seconds) + ":" + leadingZero(hundredths);
}


// Run a standard minute/second/hundredths timer:
function runTimer() {
    const currentTime = leadingZero(timer[0]) + ":" + leadingZero(timer[1]) + ":" + leadingZero(timer[2]);
    theTimer.innerHTML = currentTime;
    timer[3]++;

    timer[0] = Math.floor((timer[3] / 100) / 60);
    timer[1] = Math.floor((timer[3] / 100) - (timer[0] * 60));
    timer[2] = Math.floor(timer[3] - (timer[1] * 100) - (timer[0] * 6000));

    updateWPM();
}


// Calculate live words per minute: (Total Characters / 5) / (Total Seconds / 60)
function updateWPM() {
    const totalSeconds = timer[3] / 100;
    if (totalSeconds === 0) return;

    const words = testArea.value.length / 5;
    const wpm = words / (totalSeconds / 60);
    wpmDisplay.textContent = Math.round(wpm);
}



// Count each newly typed character that doesn't match the origin text at that position:
function countErrors(textEntered) {
    if (!testComplete) {
        for (let i = previousLength; i < textEntered.length; i++) {
            if (textEntered[i] !== originText[i]) {
                errorCount++;
            }
        }
        errorDisplay.textContent = errorCount;
    }
    previousLength = textEntered.length;
}


// Load saved scores from localStorage (empty list if none or storage is unavailable):
function loadScores() {
    try {
        const saved = JSON.parse(localStorage.getItem(SCORES_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch (e) {
        return [];
    }
}


// Add a finished test's score, keep only the three fastest, and save them:
function saveScore(score) {
    const scores = loadScores();
    scores.push(score);
    scores.sort((a, b) => a.time - b.time);
    const topThree = scores.slice(0, 3);

    try {
        localStorage.setItem(SCORES_KEY, JSON.stringify(topThree));
    } catch (e) {
        // Storage unavailable (e.g. private mode); scores just won't persist
    }
}


// Show the top three scores on the page:
function displayScores() {
    const scores = loadScores();
    scoreList.innerHTML = "";

    if (scores.length === 0) {
        scoreList.innerHTML = "<li>No scores yet. Finish a test to set one!</li>";
        return;
    }

    scores.forEach((score) => {
        const item = document.createElement("li");
        item.textContent = formatTime(score.time) + " | " + score.wpm + " WPM | " + score.errors + (score.errors === 1 ? " error" : " errors");
        scoreList.appendChild(item);
    });
}


// Match the text entered with the provided text on the page:
function spellCheck() {
    const textEntered = testArea.value;
    const originTextMatch = originText.substring(0, textEntered.length);

    countErrors(textEntered);

    if (textEntered.length === 0) {
        // Nothing typed yet: default border
        testWrapper.style.borderColor = "grey";
    } else if (textEntered === originText) {
        // Exact match: test complete, stop the clock.
        // timerRunning stays true so further typing can't restart it until reset.
        clearInterval(interval);
        testWrapper.style.borderColor = "#20672d";

        // Record the score once per test
        if (!testComplete) {
            testComplete = true;
            theTimer.innerHTML = formatTime(timer[3]);
            updateWPM();
            saveScore({
                time: timer[3],
                wpm: Number(wpmDisplay.textContent),
                errors: errorCount
            });
            displayScores();
        }
    } else if (textEntered === originTextMatch) {
        // Correct so far
        testWrapper.style.borderColor = "#65CCf3";
    } else {
        // Typo detected
        testWrapper.style.borderColor = "#E95D0F";
    }
}


// Start the timer on the first character entered:
function start() {
    if (testArea.value.length > 0 && !timerRunning) {
        timerRunning = true;
        interval = setInterval(runTimer, 10);
    }
}



// Show a random paragraph, never the same one twice in a row:
function loadRandomParagraph() {
    let newText = originText;
    while (newText === originText) {
        newText = paragraphs[Math.floor(Math.random() * paragraphs.length)];
    }
    originText = newText;
    originElement.textContent = originText;
}


// Reset everything:
function reset() {
    // Stop the running interval so the clock doesn't keep ticking
    clearInterval(interval);
    interval = null;
    timerRunning = false;

    // Zero out the timer state and the display
    timer = [0, 0, 0, 0];
    theTimer.innerHTML = "00:00:00";
    wpmDisplay.textContent = "0";

    // Clear the error count for the new session
    errorCount = 0;
    previousLength = 0;
    testComplete = false;
    errorDisplay.textContent = "0";

    // Clear the text area and revert the border to its default color
    testArea.value = "";
    testWrapper.style.borderColor = "grey";

    // Swap in a new paragraph to type
    loadRandomParagraph();
}


// Event listeners for keyboard input and the reset button:
testArea.addEventListener("input", start, false);
testArea.addEventListener("input", spellCheck, false);
resetButton.addEventListener("click", reset, false);

// Start with a random paragraph instead of the placeholder text
loadRandomParagraph();

// Show any saved top scores from previous visits
displayScores();
