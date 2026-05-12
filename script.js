
const difficultyEl = document.getElementById('difficulty');
const boardEl = document.getElementById('board');
const turnEl = document.getElementById('turn');
const statusEl = document.getElementById('status');
const whiteTimerEl = document.getElementById('whiteTimer');
const blackTimerEl = document.getElementById('blackTimer');

let whiteTime = 600;
let blackTime = 600;

let timerInterval;


const gameOverBox = document.getElementById('gameOverBox');
const gameOverText = document.getElementById('gameOverText');

difficultyEl.addEventListener('change', ()=>{

gameOverBox.classList.remove('show');

resetGame();

});

function showGameOver(text){

gameOverText.textContent = text;

gameOverBox.classList.add('show');

clearInterval(timerInterval);

}

let currentTurn = 'w';
let selectedPiece = null;
let validMoves = [];

let whiteKingMoved = false;
let blackKingMoved = false;

let rookMoved = {
wKingRook:false,
wQueenRook:false,
bKingRook:false,
bQueenRook:false
};

const pieces = {
wp:'https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg',
wr:'https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg',
wn:'https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg',
wb:'https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg',
wq:'https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg',
wk:'https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg',

bp:'https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg',
br:'https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg',
bn:'https://upload.wikimedia.org/wikipedia/commons/e/ef/Chess_ndt45.svg',
bb:'https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg',
bq:'https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg',
bk:'https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg'
};

let board = [
['br','bn','bb','bq','bk','bb','bn','br'],
['bp','bp','bp','bp','bp','bp','bp','bp'],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['wp','wp','wp','wp','wp','wp','wp','wp'],
['wr','wn','wb','wq','wk','wb','wn','wr']
];

