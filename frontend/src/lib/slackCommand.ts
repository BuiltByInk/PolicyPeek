// What /slack/ says about the /policypeek command. The command itself is
// POST /v2/slack/command in the backend (backend/src/v2/slackCommand.ts).

/**
 * False until the Slack app is registered and SLACK_SIGNING_SECRET is set on the live Worker
 * (the endpoint answers 503 without it). While it is false
 * the page says "Coming soon" and offers nothing to install.
 */
export const SLACK_APP_RELEASED = false;
export const COMMAND_SOURCE = "https://github.com/BuiltByInk/PolicyPeek/blob/main/backend/src/v2/slackCommand.ts";
export const COMMAND_PATH = "/v2/slack/command";

export const COMMANDS = [
  { code: "/policypeek openai.com", text: "Checks the free consumer plan." },
  { code: "/policypeek claude.com api", text: "Checks one plan: free, paid, business or api." },
  { code: "/policypeek openai.com business share", text: "Posts the answer to the channel. Without share, only you see it." },
  { code: "/policypeek help", text: "Lists the options." },
];
