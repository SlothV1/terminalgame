
let input = document.getElementById("input");
let button = document.getElementById("button");
let details = navigator.userAgent;
let test=/andriod|iphone|kindle|ipad/i;
let isMobileDevice = test.test(details);
let istouch = false;

if(isMobileDevice){
    //document.getElementById("notonmobile").style.visibility = "hidden";
    //istouch = true;
}

let iscommand = false;
let phase = 1;
let writes = 0;

let moveHistory = [];     
let texthistory = [];     
let historyPos = 0;

let startTime = null;     
let finalMs = null;        
let timerId = null;
let parValue = 6;
let todaysCode = "";
let puzzleDate = "";

const grid = [
    [0, 0, 0, 0],
    [0, 0, 0, 0], 
    [0, 0, 0, 0], 
    [0, 0, 0, 0]  
];


function mulberry32(seed) {
    return function() {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
  }
  
  function getDailyCode(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const seed = Number(`${year}${month}${day}`);
  
    const rand = mulberry32(seed);
  
    let result = '';
    for (let i = 0; i < 12; i++) {
      const digit = Math.floor(rand() * 4); 
      result += digit;
    }
    console.log(result);
    return result;

  }


  function dailyscramble(result) {

    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            grid[row][col] = 0;
        }
    }


    result = String(result).padStart(12, "0");

    for (let i = 0; i < result.length; i+=2) {
        const digit = Number(result[i]);
        const digit2 = Number(result[i+1])

        const row = digit2;
        const col = digit;

        const pattern = [
            [row, col],         
            [row, col - 1],     
            [row, col + 1],     
            [row - 1, col],     
            [row + 1, col]      
        ];

        for (const [cellRow, cellCol] of pattern) {
            if (
                cellRow >= 0 && cellRow < 4 &&
                cellCol >= 0 && cellCol < 4
            ) {

                grid[cellRow][cellCol] =
                    (grid[cellRow][cellCol] + 2) % 3;
            }
        }
    }

    updateTable();
}

input.addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        button.click();
    }

    if (e.key === "ArrowUp") {
        e.preventDefault();
        if (texthistory.length === 0) return;
        historyPos = Math.max(0, historyPos - 1);
        input.value = texthistory[historyPos];
    }

    if (e.key === "ArrowDown") {
        e.preventDefault();
        historyPos = Math.min(texthistory.length, historyPos + 1);
        input.value = texthistory[historyPos] || "";
    }
});

input.focus();

for (let i = 1; i < 10; i++) {
    document.getElementById(i).textContent = "\u00A0";
}

document.getElementById(8).textContent = "WELCOME!";
document.getElementById(7).textContent = 'RUN "help" FOR COMMAND HELP.';
document.getElementById(6).textContent = "BEGIN? Y/N";

function printLine(text, html = false) {
    String(text).split("\n").forEach(function(line) {
        for (let i = 9; i > 1; i--) {
            document.getElementById(i).innerHTML =
                document.getElementById(i - 1).innerHTML;
        }

        const last = document.getElementById(1);

        if (html) {
            last.innerHTML = line === "" ? "&nbsp;" : line;
        } else {
            last.textContent = line === "" ? "\u00A0" : line;
        }
    });
}


const letters = ["A", "B", "C", "D"];

const GLYPHS = ["■", "▲", "●"];

function updateCell(row, col, animate = false) {
    const table = document.querySelector("table");
    const cell = table.rows[row + 1].cells[col + 1];

    if (cell) {
        const value = grid[row][col];
        const flip = animate ? " flip" : "";

        cell.innerHTML =
            `[<span class="blk blk${value}${flip}">${GLYPHS[value]}</span>]`;
    }
}

function changeCell(row, col, times = 1) {
    grid[row][col] = (grid[row][col] + times) % 3;

    updateCell(row, col, true);
}

function updateTable() {
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            updateCell(row, col);
        }
    }
}

// ---------- helpers ----------
const pad2 = n => String(n).padStart(2, "0");

function isSolved() {
    return grid.every(row => row.every(v => v === 0));
}

function parseCoord(text) {
    const match = String(text).match(/^([A-D])([1-4])$/);
    return match ? { col: letters.indexOf(match[1]), row: Number(match[2]) - 1 } : null;
}

// Cycles the clicked cell and its plus-shaped neighbors `times` times
function applyWrite(row, col, times = 1) {
    const pattern = [
        [row, col],
        [row, col - 1],
        [row, col + 1],
        [row - 1, col],
        [row + 1, col]
    ];

    for (const [r, c] of pattern) {
        if (r >= 0 && r < 4 && c >= 0 && c < 4) {
            changeCell(r, c, times);
        }
    }
}

