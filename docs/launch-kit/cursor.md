# Cursor

## Directory entry

The community directory (cursor.directory) takes a public GitHub repository and looks for `plugin.json` and `mcp.json`.
Both are in `cursor-plugin/`. They are not at the root of this repository, so the form may not find them. If it doesn't,
put the two files in a small public repository and submit that.

**Name:** PolicyPeek

**Description:** What AI vendors' published policies say about training on your data, with quotes and sources.

**Longer text:** use the description in `mcp-directories.md`.

## Install link

```
cursor://anysphere.cursor-deeplink/mcp/install?name=policypeek&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBwb2xpY3lwZWVrL21jcCJdfQ%3D%3D
```

It holds this configuration, base64 encoded:

```json
{"command": "npx", "args": ["-y", "@policypeek/mcp"]}
```

Some users have reported these links failing in certain Cursor versions. Click it once in a current version before you
publish it, and always show the manual setup next to it:

```json
{
  "mcpServers": {
    "policypeek": {
      "command": "npx",
      "args": [
        "-y",
        "@policypeek/mcp"
      ]
    }
  }
}
```

It goes in `.cursor/mcp.json` in a project, or `~/.cursor/mcp.json` for every project.
