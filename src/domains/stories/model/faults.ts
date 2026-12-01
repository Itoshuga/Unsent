export type StoryError =
  | "unavailable"
  | "not_found"
  | "conflict"
  | "invalid"
  | "referenced"
  | "limit"
  | "command_reused"
  | "player_protected"
  | "media_pending";
export class StoryFault extends Error {
  constructor(readonly code: StoryError) {
    super(code);
    this.name = "StoryFault";
  }
}
