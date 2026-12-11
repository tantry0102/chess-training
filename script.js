const $ = id => document.getElementById(id);
const difficultyEl = $('difficulty'), boardEl = $('board'),
statusEl = $('status'),
gameOverBox = $('gameOverBox'), gameOverText = $('gameOverText'), promoBox = $('promoBox'),
menuBox = $('menuBox'), historyBox = $('historyBox'), historyList = $('historyList'),
levelNote = $('levelNote'), undoBtn = $('btnUndo');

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

const VAL = {p:100, n:320, b:330, r:500, q:900, k:0};
const ROOK = [[1,0],[-1,0],[0,1],[0,-1]];
const BISH = [[1,1],[1,-1],[-1,1],[-1,-1]];
const KING = ROOK.concat(BISH);
const KNIGHT = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];

const opp = c => c === 'w' ? 'b' : 'w';
const on = (r,c) => r>=0 && r<8 && c>=0 && c<8;

let board, currentTurn, selected, legalSel, castle, ep, half, lastMove,
gameOver, history, moveCount, whiteTime, blackTime, timerInterval,
gameId = 0, prevLevel = difficultyEl.value, snaps = [], moveLog = [], level = difficultyEl.value, me = 'w', ai = 'b', playerId = '', chosen = 'w', sessionToken = '', matchId = 0, savedMatch = -1;

/* ================= GAME STATE ================= */

function initBoard(){
return [
['br','bn','bb','bq','bk','bb','bn','br'],
['bp','bp','bp','bp','bp','bp','bp','bp'],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['','','','','','','',''],
['wp','wp','wp','wp','wp','wp','wp','wp'],
['wr','wn','wb','wq','wk','wb','wn','wr']
];
}

function resetGame(skipAsk){
gameId++; matchId++;
board = initBoard();
currentTurn = 'w';
selected = null; legalSel = [];
castle = {wK:true, wQ:true, bK:true, bQ:true};
ep = null; half = 0; lastMove = null;
gameOver = false; moveCount = 0;
whiteTime = 600; blackTime = 600;
history = {};
history[posKey()] = 1;
snaps = []; moveLog = [];
level = difficultyEl.value; // level dikunci selama game berjalan

hideGameOver();
promoBox.classList.remove('show');
menuBox.classList.remove('show');
historyBox.classList.remove('show');
statusEl.textContent = '';
levelNote.textContent = 'Level ' + difficultyEl.selectedOptions[0].text;

updateTurnUI();
renderBoard();
renderHistory();
beginCountdown(skipAsk === true);
}

function beginCountdown(skipAsk){
clearInterval(timerInterval);
const id = gameId, el = $('countdown'), steps = ['3','2','1','Start!'];
el.innerHTML = '';
el.classList.remove('show'); // lapisan redup hitung mundur baru dipasang setelah Start, supaya popup tidak ketumpuk 2 lapis gelap
const lvl = difficultyEl.selectedOptions[0].text;
const go = () => { if(id === gameId){ el.classList.add('show'); tick(); } };
if(skipAsk) setTimeout(go);
else askConfirm('Ready to play?', `You play ${me === 'w' ? 'White' : 'Black'} · Level ${lvl}`, 'Start',
go,
() => { if(id === gameId) leaveGame(false); }
);
let i = 0;
const tick = () => {
if(id !== gameId) return; // game diulang / keluar: biarkan yang baru yang mengurus
if(i >= steps.length){
el.classList.remove('show');
startTimer();
if(currentTurn === ai) scheduleAI();
return;
}
el.innerHTML = `<span class="${i === 3 ? 'go' : ''}">${steps[i]}</span>`;
i++;
setTimeout(tick, i === 4 ? 700 : 800);
};
}

function posKey(){
return board.map(r => r.map(x => x || '-').join('')).join('/') +
currentTurn + Object.values(castle).map(Number).join('') +
(ep ? ep.r + '' + ep.c : '');
}

