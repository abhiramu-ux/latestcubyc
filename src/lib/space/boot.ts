/** The preloader plays once per browser session; sign-in clears the flag so it plays again. */
export const BOOT_KEY = "cubyc-boot";

export function shouldBoot(storage: Pick<Storage, "getItem"> | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(BOOT_KEY) === null;
  } catch {
    return false;
  }
}
