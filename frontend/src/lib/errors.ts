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
  wrongType: "Only JPG, JPEG and PNG images are allowed.",
  corrupt: "This file isn't a readable image. It may be damaged; try exporting it again.",
  tooLarge: "This image is over 10 MB. Try a smaller copy or a screenshot of the item.",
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
    title: "That file can't be searched",
    message: keptPrevious ? `${lead} Your previous photo is still selected.` : lead,
    retryable: false,
    fileProblem: true,
  };
}

export function toUiError(error: unknown): UiError {
  if (error instanceof TimeoutError) {
    return {
      title: "The search took too long",
      message: "No answer after 60 seconds. The server may still be starting up; try again in a moment.",
      retryable: true,
      checkServer: true,
    };
  }

  if (!(error instanceof ApiError)) {
    return {
      title: "Something went wrong",
      message: "The search didn't finish. Try again; if it keeps failing, try a different photo.",
      technical: error instanceof Error ? error.message : undefined,
      retryable: true,
    };
  }

  const detail = error.message;

  switch (error.status) {
    case 0:
      return {
        title: "Search is offline",
        message: "The search service isn't responding. We'll keep checking automatically.",
        technical: detail,
        retryable: true,
        checkServer: true,
      };

    case 400:
      if (/unsupported file type/i.test(detail)) return invalidFileError(MESSAGES.wrongType);
      if (/not a valid image|corrupt/i.test(detail)) return invalidFileError(MESSAGES.corrupt);
      return { ...invalidFileError("The server couldn't use this image. Try a different photo."), technical: detail };

    case 413:
      return invalidFileError(MESSAGES.tooLarge);

    case 422:
      return {
        title: "The search request was rejected",
        message: "This is a problem on our side, not with your photo. Try again.",
        technical: detail,
        retryable: true,
      };

    case 503:
      return {
        title: "The catalog isn't loaded",
        message: "Search can't run until the product catalog is available. We'll keep checking.",
        technical: detail,
        retryable: true,
        checkServer: true,
      };

    default:
      return {
        title: "The search failed",
        message: "The server hit a problem while searching. Try again; if it keeps failing, try a different photo.",
        technical: `HTTP ${error.status}: ${detail}`,
        retryable: true,
      };
  }
}