// ---------- par ----------
// These two vectors are the "do nothing" combinations of writes for a 4x4 plus
// pattern mod 3, so each puzzle has exactly 9 solutions. The shortest is par.
// Recompute them if you change the grid size or the write pattern.
const KERNEL = [
    [0,1,2,0, 2,0,0,1, 1,0,0,2, 0,2,1,0],
    [1,0,0,2, 2,2,1,1, 1,1,2,2, 2,0,0,1],
];

function minWrites(code) {
    code = String(code).padStart(12, "0");
    const x = new Array(16).fill(0);              // times each cell was scrambled
    for (let i = 0; i < code.length; i += 2) {
        x[Number(code[i + 1]) * 4 + Number(code[i])]++;   // row * 4 + col
    }

    let best = Infinity;
    for (let a = 0; a < 3; a++) {
        for (let b = 0; b < 3; b++) {
            let total = 0;
            for (let i = 0; i < 16; i++) {
                total += (x[i] + a * KERNEL[0][i] + b * KERNEL[1][i]) % 3;
            }
            best = Math.min(best, total);
        }
    }
    return best;
}

// ---------- timer ----------
function formatTime(ms) {
    const total = Math.floor(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return (h ? h + ":" : "") + pad2(m) + ":" + pad2(s);
}

function elapsedMs() {
    if (startTime === null) return 0;
    return finalMs !== null ? finalMs : Date.now() - startTime;
}

function updateTimeDisplay() {
    timeCell.textContent = "TIME: " + formatTime(elapsedMs());
}

// Adds a TIME row under PAR without touching the HTML
const parRow = document.getElementById("pae").parentElement;
const timeRow = parRow.cloneNode(true);
const timeCell = timeRow.firstElementChild;
timeCell.id = "time";
parRow.after(timeRow);

function updateStats() {
    document.getElementById("writes").textContent = "WRITES: " + writes;
    document.getElementById("pae").textContent = "PAR: " + parValue;
    updateTimeDisplay();
}

// Before the game starts, show dashes instead of the old hard-coded PAR: 6
document.getElementById("writes").textContent = "WRITES: --";
document.getElementById("pae").textContent = "PAR: --";
timeCell.textContent = "TIME: --:--";

// ---------- game flow ----------
function dateLabel(date = new Date()) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
}

function startGame() {
    todaysCode = getDailyCode();
    puzzleDate = dateLabel();
    dailyscramble(todaysCode);

    parValue = minWrites(todaysCode);
    writes = 0;
    moveHistory = [];
    startTime = Date.now();
    finalMs = null;
    phase = 2;

    clearInterval(timerId);
    timerId = setInterval(updateTimeDisplay, 250);
    updateStats();
}

// Returns false if the coordinate is invalid, so nothing is counted
function doWrite(coord) {
    const pos = parseCoord(coord);
    if (!pos) return false;

    applyWrite(pos.row, pos.col, 1);
    moveHistory.push(coord);
    writes++;
    updateStats();

    if (isSolved()) win();
    return true;
}

function undo() {
    const last = moveHistory.pop();
    if (!last) {
        printLine("NOTHING TO UNDO.");
        return;
    }

    const pos = parseCoord(last);
    applyWrite(pos.row, pos.col, 2);   // 2 more cycles = 3 total = back where it was
    writes = Math.max(0, writes - 1);
    updateStats();
}

function resetBoard() {
    dailyscramble(todaysCode);   // the timer keeps running, since it measures time since Y
    writes = 0;
    moveHistory = [];
    updateStats();
}

function win() {
    phase = 3;
    finalMs = Date.now() - startTime;
    clearInterval(timerId);
    updateTimeDisplay();

    printLine("MEMORY REPAIRED.");
    printLine(`WRITES: ${writes}  PAR: ${parValue}`);
    printLine(`TIME: ${formatTime(finalMs)}`);
    printLine('RUN "copy" TO COPY YOUR RESULT.');
}

// ---------- sharing ----------
function resultText() {
    return [
        `TERMINALGAME ${puzzleDate}`,
        `WRITES: ${writes} / PAR: ${parValue}`,
        `TIME: ${formatTime(finalMs)}`,
        location.host
    ].filter(Boolean).join("\n");
}

function copyResult() {
    const text = resultText();
    const done = () => printLine("RESULT COPIED. PASTE IT ANYWHERE.");

    const fallback = () => {
        const box = document.createElement("textarea");
        box.value = text;
        box.style.position = "fixed";
        box.style.opacity = "0";
        document.body.appendChild(box);
        box.select();

        let ok = false;
        try { ok = document.execCommand("copy"); } catch (e) {}
        box.remove();
        input.focus();

        if (ok) done();
        else printLine("COPY FAILED. YOUR BROWSER BLOCKED IT.");
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
    } else {
        fallback();
    }
}

