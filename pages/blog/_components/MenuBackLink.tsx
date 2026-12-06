import { isPlainClick } from "../../../src/lib/navigation/link-click";
import { shouldStepBack } from "./back-link";

interface NavigationHistory {
  readonly navigation?: {
    readonly currentEntry: { readonly index: number } | null;
    entries(): readonly { readonly url: string | null }[];
  };
}

// The page before this one in the tab's history, read from the Navigation API
// where the browser has it. Without it the referrer stands in, but only when
// the tab has a page to go back to, since a link opened in a new tab still
// names the menu as its referrer.
function readPreviousUrl(): string | undefined {
  const { navigation } = window as Window & NavigationHistory;
  if (navigation) {
    const index = navigation.currentEntry?.index ?? 0;
    return navigation.entries()[index - 1]?.url ?? undefined;
  }
  return window.history.length > 1 ? document.referrer : undefined;
}

/**
 * The list's link back to the menu, an island so its click can run. Where
 * the menu is the page before this one, the link steps back in history, so
 * the menu returns from the back/forward cache and closes from where it opened
 * onto the blog; otherwise it loads the menu as a plain link does.
 */
export default function MenuBackLink() {
  return (
    // react-doctor-disable-next-line react-doctor/no-prevent-default
    <a
      className="blog-back"
      href="/"
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        if (!shouldStepBack(readPreviousUrl(), "/", window.location.origin))
          return;
        event.preventDefault();
        window.history.back();
      }}
    >
      ← メニュー
    </a>
  );
}
