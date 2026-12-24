/** Hidden from people and assistive technology; tempting to bots. */
export const Honeypot = ({ token }: { token: string }) => (
  <>
    <input type="hidden" name="formToken" value={token} />
    <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  </>
);
