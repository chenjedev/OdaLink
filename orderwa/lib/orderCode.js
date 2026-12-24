const CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function orderCode(id) {
  let n = (Number(id) * 7919 + 12345) % (31 ** 4);
  let code = "";
  for (let i = 0; i < 4; i++) {
    code = CHARS[n % 31] + code;
    n = Math.floor(n / 31);
  }
  return code;
}
