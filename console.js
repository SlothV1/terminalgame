
let input = document.getElementById("input");
let button = document.getElementById("button");

let iscommand = false;
let phase = 1;
let writes = 0;

let history = [];
let texthistory =[];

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
  
    return result;
  }


  function dailyscramble(result) {

    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            grid[row][col] = 0;
        }
    }


    result = String(result).padStart(12, "0");


    console.log(result);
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
        //input.value = last_input;
        if (texthistory[0] ){
            input.value = texthistory.pop();
        } else {return;}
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


// function updateCell(row, col) {
//     const table = document.querySelector("table");

//     const cell = table.rows[row + 1].cells[col + 1];

//     if (cell) {
//         const value = grid[row][col];

//         cell.innerHTML =
//             `[<span class="blk blk${value}">${GLYPHS[value]}</span>]`;
//     }
// }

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

function changeCell(row, col) {
    grid[row][col] = (grid[row][col] + 1) % 3;

    updateCell(row, col, true);
}

function updateTable() {
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            updateCell(row, col);
        }
    }
}


// function changeCell(row, col) {
//     grid[row][col] = (grid[row][col] + 1) % 3;

//     updateCell(row, col);
// }

function checkifsolved(){
    let check = 0;
    for (i=0; i<4; i++){
        for (h=0; h<4; h++){
                check+=grid[i][h];
                if(i==3 && h==3 && check ==0){
                    phase = 3;
                    printLine("MEMORY REPAIRED.");
                    printLine(`WRITES: ${writes}`);
                    printLine("PAR: 6")
                }
            }
        }
    }


function gamecommand(arg) {
    const match = arg.match(/^([A-D])([1-4])$/);

    if (!match) {
        printLine("INVALID COORDINATE. TRY A1-D4.");
        return;
    }
    const col = letters.indexOf(match[1]);
    const row = Number(match[2]) - 1;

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
            changeCell(cellRow, cellCol);
        }
    }
    checkifsolved();
}

updateTable();

function runcommand(raw) {
    if (phase>1){
        const parts = raw.trim().toUpperCase().split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts[1] || "";

        if (cmd === "write") {
            writes +=1;
            let writecount = document.getElementById("writes");
            writecount.textContent = "WRITES: " +writes;
            history.push(arg);
            gamecommand(arg);
        }

        if (cmd === "undo") {
            writes -=1;
            if (writes<0){
                writes=0;
            }
            let writecount = document.getElementById("writes");
            writecount.textContent = "WRITES: " +writes;
            let lastinstruction = history.pop();
            gamecommand(lastinstruction);
            gamecommand(lastinstruction);
            return;
        }

        if (cmd === "reset") {
        writes = 0;
        let writecount = document.getElementById("writes");
        writecount.textContent = "WRITES: " +writes;
        dailyscramble(getDailyCode());
    }
    }
}

button.onclick = function() {
    let barrier = "-----------------------------------"
    //last_input = input.value;
    texthistory.push(input.value);

    const raw = input.value.trim();
    let handled = false;

    if (raw === "") {
        return;
    }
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

        document.getElementById(9).textContent = "\u00A0";
        document.getElementById(8).textContent = "help";
        document.getElementById(7).textContent = barrier
        document.getElementById(6).textContent = "\u00A0";
        document.getElementById(5).textContent = "TO CHANGE BACKGROUND COLOR, RUN: '(R, G, B).'";
        document.getElementById(4).textContent = "TO BEGIN, PRESS Y";
        document.getElementById(3).textContent = "FOR A LIST OF EXTENSIVE COMMANDS, RUN CMDS";
        document.getElementById(2).textContent = "\u00A0";
        document.getElementById(1).textContent = "\u00A0";
    }

    if (raw.toLowerCase() === "y"){
        dailyscramble(getDailyCode());
        iscommand=true;
        phase = 2;
        handled = true;
        printLine(raw);
        printLine(barrier)
        printLine("MEMORY CORRUPTED. RETURN ALL SYMBOLS TO GREEN TO FIX IT.")
        printLine("");
        printLine("GREEN>YELLOW>RED>GREEN");
        printLine("");
        printLine("GAME STARTED, TRY: WRITE A1");
    } 
    if (raw.toLowerCase() === "n"){
        iscommand=true;
        printLine(raw);
        printLine("RUN 'help' FOR COMMAND HELP. BEGIN? Y/N");
    }  
    if (raw.toLowerCase() === "cmds"){
        iscommand =true;
        handled=true;
        printLine(raw);
        printLine(barrier)
        printLine("ONCE THE GAME BEGINS, YOU WILL BE ABLE TO RUN:");
        printLine("");
        printLine("WRITE A1-D4 TO WRITE TO A COORDINATE.");
        printLine("RESET TO RESET THE BOARD AND YOUR MOVE | UNDO TO UNDO .");
        printLine(barrier)
        printLine("(R, G, B) TO CHANGE BACKGROUND COLOR | HELP FOR HELP | CMDS FOR THIS PAGE.")
        printLine("BEGIN? Y/N");
    }

    if (iscommand === false) {
        printLine(raw);

        if (!handled) {
            if(phase =2){
                input.value = "";
                runcommand(raw);
            }
        }
    }

    input.value = "";
    iscommand = false;
};