/* ================= TIMER ================= */

function formatTime(sec){
return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
}

function updateTimerDisplay(){
const tm = c => c === 'w' ? whiteTime : blackTime;
$('topTime').textContent = formatTime(tm(ai));
$('botTime').textContent = formatTime(tm(me));
$('topTimer').classList.toggle('timer-active', !gameOver && currentTurn === ai);
$('botTimer').classList.toggle('timer-active', !gameOver && currentTurn === me);
undoBtn.disabled = gameOver || !snaps.length || whiteTime <= 0 || blackTime <= 0 || currentTurn !== me;
$('btnHistory').disabled = gameOver; // setelah game selesai hanya Restart & Menu yang aktif
}

function startTimer(){
clearInterval(timerInterval);
timerInterval = setInterval(()=>{
if(gameOver || confirmCb) return; // timer berhenti selama popup konfirmasi tampil

if(currentTurn === 'w'){
if(--whiteTime <= 0){ whiteTime = 0; endGame('BLACK WIN BY TIME!', 'b'); return; }
}else{
if(--blackTime <= 0){ blackTime = 0; endGame('WHITE WIN BY TIME!', 'w'); return; }
}
updateTimerDisplay();
}, 1000);
}

function updateTurnUI(){
updateTimerDisplay();
}

function endGame(text, winner){
gameOver = true;
clearInterval(timerInterval);
updateTimerDisplay();
saveResult(text, winner);
if(winner === me){
gameOverText.innerHTML = `<div class="win-wrap"><svg class="wcrown" aria-hidden="true"><use href="#i-crown"/></svg><div class="wbig">YOU WIN!</div><div class="wsub">${text}</div></div>`;
gameOverBox.classList.add('show','win');
launchConfetti();
}else{
gameOverText.textContent = text;
gameOverBox.classList.add('show');
}
}

/* ---- konfeti ---- */
const confettiCv = $('confetti'), cctx = confettiCv.getContext('2d');
let confettiRAF = 0, parts = [];

function stopConfetti(){
cancelAnimationFrame(confettiRAF);
confettiRAF = 0; parts = [];
cctx.clearRect(0, 0, confettiCv.width, confettiCv.height);
}

function hideGameOver(){
gameOverBox.classList.remove('show','win');
$('saveNote')?.remove();
stopConfetti();
}

function launchConfetti(){
stopConfetti();
if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
const W = confettiCv.width = innerWidth, H = confettiCv.height = innerHeight;
const colors = ['#f9e2a0','#e9c46a','#22d3ee','#4ade80','#ffffff','#fb7185','#60a5fa'];
const burst = (x, y, n, ang, spread, speed) => {
for(let i=0;i<n;i++){
const a = ang + (Math.random()-.5)*spread, v = speed*(.5 + Math.random()*.7);
parts.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, w:6+Math.random()*6, h:4+Math.random()*6,
rot:Math.random()*6, vr:(Math.random()-.5)*.4, c:colors[Math.random()*colors.length | 0], life:0});
}
};
burst(0, H, 90, -Math.PI/3, .8, 20);        // meriam kiri bawah
burst(W, H, 90, -Math.PI*2/3, .8, 20);      // meriam kanan bawah
let t = 0, nextWave = 30, last = performance.now();
const step = now => {
const dt = Math.min(2, (now - last)/16.7); last = now; t += dt;
if(t >= nextWave && t < 150){ nextWave += 30; burst(Math.random()*W, -10, 40, Math.PI/2, 1.2, 4); }
cctx.clearRect(0, 0, W, H);
parts = parts.filter(p => p.y < H+30 && p.life < 400);
for(const p of parts){
p.vy += .25*dt; p.vx *= .99; p.x += p.vx*dt; p.y += p.vy*dt; p.rot += p.vr*dt; p.life += dt;
cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
cctx.fillStyle = p.c; cctx.fillRect(-p.w/2, -p.h/2, p.w, p.h); cctx.restore();
}
if(parts.length || t < 150) confettiRAF = requestAnimationFrame(step); else stopConfetti();
};
confettiRAF = requestAnimationFrame(step);
}

