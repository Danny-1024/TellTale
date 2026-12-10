// 调用者限定同一机构、来源与查询范围。每条测评已按原课次的词义和词序对齐。
export type StudyRow = {
  subject: string;
  mode: 'personal' | 'standard';
  role: 'lead' | 'partner';
  order: 'first' | 'second' | 'none';
  pre?: string | undefined;
  post?: string | undefined;
  delayed?: string | undefined;
  reason?: string | undefined;
  due: boolean;
  days?: number | undefined;
};

export type ActivityRow = {
  activityId: string;
  sessionId: string;
  owner: string;
  start: number;
  end: number;
  subjects: string[];
  // 已经现场核对并扣除了无编号人员跨组移动的重复部分。
  anonymous: number;
  stories: number;
  works: number;
  early: boolean;
  observations: string[];
};

function ratio(numerator: number, denominator: number) {
  return { numerator, denominator, rate: denominator ? numerator / denominator : null };
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function score(value?: string) {
  return value && /^[01]{5}$/.test(value) ? value.split('1').length - 1 : null;
}

function isDue(row: StudyRow) {
  return row.due && (row.days === undefined || (Number.isFinite(row.days) && row.days >= 1));
}

function gains(rows: StudyRow[], stage: 'post' | 'delayed') {
  const bySubject = new Map<string, number[]>();
  const changes: number[] = [];
  const intervals: number[] = [];
  for (const row of rows) {
    if (stage === 'delayed' && !isDue(row)) continue;
    const before = score(row.pre),
      after = score(row[stage]);
    if (before === null || after === null) continue;
    const change = after - before;
    changes.push(change);
    const sample = bySubject.get(row.subject) ?? [];
    sample.push(change);
    bySubject.set(row.subject, sample);
    if (stage === 'delayed' && row.days !== undefined) intervals.push(row.days);
  }
  return {
    pairs: changes.length,
    people: bySubject.size,
    mean: average(changes),
    perPerson: average([...bySubject.values()].map((values) => average(values)!)),
    positive: changes.filter((x) => x > 0).length,
    meanDays: average(intervals),
  };
}

function completion(rows: StudyRow[], stage: 'pre' | 'post' | 'delayed') {
  let complete = 0,
    assisted = 0,
    missing = 0,
    expected = 0;
  for (const row of rows) {
    if (stage === 'delayed' && !isDue(row)) continue;
    expected++;
    const answers = row[stage];
    if (score(answers) !== null) complete++;
    if (answers?.includes('a')) assisted++;
    if (!answers || !/^[01a]{5}$/.test(answers)) missing++;
  }
  return { complete, expected, assisted, missing };
}

function learning(rows: StudyRow[]) {
  let retained = 0,
    acquired = 0;
  // 一张原课纸卡只能填写一个原因。按卡计数，不能把它重复归给每个缺测阶段。
  const reasonCounts = new Map(
    ['缺席', '拒答', '辅助', '设备故障', '其他', '未记录'].map((reason) => [reason, 0]),
  );
  for (const row of rows) {
    const { pre, post, delayed } = row;
    if (score(pre) === null || score(post) === null || (isDue(row) && score(delayed) === null)) {
      const reason = row.reason && reasonCounts.has(row.reason) ? row.reason : '未记录';
      reasonCounts.set(reason, reasonCounts.get(reason)! + 1);
    }
    if (
      !isDue(row) ||
      !pre ||
      !post ||
      !delayed ||
      ![pre, post, delayed].every((s) => /^[01am]{5}$/.test(s))
    )
      continue;
    // 保持率按有效词项计算；其他词缺测时仍保留这一词项。阶段总分则要求五词全部独立作答。
    for (let i = 0; i < 5; i++) {
      if (pre[i] === '0' && post[i] === '1' && (delayed[i] === '0' || delayed[i] === '1')) {
        acquired++;
        if (delayed[i] === '1') retained++;
      }
    }
  }
  return {
    samples: rows.length,
    subjects: new Set(rows.map((r) => r.subject)).size,
    immediate: gains(rows, 'post'),
    delayed: gains(rows, 'delayed'),
    retention: ratio(retained, acquired),
    reasons: [...reasonCounts]
      .map(([label, count]) => ({ label, count }))
      .filter((item) => item.count > 0),
    completion: {
      pre: completion(rows, 'pre'),
      post: completion(rows, 'post'),
      delayed: completion(rows, 'delayed'),
    },
  };
}

function serviceMs(intervals: [number, number][]) {
  let until = -Infinity,
    total = 0;
  for (const [start, end] of intervals.sort((a, b) => a[0] - b[0])) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    total += Math.max(0, end - Math.max(start, until));
    until = Math.max(until, end);
  }
  return total;
}

export function analyze(rows: ActivityRow[], studies: StudyRow[]) {
  // 每个课次只接受最后一条已核实的快照。
  const sessions = [...new Map(rows.map((row) => [row.sessionId, row])).values()];
  const attendance = new Map<string, Set<string>>();
  const shifts = new Map<string, [number, number][]>();
  let anonymous = 0,
    stories = 0,
    works = 0,
    early = 0;
  for (const session of sessions) {
    for (const subject of session.subjects) {
      const activities = attendance.get(subject) ?? new Set<string>();
      activities.add(session.activityId);
      attendance.set(subject, activities);
    }
    const times = shifts.get(session.owner) ?? [];
    times.push([session.start, session.end]);
    shifts.set(session.owner, times);
    anonymous += session.anonymous;
    stories += session.stories;
    works += session.works;
    if (session.early) early++;
  }
  const repeaters = [...attendance.values()].filter((set) => set.size >= 2).length;
  const numbered = [...attendance.values()].reduce((total, set) => total + set.size, 0);
  const observations = ['主动讲述', '主动跟读', '参与游戏', '愿意再来'].map((label, i) => {
    const count = (answer: string) =>
      sessions.filter((row) => row.observations[i] === answer).length;
    const yes = count('yes'),
      valid = yes + count('no'),
      declined = count('declined');
    return { label, ...ratio(yes, valid), declined, unknown: sessions.length - valid - declined };
  });
  const groups = (
    [
      ['普通课', 'mode', 'standard'],
      ['个人故事课', 'mode', 'personal'],
      ['主讲', 'role', 'lead'],
      ['协作', 'role', 'partner'],
      ['先上', 'order', 'first'],
      ['后上', 'order', 'second'],
      ['未设次序', 'order', 'none'],
    ] as const
  ).map(([label, key, value]) => ({
    label,
    ...learning(studies.filter((row) => row[key] === value)),
  }));
  return {
    activities: new Set(sessions.map((r) => r.activityId)).size,
    sessions: sessions.length,
    participants: attendance.size,
    visits: numbered + anonymous,
    anonymous,
    repeaters,
    repeatRate: ratio(repeaters, attendance.size).rate,
    volunteers: shifts.size,
    serviceMinutes: [...shifts.values()].reduce((sum, times) => sum + serviceMs(times), 0) / 60000,
    stories,
    works,
    early,
    observations,
    learning: learning(studies),
    groups,
  };
}

export type Analysis = ReturnType<typeof analyze>;