function formatTime(sec){

let min = Math.floor(sec/60);
let s = sec%60;

return `${String(min).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function updateTimerDisplay(){

whiteTimerEl.textContent = 'White : ' + formatTime(whiteTime);
blackTimerEl.textContent = 'Black : ' + formatTime(blackTime);

whiteTimerEl.classList.remove('timer-active');
blackTimerEl.classList.remove('timer-active');

if(currentTurn==='w'){
whiteTimerEl.classList.add('timer-active');
}else{
blackTimerEl.classList.add('timer-active');
}

}

function startTimer(){

clearInterval(timerInterval);

timerInterval = setInterval(()=>{

if(currentTurn==='w'){

whiteTime--;

if(whiteTime<=0){

whiteTime=0;
updateTimerDisplay();

showGameOver('BLACK WIN BY TIME!');
clearInterval(timerInterval);

return;
}

}else{

blackTime--;

if(blackTime<=0){

blackTime=0;
updateTimerDisplay();

showGameOver('WHITE WIN BY TIME!');
clearInterval(timerInterval);

return;
}

}

updateTimerDisplay();

},1000);

}

function resetGame(){

board = [
['br','bn','bb','bq','bk','bb','bn','br'],
['bp','bp','bp','bp','bp','bp','bp','bp'],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['wp','wp','wp','wp','wp','wp','wp','wp'],
['wr','wn','wb','wq','wk','wb','wn','wr']
];

currentTurn='w';
selectedPiece=null;
validMoves=[];

turnEl.textContent='Turn : White';

statusEl.textContent='';

gameOverBox.classList.remove('show');

whiteTime = 600;
blackTime = 600;

updateTimerDisplay();
startTimer();
renderBoard();

}

function renderBoard(){

boardEl.innerHTML='';

for(let r=0;r<8;r++){
for(let c=0;c<8;c++){

const cell=document.createElement('div');
cell.className='cell '+((r+c)%2?'black':'white');

const piece=board[r][c];

if(piece){
const img=document.createElement('img');
img.src=pieces[piece];
img.className='piece';
cell.appendChild(img);
}

if(selectedPiece && selectedPiece.r===r && selectedPiece.c===c){
cell.classList.add('selected');
}

if(isValidMove(r,c)){
cell.classList.add('move');
}

cell.addEventListener('click', ()=>handleClick(r,c));

boardEl.appendChild(cell);
}
}
}

function handleClick(r,c){

if(currentTurn==='b') return;

const piece=board[r][c];

if(selectedPiece){

if(isValidMove(r,c)){

makeMove(selectedPiece.r,selectedPiece.c,r,c);

selectedPiece=null;
validMoves=[];

switchTurn();
renderBoard();
return;
}
}

if(piece && piece[0]===currentTurn){
selectedPiece={r,c};
validMoves=getLegalMoves(piece,r,c);
renderBoard();
}
else{
selectedPiece=null;
validMoves=[];
renderBoard();
}
}

function switchTurn(){

currentTurn = currentTurn==='w' ? 'b' : 'w';

turnEl.textContent =
`Turn : ${currentTurn==='w' ? 'White' : 'Black'}`;

statusEl.textContent='';

if(isCheck(currentTurn)){
statusEl.textContent='CHECK!';
}

if(isCheckmate(currentTurn)){

showGameOver(
(currentTurn==='w'
? 'CHECKMATE! BLACK WIN!'
: 'CHECKMATE! WHITE WIN!')
);

return;
}

updateTimerDisplay();

if(currentTurn==='b'){
setTimeout(computerMove,300);
}

}

function isValidMove(r,c){
return validMoves.some(m=>m.r===r && m.c===c);
}

function makeMove(fr,fc,tr,tc){

let piece=board[fr][fc];
let target=board[tr][tc];


board[tr][tc]=piece;
board[fr][fc]='';

// pawn promotion
if(piece==='wp' && tr===0) board[tr][tc]='wq';
if(piece==='bp' && tr===7) board[tr][tc]='bq';

// king tracking
if(piece==='wk') whiteKingMoved=true;
if(piece==='bk') blackKingMoved=true;

}

function getLegalMoves(piece,r,c){

let moves=getMovesRaw(piece,r,c);

let legal=[];

for(let m of moves){

let backupTo=board[m.r][m.c];
let backupFrom=board[r][c];

board[m.r][m.c]=piece;
board[r][c]='';

let safe=!isCheck(piece[0]);

board[r][c]=backupFrom;
board[m.r][m.c]=backupTo;

if(safe) legal.push(m);
}

return legal;
}

function isCheck(color){

let king = (color==='w')?'wk':'bk';
let kr=-1,kc=-1;

// cari king
for(let r=0;r<8;r++){
for(let c=0;c<8;c++){
if(board[r][c]===king){
kr=r; kc=c;
}
}
}

if(kr===-1) return false;

// cek semua attack tanpa recursion getLegalMoves
for(let r=0;r<8;r++){
for(let c=0;c<8;c++){

let p=board[r][c];
if(!p || p[0]===color) continue;

// pakai getMovesRaw (OK) tapi tidak trigger legal filter
let moves=getMovesRaw(p,r,c);

if(moves.some(m=>m.r===kr && m.c===kc)){
return true;
}

}
}

return false;
}

function isCheckmate(color){
if(!isCheck(color)) return false;

for(let r=0;r<8;r++){
for(let c=0;c<8;c++){
let p=board[r][c];
if(p && p[0]===color){
if(getLegalMoves(p,r,c).length>0) return false;
}
}
}

return true;
}

/* ===== PIECE MOVES (punyamu, hanya ubah format return jadi {r,c}) ===== */

function pawnMoves(p,r,c){

let m=[];

let dir = p[0]==='w' ? -1 : 1;
let start = p[0]==='w' ? 6 : 1;

// maju 1
if(
r+dir >=0 &&
r+dir <8 &&
board[r+dir][c]===''
){

m.push({r:r+dir,c:c});

// maju 2
if(
r===start &&
board[r+dir*2][c]===''
){
m.push({r:r+dir*2,c:c});
}

}

// makan diagonal
for(let dc of [-1,1]){

let nr=r+dir;
let nc=c+dc;

if(
nr>=0 && nr<8 &&
nc>=0 && nc<8 &&
board[nr][nc]!=='' &&
board[nr][nc][0]!==p[0]
){
m.push({r:nr,c:nc});
}

}

return m;
}

function rookMoves(p,r,c){
return slide(p,r,c,[[1,0],[-1,0],[0,1],[0,-1]]);
}

function bishopMoves(p,r,c){
return slide(p,r,c,[[1,1],[1,-1],[-1,1],[-1,-1]]);
}

function queenMoves(p,r,c){
return slide(p,r,c,[
[1,0],[-1,0],[0,1],[0,-1],
[1,1],[1,-1],[-1,1],[-1,-1]
]);
}

function knightMoves(p,r,c){

let d=[
[2,1],[2,-1],[-2,1],[-2,-1],
[1,2],[1,-2],[-1,2],[-1,-2]
];

let m=[];

for(let [dr,dc] of d){

let nr=r+dr;
let nc=c+dc;

if(
nr>=0 && nr<8 &&
nc>=0 && nc<8
){

if(
board[nr][nc]==='' ||
board[nr][nc][0]!==p[0]
){
m.push({r:nr,c:nc});
}

}

}

return m;
}

function slide(p,r,c,dirs){

let m=[];

for(let [dr,dc] of dirs){

let nr=r+dr;
let nc=c+dc;

while(
nr>=0 && nr<8 &&
nc>=0 && nc<8
){

if(board[nr][nc]===''){

m.push({r:nr,c:nc});

}else{

if(board[nr][nc][0]!==p[0]){
m.push({r:nr,c:nc});
}

break;
}

nr+=dr;
nc+=dc;

}

}

return m;
}

/* ===== SIMPLE AI ===== */

function computerMove(){

let moves=[];

for(let r=0;r<8;r++){
for(let c=0;c<8;c++){

let p=board[r][c];

if(p && p[0]==='b'){

let legal=getLegalMoves(p,r,c);

for(let m of legal){

moves.push({
fr:r,
fc:c,
tr:m.r,
tc:m.c,
piece:p,
captured:board[m.r][m.c]
});

}

}

}
}

if(moves.length===0){

if(isCheck('b')){

showGameOver('CHECKMATE! WHITE WIN!');

}else{

showGameOver('STALEMATE!');

}

return;
}

const level = difficultyEl.value;

let move;

if(level==='easy'){
move = randomMove(moves);
}

else if(level==='medium'){
move = mediumMove(moves);
}

else if(level==='hard'){
move = hardMove(moves);
}

else if(level==='master'){
move = masterMove(moves);
}

makeMove(
move.fr,
move.fc,
move.tr,
move.tc
);

currentTurn='w';
turnEl.textContent='Turn : White';
statusEl.textContent='';

if(isCheck('w')){
statusEl.textContent='CHECK!';
}

let hasMove=false;

for(let r=0;r<8;r++){
for(let c=0;c<8;c++){

let p=board[r][c];

if(p && p[0]==='w'){

if(getLegalMoves(p,r,c).length>0){
hasMove=true;
}

}

}
}

if(!hasMove){

if(isCheck('w')){

showGameOver('CHECKMATE! BLACK WIN!');

}else{

showGameOver('STALEMATE!');

}

return;
}

if(isCheckmate('w')){

showGameOver('CHECKMATE! BLACK WIN!');

return;
}


renderBoard();
}

function getMovesRaw(piece,r,c){
switch(piece[1]){
case 'p': return pawnMoves(piece,r,c);
case 'r': return rookMoves(piece,r,c);
case 'n': return knightMoves(piece,r,c);
case 'b': return bishopMoves(piece,r,c);
case 'q': return queenMoves(piece,r,c);
case 'k': return kingMoves(piece,r,c);
}
return [];
}

function getMoves(piece,r,c){
return getMovesRaw(piece,r,c);
}

function kingMoves(p,r,c){

let m=[];

for(let dr=-1; dr<=1; dr++){
for(let dc=-1; dc<=1; dc++){

if(dr===0 && dc===0) continue;

let nr=r+dr;
let nc=c+dc;

if(
nr>=0 && nr<8 &&
nc>=0 && nc<8
){

// kosong atau musuh
if(
board[nr][nc]==='' ||
board[nr][nc][0]!==p[0]
){

m.push({r:nr,c:nc});

}

}

}
}

return m;
}

function randomMove(moves){
return moves[Math.floor(Math.random()*moves.length)];
}

function mediumMove(moves){

let captureMoves = moves.filter(m=>m.captured!=='');

if(captureMoves.length){
return randomMove(captureMoves);
}

return randomMove(moves);
}

function hardMove(moves){

let bestScore=-9999;
let bestMove=moves[0];

for(let move of moves){

let score = evaluateMove(move);

if(score>bestScore){
bestScore=score;
bestMove=move;
}

}

return bestMove;
}

function masterMove(moves){

let bestScore=-999999;
let bestMove=moves[0];

for(let move of moves){

let score = evaluateMove(move);

// bonus attack center
if(
(move.tr===3 || move.tr===4) &&
(move.tc===3 || move.tc===4)
){
score+=2;
}

// bonus queen protection
if(move.piece==='bq') score+=1;

// bonus check attack
let backupTo=board[move.tr][move.tc];
let backupFrom=board[move.fr][move.fc];

board[move.tr][move.tc]=move.piece;
board[move.fr][move.fc]='';

if(isCheck('w')) score+=8;

board[move.fr][move.fc]=backupFrom;
board[move.tr][move.tc]=backupTo;

if(score>bestScore){
bestScore=score;
bestMove=move;
}

}

return bestMove;
}

function evaluateMove(move){

let values={
p:1,
n:3,
b:3,
r:5,
q:9,
k:100
};

let score=0;

if(move.captured!==''){
score += values[move.captured[1]] || 0;
}

// maju lebih agresif
score += (7 - move.tr) * 0.1;

return score;
}

renderBoard();
updateTimerDisplay();
startTimer();
