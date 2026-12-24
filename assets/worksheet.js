'use strict';
// 把 LabSheets 的內容排成一頁 A4：?experiment=<id> 為學生學習單，加 &teacher=1 為教師指引。
const TEACHER_GROUPS = 12;
function sheetNode(tag, content, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const item of [content].flat()) if (item !== undefined && item !== null) node.append(item);
  return node;
}
function sheetList(tag, items, className) {
  return sheetNode(
    tag,
    items.map(text => sheetNode('li', text)),
    className
  );
}
function sheetTable({ title, head, rows }) {
  const cells = (tag, row) =>
    sheetNode(
      'tr',
      row.map((text, i) => sheetNode(i ? tag : 'th', text))
    );
  return sheetNode('table', [
    title && sheetNode('caption', title),
    cells('th', head),
    ...rows.map(r => cells('td', r))
  ]);
}
// 方格紙：每大格 10 mm、每小格 2 mm
function sheetGraph({ x, y }) {
  const NS = 'http://www.w3.org/2000/svg',
    [w, h] = [90, 60],
    svg = document.createElementNS(NS, 'svg'),
    line = (x1, y1, x2, y2, name) => {
      const q = document.createElementNS(NS, 'line');
      for (const [k, v] of Object.entries({ x1, y1, x2, y2, class: name })) q.setAttribute(k, v);
      svg.append(q);
    };
  svg.setAttribute('viewBox', `-1 -1 ${w + 2} ${h + 2}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '作圖用方格紙');
  for (let i = 0; i <= w; i += 2) line(i, 0, i, h, i % 10 ? 'minor' : 'major');
  for (let i = 0; i <= h; i += 2) line(0, i, w, i, i % 10 ? 'minor' : 'major');
  line(0, 0, 0, h, 'axis');
  line(0, h, w, h, 'axis');
  return sheetNode('figure', [sheetNode('figcaption', '縱軸：' + y + '　橫軸：' + x + '　每格代表多少自己定'), svg]);
}
function simulationLink(id, lab) {
  return 'mechanics.html#experiment=' + id + (lab ? '&lab=' + lab : '');
}
function studentSheet(id, sheet) {
  return [
    sheetNode('p', '班級＿＿＿＿　座號＿＿＿　姓名＿＿＿＿＿＿　組別＿＿＿　日期＿＿＿＿', 'who'),
    sheetNode('h1', sheet.title),
    sheetNode('p', sheet.question, 'question'),
    sheetNode('h2', '先預測（寫完再動手）'),
    sheetList('ol', sheet.predict),
    sheetNode('h2', '步驟'),
    sheetList('ol', sheet.steps),
    sheetNode('h2', '數據與作圖'),
    sheetNode('div', [sheetNode('div', sheet.tables.map(sheetTable), 'tables'), sheetGraph(sheet.graph)], 'data'),
    sheetNode('h2', '結論'),
    sheetList('ol', sheet.conclude, 'conclude')
  ];
}
function teacherSheet(id, sheet) {
  const T = sheet.teacher,
    answers = T.answers(Mechanics),
    groups = Array.from({ length: TEACHER_GROUPS }, (_, i) => i + 1),
    values = groups.map(answers.of);
  return [
    sheetNode('h1', '教師指引：' + sheet.title),
    sheetNode('p', T.match),
    sheetNode('h2', '學習目標'),
    sheetList('ul', T.goals),
    sheetNode('h2', '課前準備'),
    sheetList('ul', T.prepare),
    sheetNode('h2', '建議流程（50 分鐘）'),
    sheetNode(
      'dl',
      T.flow.flatMap(([time, text]) => [sheetNode('dt', time), sheetNode('dd', text)]),
      'flow'
    ),
    sheetNode('h2', '提問與參考回答'),
    sheetList(
      'ul',
      T.ask.map(([q, a]) => [sheetNode('strong', q), a])
    ),
    sheetNode('h2', '常見錯誤'),
    sheetList('ul', T.mistakes),
    sheetNode('h2', '參考值（第 1–' + TEACHER_GROUPS + ' 組，請勿發給學生）'),
    sheetTable({
      head: [answers.head[0], ...groups.map(String)],
      rows: answers.head.slice(1).map((name, i) => [name, ...values.map(v => v[i])])
    }),
    sheetNode('p', (answers.note || '') + T.tolerance),
    sheetNode('h2', '評量重點'),
    sheetList('ul', T.check, 'inline'),
    sheetNode('h2', '模擬的限制'),
    sheetNode('p', T.limits)
  ];
}
function renderSheet(search) {
  const query = new URLSearchParams(search),
    id = LabSheets[query.get('experiment')] ? query.get('experiment') : Object.keys(LabSheets)[0],
    teacher = query.get('teacher') === '1',
    sheet = LabSheets[id],
    page = document.getElementById('sheet'),
    pick = document.getElementById('sheetPick');
  document.title = (teacher ? '教師指引：' : '學習單：') + sheet.title;
  pick.replaceChildren(
    ...Object.entries(LabSheets).map(([key, s]) => {
      const option = sheetNode('option', s.title);
      option.value = key;
      return option;
    })
  );
  pick.value = id;
  const go = (nextId, nextTeacher) => {
    location.search = '?experiment=' + nextId + (nextTeacher ? '&teacher=1' : '');
  };
  pick.onchange = () => go(pick.value, teacher);
  const swap = document.getElementById('sheetSwap');
  swap.textContent = teacher ? '改看學生學習單' : '改看教師指引';
  swap.onclick = () => go(id, !teacher);
  document.getElementById('sheetOpen').setAttribute('href', simulationLink(id, 1));
  document.getElementById('sheetPrint').onclick = () => print();
  page.className = teacher ? 'teacher' : 'student';
  page.replaceChildren(
    ...(teacher ? teacherSheet : studentSheet)(id, sheet),
    sheetNode('p', '物理互動實驗室 · 內容採 CC BY 4.0', 'credit')
  );
}
renderSheet(location.search);