updateTable();

function runcommand(raw) {
    const parts = raw.trim().toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = (parts[1] || "").toUpperCase();

    if (phase === 3) {
        if (cmd === "copy") copyResult();
        else printLine('PUZZLE COMPLETE. RUN "copy" TO SHARE YOUR RESULT.');
        return;
    }

    if (cmd === "write") {
        if (!doWrite(arg)) printLine("INVALID COORDINATE. TRY: WRITE A1 (A-D, 1-4).");
    } else if (cmd === "undo") {
        undo();
    } else if (cmd === "reset") {
        resetBoard();
        printLine("BOARD RESET.");
    } else if (cmd === "copy") {
        printLine("NOTHING TO COPY YET. SOLVE THE PUZZLE FIRST.");
    } else {
        printLine('UNKNOWN COMMAND. RUN "help" FOR HELP.');
    }
}

function change_bg_color(r, g, b) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(Number(v))));
    const root = document.documentElement;

    root.style.setProperty("--bg-color-red", clamp(r));
    root.style.setProperty("--bg-color-green", clamp(g));
    root.style.setProperty("--bg-color-blue", clamp(b));
}

button.onclick = function() {
    let barrier = "-----------------------------------";

    const raw = input.value.trim();
    let handled = false;

    if (raw === "") {
        return;
    }
    texthistory.push(raw);
    historyPos = texthistory.length;
    const colorPattern = /^\([^,]+,\s*[^,]+,\s*[^,]+\)$/;

    function isNumeric(val) {
        return !isNaN(parseFloat(val)) && isFinite(val);
    }

    if (colorPattern.test(raw)) {
        const [red, green, blue] = raw
            .replace(/[()]/g, "")
            .split(",")
            .map(item => item.trim());

        if (
            isNumeric(red) &&
            isNumeric(green) &&
            isNumeric(blue)
        ) if (typeof change_bg_color === "function") {
            change_bg_color(red, green, blue);
        }

        handled = true;
    }

    if (raw.toLowerCase() === "help") {
        iscommand = true;
        handled = true;

        printLine(raw);
        printLine(barrier);
        printLine("WHEN YOU WRITE TO A COORDINATE, EVERYTHING AROUND IT IN A PLUS SIGN CYCLES TOO.");
        printLine("GREEN>YELLOW>RED>GREEN");
        printLine("");
        printLine("TO CHANGE BACKGROUND COLOR, RUN: '(R, G, B).'");
        printLine("TO BEGIN, PRESS Y");
        printLine("FOR A LIST OF EXTENSIVE COMMANDS, RUN CMDS");
    }

    if (raw.toLowerCase() === "y") {
        iscommand = true;
        handled = true;
        printLine(raw);

        if (phase === 1) {
            startGame();
            printLine(barrier);
            printLine("MEMORY CORRUPTED. RETURN ALL SYMBOLS TO GREEN TO FIX IT.");
            printLine("");
            printLine("WHEN YOU WRITE TO A COORDINATE, EVERYTHING AROUND IT IN A PLUS SIGN CHANGES TOO.");
            printLine("GREEN>YELLOW>RED>GREEN");
            printLine("");
            printLine("GAME STARTED, TRY: WRITE A1");
        } else if (phase === 2) {
            printLine("GAME ALREADY STARTED. RUN reset TO RESTART THE BOARD.");
        } else {
            printLine("ALREADY SOLVED. COME BACK TOMORROW.");
        }
    }

    if (raw.toLowerCase() === "n" && phase === 1) {
        iscommand = true;
        printLine(raw);
        printLine("RUN 'help' FOR COMMAND HELP. BEGIN? Y/N");
    }
    if (raw.toLowerCase() === "cmds"){
        iscommand =true;
        handled=true;
        printLine(raw);
        printLine(barrier);
        printLine("ONCE THE GAME BEGINS, YOU WILL BE ABLE TO RUN:");
        printLine("WRITE A1-D4 TO WRITE TO A COORDINATE.");
        printLine("RESET TO RESET THE BOARD AND YOUR MOVE | UNDO TO UNDO .");
        printLine("COPY TO COPY YOUR RESULT AFTER YOU SOLVE IT.");
        printLine(barrier);
        printLine("(R, G, B) TO CHANGE BACKGROUND COLOR | HELP FOR HELP | CMDS FOR THIS PAGE.");
        printLine("BEGIN? Y/N");
    }

    if (iscommand === false) {
        printLine(raw);

        if (!handled) {
            if (phase === 1) {
                printLine('PRESS Y TO BEGIN. RUN "help" FOR HELP.');
            } else {
                runcommand(raw);
            }
        }
    }

    input.value = "";
    iscommand = false;
};