/* ================= ATTACK / CHECK ================= */

function ray(r,c,dr,dc){
r += dr; c += dc;
while(on(r,c)){
if(board[r][c]) return board[r][c];
r += dr; c += dc;
}
return '';
}

function attacked(r,c,by){
const pr = by === 'w' ? r+1 : r-1;
for(const dc of [-1,1]){
if(on(pr,c+dc) && board[pr][c+dc] === by+'p') return true;
}
for(const [dr,dc] of KNIGHT){
if(on(r+dr,c+dc) && board[r+dr][c+dc] === by+'n') return true;
}
for(const [dr,dc] of KING){
if(on(r+dr,c+dc) && board[r+dr][c+dc] === by+'k') return true;
}
for(const [dr,dc] of ROOK){
const p = ray(r,c,dr,dc);
if(p === by+'r' || p === by+'q') return true;
}
for(const [dr,dc] of BISH){
const p = ray(r,c,dr,dc);
if(p === by+'b' || p === by+'q') return true;
}
return false;
}

function findKing(color){
for(let r=0;r<8;r++)
for(let c=0;c<8;c++)
if(board[r][c] === color+'k') return [r,c];
return null;
}

function inCheck(color){
const k = findKing(color);
return k ? attacked(k[0], k[1], opp(color)) : false;
}

/* ================= MOVE GENERATION ================= */

function pseudo(r,c){
const p = board[r][c], col = p[0], t = p[1], out = [];
const add = (tr,tc,x={}) => out.push({fr:r, fc:c, tr, tc, piece:p, cap:board[tr][tc], ...x});

if(t === 'p'){
const d = col === 'w' ? -1 : 1;
const start = col === 'w' ? 6 : 1;
const last = col === 'w' ? 0 : 7;
const push = (tr,tc,x={}) => {
if(tr === last) for(const q of 'qrbn') add(tr,tc,{...x, promo:q});
else add(tr,tc,x);
};

if(!board[r+d][c]){
push(r+d,c);
if(r === start && !board[r+2*d][c]) add(r+2*d,c);
}
for(const dc of [-1,1]){
const x = c+dc;
if(x<0 || x>7) continue;
const tg = board[r+d][x];
if(tg && tg[0] !== col) push(r+d,x);
else if(!tg && ep && ep.r === r+d && ep.c === x) add(r+d,x,{ep:true, cap:board[r][x]});
}
}
else if(t === 'n' || t === 'k'){
for(const [dr,dc] of (t === 'n' ? KNIGHT : KING)){
const nr = r+dr, nc = c+dc;
if(on(nr,nc) && (!board[nr][nc] || board[nr][nc][0] !== col)) add(nr,nc);
}

if(t === 'k'){
const br = col === 'w' ? 7 : 0, o = opp(col);
if(r === br && c === 4 && !attacked(br,4,o)){
if(castle[col+'K'] && board[br][7] === col+'r' && !board[br][5] && !board[br][6] && !attacked(br,5,o))
add(br,6,{castle:true});
if(castle[col+'Q'] && board[br][0] === col+'r' && !board[br][1] && !board[br][2] && !board[br][3] && !attacked(br,3,o))
add(br,2,{castle:true});
}
}
}
else{
const dirs = t === 'r' ? ROOK : t === 'b' ? BISH : KING;
for(const [dr,dc] of dirs){
let nr = r+dr, nc = c+dc;
while(on(nr,nc)){
if(!board[nr][nc]) add(nr,nc);
else{
if(board[nr][nc][0] !== col) add(nr,nc);
break;
}
nr += dr; nc += dc;
}
}
}

return out;
}

