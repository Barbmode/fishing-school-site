// Loaded into a server process with `node --import`, this sets the process's
// clock to FAKE_NOW (an ISO date and time) and lets it run on from there. The
// browser tests use it to see the built site as it will be on a later day.
const fakeNow = process.env.FAKE_NOW;
if (!fakeNow || Number.isNaN(Date.parse(fakeNow))) {
  throw new Error(`FAKE_NOW must be a date and time, not ${String(fakeNow)}`);
}

const RealDate = Date;
const shift = RealDate.parse(fakeNow) - RealDate.now();
const now = () => RealDate.now() + shift;

globalThis.Date = new Proxy(RealDate, {
  construct: (target, args, newTarget) =>
    Reflect.construct(target, args.length === 0 ? [now()] : args, newTarget),
  apply: () => new RealDate(now()).toString(),
  get: (target, property, receiver) =>
    property === "now" ? now : Reflect.get(target, property, receiver),
});

// Next.js times its cached pages with performance.timeOrigin, not Date.
const timeOrigin = performance.timeOrigin + shift;
Object.defineProperty(performance, "timeOrigin", { get: () => timeOrigin });
