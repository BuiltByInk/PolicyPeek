// What /slack/ says about the /policypeek command. The command itself is
// POST /v2/slack/command in the backend (pull request #203).

/**
 * False until the Slack app is registered and the endpoint is live. While it is false
 * the page says "Coming soon" and offers nothing to install.
 */
export const SLACK_APP_RELEASED = false;
export const COMMAND_PR = "https://github.com/BuiltByInk/PolicyPeek/pull/203";
export const COMMAND_PATH = "/v2/slack/command";

export const COMMANDS = [
  { code: "/policypeek openai.com", text: "Checks the free consumer plan." },
  { code: "/policypeek claude.com api", text: "Checks one plan: free, paid, business or api." },
  { code: "/policypeek openai.com business share", text: "Posts the answer to the channel. Without share, only you see it." },
  { code: "/policypeek help", text: "Lists the options." },
];