function make(m){
const u = {m, castle:{...castle}, ep, half};
const p = m.piece;

board[m.tr][m.tc] = m.promo ? p[0] + m.promo : p;
board[m.fr][m.fc] = '';

if(m.ep) board[m.fr][m.tc] = '';

if(m.castle){
const r = m.tr;
if(m.tc === 6){ board[r][5] = board[r][7]; board[r][7] = ''; }
else { board[r][3] = board[r][0]; board[r][0] = ''; }
}

if(p[1] === 'k') castle[p[0]+'K'] = castle[p[0]+'Q'] = false;
for(const [rr,cc,k] of [[7,0,'wQ'],[7,7,'wK'],[0,0,'bQ'],[0,7,'bK']]){
if((m.fr===rr && m.fc===cc) || (m.tr===rr && m.tc===cc)) castle[k] = false;
}

ep = (p[1] === 'p' && Math.abs(m.tr - m.fr) === 2) ? {r:(m.fr+m.tr)/2, c:m.fc} : null;
half = (p[1] === 'p' || m.cap) ? 0 : half + 1;

return u;
}

function unmake(u){
const m = u.m;

board[m.fr][m.fc] = m.piece;
if(m.ep){
board[m.tr][m.tc] = '';
board[m.fr][m.tc] = m.cap;
}else{
board[m.tr][m.tc] = m.cap;
}

if(m.castle){
const r = m.tr;
if(m.tc === 6){ board[r][7] = board[r][5]; board[r][5] = ''; }
else { board[r][0] = board[r][3]; board[r][3] = ''; }
}

castle = u.castle; ep = u.ep; half = u.half;
}

function legal(r,c){
const col = board[r][c][0];
return pseudo(r,c).filter(m => {
const u = make(m);
const ok = !inCheck(col);
unmake(u);
return ok;
});
}

function allLegal(col, ai=false){
const out = [];
for(let r=0;r<8;r++)
for(let c=0;c<8;c++)
if(board[r][c] && board[r][c][0] === col){
for(const m of legal(r,c)){
if(ai && m.promo && m.promo !== 'q') continue;
out.push(m);
}
}
return out;
}

/* ================= GAME FLOW ================= */

function insufficient(){
const rest = board.flat().filter(x => x && x[1] !== 'k');
return rest.length === 0 || (rest.length === 1 && 'nb'.includes(rest[0][1]));
}

function snapshot(){
return {
board: board.map(r => r.slice()), turn: currentTurn, castle: {...castle}, ep, half,
lastMove, history: {...history}, moveCount, log: moveLog.length
};
}

function sanOf(m){
const t = m.piece[1], file = x => 'abcdefgh'[x], sq = (r,c) => file(c) + (8-r);
if(m.castle) return m.tc === 6 ? 'O-O' : 'O-O-O';
if(t === 'p'){
return (m.cap ? file(m.fc) + 'x' : '') + sq(m.tr,m.tc) + (m.promo ? '=' + m.promo.toUpperCase() : '');
}
let s = t.toUpperCase();
const others = allLegal(m.piece[0]).filter(o => o.piece === m.piece && o.tr === m.tr && o.tc === m.tc && !(o.fr === m.fr && o.fc === m.fc));
if(others.length){
if(!others.some(o => o.fc === m.fc)) s += file(m.fc);
else if(!others.some(o => o.fr === m.fr)) s += (8-m.fr);
else s += file(m.fc) + (8-m.fr);
}
return s + (m.cap ? 'x' : '') + sq(m.tr,m.tc);
}

function renderHistory(){
if(!moveLog.length){ historyList.innerHTML = '<div class="empty">No moves yet</div>'; return; }
let h = '';
for(let i=0;i<moveLog.length;i+=2){
h += `<div class="mv"><span class="n">${i/2+1}.</span><span>${moveLog[i]}</span><span>${moveLog[i+1] || ''}</span></div>`;
}
historyList.innerHTML = h;
historyList.scrollTop = historyList.scrollHeight;
}

