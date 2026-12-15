import os from "os";

/**
 * Hostinger Node.js uygulamalarında HOME, site klasörüne (…/domains/<alan-adı>)
 * ayarlanır; os.homedir() bu yüzden gerçek kullanıcı ev klasörünü vermez.
 * Yedekler ve scriptler gerçek ev klasöründe (/home/<kullanıcı>) durur.
 */
export function userHome(): string {
  try {
    const h = os.userInfo().homedir;
    if (h) return h;
  } catch {}
  const cwd = process.cwd().replace(/\\/g, "/");
  const i = cwd.indexOf("/domains/");
  if (i > 0) return cwd.slice(0, i);
  return os.homedir();
}
