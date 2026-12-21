// On/off switch for the falling snow (remembered between visits).
const subs = new Set<() => void>();
let on = true;
try {
  on = localStorage.getItem("snow") !== "0";
} catch {
  /* storage unavailable */
}
export const snowOn = () => on;
export const subscribeSnow = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};
export function setSnow(v: boolean) {
  on = v;
  try {
    localStorage.setItem("snow", v ? "1" : "0");
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}