function undoMove(){
if(undoBtn.disabled || promoBox.classList.contains('show')) return;
let i = snaps.length - 1;
while(i >= 0 && snaps[i].turn !== me) i--;
if(i < 0) return;
const s = snaps[i];
snaps.length = i;

gameId++; // batalkan langkah AI yang tertunda
board = s.board.map(r => r.slice());
currentTurn = s.turn; castle = {...s.castle}; ep = s.ep; half = s.half;
lastMove = s.lastMove; history = {...s.history}; moveCount = s.moveCount;
moveLog.length = s.log;
selected = null; legalSel = []; gameOver = false;

hideGameOver();
statusEl.textContent = inCheck(currentTurn) ? 'CHECK!' : '';
updateTurnUI();
renderBoard();
renderHistory();
startTimer();
}

function playMove(m){
snaps.push(snapshot());
let san = sanOf(m);
make(m);
lastMove = m;
moveCount++;
currentTurn = opp(currentTurn);
selected = null; legalSel = [];

if(inCheck(currentTurn)) san += allLegal(currentTurn).length ? '+' : '#';
moveLog.push(san);
renderHistory();

const k = posKey();
history[k] = (history[k] || 0) + 1;

updateTurnUI();
renderBoard();
checkEnd(k);

if(!gameOver && currentTurn === ai) scheduleAI();
}

function checkEnd(k){
const chk = inCheck(currentTurn);
statusEl.textContent = chk ? 'CHECK!' : '';

if(allLegal(currentTurn).length === 0){
return endGame(chk
? `CHECKMATE! ${currentTurn === 'w' ? 'BLACK' : 'WHITE'} WIN!`
: 'STALEMATE!', chk ? opp(currentTurn) : null);
}
if(half >= 100) return endGame('DRAW (50-MOVE RULE)');
if(history[k] >= 3) return endGame('DRAW (REPETITION)');
if(insufficient()) return endGame('DRAW (INSUFFICIENT MATERIAL)');
}

/* ================= UI ================= */

function renderBoard(){
boardEl.innerHTML = '';
const ck = inCheck(currentTurn) ? findKing(currentTurn) : null;

for(let i=0;i<64;i++){
const r = me === 'w' ? i >> 3 : 7 - (i >> 3), c = me === 'w' ? i & 7 : 7 - (i & 7);
const cell = document.createElement('div');
cell.className = 'cell ' + ((r+c)%2 ? 'black' : 'white');

const piece = board[r][c];
if(piece){
const img = document.createElement('img');
img.src = pieces[piece];
img.className = 'piece';
cell.appendChild(img);
}

if(lastMove && ((lastMove.fr===r && lastMove.fc===c) || (lastMove.tr===r && lastMove.tc===c))) cell.classList.add('last');
if(ck && ck[0]===r && ck[1]===c) cell.classList.add('incheck');
if(selected && selected.r===r && selected.c===c) cell.classList.add('selected');
if(legalSel.some(m => m.tr===r && m.tc===c)) cell.classList.add('move');

cell.addEventListener('click', () => handleClick(r,c));
boardEl.appendChild(cell);
}
}

function handleClick(r,c){
if(gameOver || currentTurn !== me || promoBox.classList.contains('show')) return;

if(selected){
const cands = legalSel.filter(m => m.tr===r && m.tc===c);
if(cands.length){
if(cands[0].promo) return askPromo(cands);
return playMove(cands[0]);
}
}

const p = board[r][c];
if(p && p[0] === me){
selected = {r,c};
legalSel = legal(r,c);
}else{
selected = null; legalSel = [];
}
renderBoard();
}

function askPromo(cands){
promoBox.innerHTML = '';
for(const q of 'qrbn'){
const img = document.createElement('img');
img.src = pieces[me+q];
img.onclick = () => {
promoBox.classList.remove('show');
playMove(cands.find(m => m.promo === q));
};
promoBox.appendChild(img);
}
promoBox.classList.add('show');
}

