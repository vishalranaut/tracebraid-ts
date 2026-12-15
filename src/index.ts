export type Task = { id: string; duration: number; needs: string[] };
export type Input = { tasks: Task[] };

/** Earliest schedule and latest feasible finish times under unlimited parallelism. */
export function solve({ tasks }: Input) {
  if (!Array.isArray(tasks) || tasks.length > 100000)
    throw Error("Invalid array of tasks");
  const index = new Map(tasks.map((t, i) => [t.id, i]));
  if (index.size !== tasks.length) throw Error("Repeated task id");
  const followers: number[][] = tasks.map(() => []);
  const degree = tasks.map((t, i) => {
    if (
      typeof t.id !== "string" ||
      !t.id.trim() ||
      !Number.isSafeInteger(t.duration) ||
      t.duration < 0 ||
      !Array.isArray(t.needs)
    )
      throw Error("Invalid task");
    if (new Set(t.needs).size !== t.needs.length)
      throw Error("Repeated dependency");
    for (const name of t.needs) {
      const parent = index.get(name);
      if (parent === undefined) throw Error("Unknown prerequisite " + name);
      followers[parent].push(i);
    }
    return t.needs.length;
  });
  const order = tasks.map((_, i) => i).filter((i) => degree[i] === 0);
  const start = tasks.map(() => 0);
  const finish = tasks.map(() => 0);
  const prev = tasks.map(() => -1);
  let last = -1;
  // Queue each task exactly once, after its final predecessor contributes.
  for (let pos = 0; pos < order.length; pos++) {
    const i = order[pos];
    finish[i] = start[i] + tasks[i].duration;
    if (!Number.isSafeInteger(finish[i])) throw Error("Duration overflow");
    if (last === -1 || finish[i] >= finish[last]) last = i;
    for (const j of followers[i]) {
      if (prev[j] === -1 || start[j] < finish[i]) {
        start[j] = finish[i];
        prev[j] = i;
      }
      if (--degree[j] === 0) order.push(j);
    }
  }
  if (order.length !== tasks.length) throw Error("Dependency cycle");
  const duration = last < 0 ? 0 : finish[last];
  const deadline = tasks.map(() => duration);
  for (let p = order.length - 1; p >= 0; p--) {
    const i = order[p];
    for (const j of followers[i]) {
      deadline[i] = Math.min(deadline[i], deadline[j] - tasks[j].duration);
    }
  }
  const path: string[] = [];
  for (let i = last; i >= 0; i = prev[i]) path.push(tasks[i].id);
  return {
    duration,
    path: path.reverse(),
    timing: tasks.map(({ id }, i) => ({
      id,
      start: start[i],
      finish: finish[i],
      slack: deadline[i] - finish[i],
    })),
  };
}
