/** An error whose message is safe and useful to show to the person. Anything else becomes a plain 500. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const notFound = (what = "That") => new ApiError(404, "not_found", `${what} couldn't be found.`);
export const notAllowed = (message = "You don't have permission to do that.") => new ApiError(403, "not_allowed", message);
export const conflict = (code: string, message: string) => new ApiError(409, code, message);
export const invalid = (message: string) => new ApiError(400, "bad_request", message);