/* popup konfirmasi (pengganti confirm bawaan browser) */
let confirmCb = null;
function askConfirm(title, text, yesLabel, onYes, onNo){
$('confirmTitle').textContent = title;
$('confirmText').textContent = text;
$('confirmYes').textContent = yesLabel;
confirmCb = {yes:onYes, no:onNo};
$('confirmBox').classList.add('show');
}
function closeConfirm(ok){
const cb = confirmCb; confirmCb = null;
$('confirmBox').classList.remove('show');
const f = cb && (ok ? cb.yes : cb.no);
if(f) f();
}

/* ================= AI ================= */

const orderScore = m => (m.cap ? VAL[m.cap[1]]*10 - VAL[m.piece[1]] : 0) + (m.promo === 'q' ? 800 : 0);

function evalBoard(color){
let s = 0;
for(let r=0;r<8;r++){
for(let c=0;c<8;c++){
const p = board[r][c];
if(!p) continue;

const t = p[1], w = p[0] === 'w';
const cen = 4 - Math.max(Math.abs(r-3.5), Math.abs(c-3.5));
let v = VAL[t];

if(t === 'p') v += (w ? 6-r : r-1)*10 + cen*4;
else if(t === 'n') v += cen*12;
else if(t === 'b') v += cen*6;
else if(t === 'q') v += cen*2;
else if(t === 'k' && r === (w ? 7 : 0) && (c < 3 || c > 5)) v += 30;

s += w ? v : -v;
}
}
return color === 'w' ? s : -s;
}

function search(d, alpha, beta, col){
if(d === 0) return evalBoard(col);

const ms = allLegal(col, true);
if(!ms.length) return inCheck(col) ? -100000 - d : 0;

ms.sort((a,b) => orderScore(b) - orderScore(a));

for(const m of ms){
const u = make(m);
const s = -search(d-1, -beta, -alpha, opp(col));
unmake(u);

if(s >= beta) return s;
if(s > alpha) alpha = s;
}
return alpha;
}

function chooseMove(){
const moves = allLegal(ai, true);
if(!moves.length) return null;

const lv = level;
if(lv === 'easy') return moves[Math.floor(Math.random()*moves.length)];

const depth = {medium:1, hard:2, master:3}[lv];

moves.sort(() => Math.random() - .5);
moves.sort((a,b) => orderScore(b) - orderScore(a));

let best = moves[0], bs = -Infinity;
for(const m of moves){
const u = make(m);
let s = -search(depth-1, -Infinity, -bs, opp(ai));
unmake(u);

if(lv === 'medium') s += Math.random()*150; // medium sengaja kurang teliti
if(s > bs){ bs = s; best = m; }
}
return best;
}

function scheduleAI(){
const id = gameId;
setTimeout(() => {
if(id !== gameId || gameOver) return;
const m = chooseMove();
if(m) playMove(m);
}, 300);
}

function setLabels(){
const f = me === 'w' ? 'ABCDEFGH' : 'HGFEDCBA', r = me === 'w' ? '87654321' : '12345678';
document.querySelectorAll('.files').forEach(e => e.innerHTML = [...f].map(x => `<span>${x}</span>`).join(''));
document.querySelectorAll('.ranks').forEach(e => e.innerHTML = [...r].map(x => `<span>${x}</span>`).join(''));
}

/* ================= HALAMAN AWAL ================= */

function showStep(step){
$('loginPanel').hidden = step !== 'login';
$('setupPanel').hidden = step !== 'setup';
$('startErr').textContent = '';
}

async function doLogin(){
const id = $('uid').value.trim(), pw = $('pwd').value;
if(!id || !pw){ $('startErr').textContent = 'Please enter your name and password.'; return; }
const btn = $('btnLogin');
if(btn.disabled) return;
btn.disabled = true; btn.textContent = 'Checking…';
$('startErr').textContent = '';
try{
const r = await fetch('/api/login', {
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({name:id, password:pw})
});
const data = await r.json().catch(() => ({}));
if(!r.ok){ $('startErr').textContent = data.error || ('Login failed (error ' + r.status + ').'); return; }
playerId = data.name; sessionToken = data.token;
$('meName').textContent = data.name;
$('helloName').textContent = data.name;
$('pwd').value = '';
showStep('setup');
}catch(e){
$('startErr').textContent = 'Cannot reach server. Check your connection.';
}finally{
btn.disabled = false; btn.textContent = 'Log In';
}
}

