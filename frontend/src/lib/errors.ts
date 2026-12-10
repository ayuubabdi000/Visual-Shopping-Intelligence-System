// Turns any failure into a friendly, consistent message for the UI.

import { ApiError } from "@/lib/api";

export type UiError = {
  title: string;
  message: string;
  /** Technical detail for the demo operator, shown behind a disclosure */
  technical?: string;
  /** Whether "Try again" makes sense (server-side or connection problems). */
  retryable: boolean;
  /** The server or catalog may be down: re-check health before retrying. */
  checkServer?: boolean;
  /** The problem is the chosen file itself (wrong type, too large, unreadable) */
  fileProblem?: boolean;
};

export const MESSAGES = {
  wrongType: "Please use a JPG or PNG photo.",
  corrupt: "We couldn't open this photo. It may be damaged; try saving it again or use another photo.",
  tooLarge: "This photo is over 10 MB. Try a smaller copy or a screenshot of the item.",
};

/** Thrown when our own timeout aborts the request. */
export class TimeoutError extends Error {
  constructor() {
    super("timeout");
    this.name = "TimeoutError";
  }
}

export function invalidFileError(message: string, fileName?: string, keptPrevious?: boolean): UiError {
  const lead = fileName ? `${fileName}: ${message}` : message;
  return {
    title: "We can't use this file",
    message: keptPrevious ? `${lead} Your previous photo is still selected.` : lead,
    retryable: false,
    fileProblem: true,
  };
}

export function toUiError(error: unknown): UiError {
  if (error instanceof TimeoutError) {
    return {
      title: "This is taking too long",
      message: "We couldn't finish your search. Please try again in a moment.",
      retryable: true,
      checkServer: true,
    };
  }

  if (!(error instanceof ApiError)) {
    return {
      title: "Something went wrong",
      message: "Your search didn't finish. Please try again, or try a different photo.",
      technical: error instanceof Error ? error.message : undefined,
      retryable: true,
    };
  }

  const detail = error.message;

  switch (error.status) {
    case 0:
      return {
        title: "Search isn't available right now",
        message: "We're having trouble connecting. We'll keep trying automatically.",
        technical: detail,
        retryable: true,
        checkServer: true,
      };

    case 400:
      if (/unsupported file type/i.test(detail)) return invalidFileError(MESSAGES.wrongType);
      if (/not a valid image|corrupt/i.test(detail)) return invalidFileError(MESSAGES.corrupt);
      return { ...invalidFileError("We couldn't use this photo. Please try a different one."), technical: detail };

    case 413:
      return invalidFileError(MESSAGES.tooLarge);

    case 422:
      return {
        title: "Something went wrong",
        message: "This is a problem on our side, not with your photo. Please try again.",
        technical: detail,
        retryable: true,
      };

    case 503:
      return {
        title: "Search isn't available right now",
        message: "Our catalog is temporarily unavailable. We'll keep trying automatically.",
        technical: detail,
        retryable: true,
        checkServer: true,
      };

    default:
      return {
        title: "Something went wrong",
        message: "We couldn't complete your search. Please try again, or try a different photo.",
        technical: `HTTP ${error.status}: ${detail}`,
        retryable: true,
      };
  }
}