function startGame(){
me = chosen; ai = opp(me);
$('meNote').textContent = 'Playing ' + (me === 'w' ? 'White' : 'Black');
setLabels();
$('startScreen').classList.add('hide');
difficultyEl.value = $('startLevel').value;
resetGame(true); // langsung hitung mundur, tanpa popup
}

/* ================= SIMPAN HASIL ================= */

// Hanya hasil pertama tiap game yang disimpan (undo setelah game selesai tidak mengubah catatan)
async function saveResult(text, winner){
if(!sessionToken || savedMatch === matchId) return;
savedMatch = matchId;
const note = document.createElement('div');
note.id = 'saveNote';
note.style.cssText = 'font-size:13px;color:#8fa3c4;text-align:center;';
note.textContent = 'Saving result…';
$('saveNote')?.remove();
gameOverBox.insertBefore(note, gameOverBox.querySelector('button'));
try{
const r = await fetch('/api/result', {
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({
token: sessionToken,
result: winner === me ? 'win' : winner ? 'loss' : 'draw',
reason: text,
color: me,
level,
myTimeLeft: me === 'w' ? whiteTime : blackTime,
aiTimeLeft: me === 'w' ? blackTime : whiteTime,
moves: moveCount
})
});
const data = await r.json().catch(() => ({}));
note.textContent = r.ok ? 'Result saved ✓' : (data.error || 'Could not save result.');
}catch(e){
note.textContent = 'Could not save result (no connection).';
}
}

/* ================= TOMBOL ================= */

const askRestart = () => {
if(moveCount > 0 && !gameOver) askConfirm('Restart game?', '', 'Restart', resetGame);
else resetGame();
};
$('confirmYes').onclick = () => closeConfirm(true);
$('confirmNo').onclick = () => closeConfirm(false);
$('confirmBox').addEventListener('click', e => { if(e.target === $('confirmBox')) closeConfirm(false); });
undoBtn.onclick = undoMove;
$('btnRestart').onclick = askRestart;
$('btnHistory').onclick = () => { renderHistory(); historyBox.classList.add('show'); };
$('btnMenu').onclick = () => { difficultyEl.value = level; menuBox.classList.add('show'); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.remove('show'));
document.querySelectorAll('.sheet').forEach(sh => sh.addEventListener('click', e => { if(e.target === sh && sh.id !== 'confirmBox') sh.classList.remove('show'); }));

document.querySelectorAll('.side').forEach(b => b.onclick = () => {
chosen = b.dataset.c;
document.querySelectorAll('.side').forEach(x => x.classList.toggle('on', x === b));
});
$('btnLogin').onclick = doLogin;
$('btnStart').onclick = startGame;
['uid','pwd'].forEach(id => $(id).addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); }));
$('btnLogout').onclick = () => { sessionToken = ''; playerId = ''; $('uid').value = ''; $('pwd').value = ''; showStep('login'); };
function leaveGame(clearLogin){
gameId++; gameOver = true; clearInterval(timerInterval);
$('countdown').classList.remove('show');
menuBox.classList.remove('show'); historyBox.classList.remove('show'); hideGameOver();
$('startLevel').value = difficultyEl.value;
if(clearLogin){ sessionToken = ''; playerId = ''; $('uid').value = ''; $('pwd').value = ''; showStep('login'); }
else showStep('setup');
$('startScreen').classList.remove('hide');
}
$('btnNew').onclick = () => leaveGame(false);
$('btnExit').onclick = () => leaveGame(true);

setLabels();
