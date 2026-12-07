# n8n-nodes-testingbot

This is an n8n community node for [TestingBot](https://testingbot.com), a cloud of real browsers and real iOS and Android devices for automated and manual testing.

Use it to work with your test results, builds, uploaded apps, screenshots and tunnels from an n8n workflow, and to start a workflow whenever a test finishes.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Trigger](#trigger)
- [Example workflows](#example-workflows)
- [Compatibility](#compatibility)
- [Resources](#resources)
- [Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install `n8n-nodes-testingbot`.

## Credentials

The node authenticates with your TestingBot API key and API secret.

1. Sign in to TestingBot and open [your account settings](https://testingbot.com/members/user/edit). Your API key and API secret are listed there.
2. In n8n, create a new **TestingBot API** credential and paste the key and the secret.
3. Save. n8n checks the credential against `GET https://api.testingbot.com/v1/user`.

If the check fails with a 401 even though the key and secret are right, confirm your email address first: TestingBot does not accept API calls for an unconfirmed account.

The trigger node creates webhooks, which needs the **Manage integrations** permission on your TestingBot team. Service accounts do not have it.

## Operations

| Resource | Operations |
|---|---|
| **Test** | Get, Get Many, Update, Stop, Delete |
| **Build** | Get Many, Get Tests, Delete |
| **Browser** | Get Many (filter by browser name, platform, platform name, device type, version range) |
| **Device** | Get Many, Get Available (filter by platform) |
| **Storage (App)** | Upload (binary file or URL), Get, Get Many, Delete |
| **Screenshot** | Create, Get, Get Many |
| **Tunnel** | Get Many, Delete |

Notes:

- **Test** IDs can be the numeric test ID or the WebDriver session ID your test framework reports.
- **Test > Update** is the usual way to mark a test as passed or failed from a workflow. You can also set the name, status message, build, groups, extra data and whether the test is public.
- **Build** IDs can be the numeric build ID or the build identifier your tests send as the `build` capability, including identifiers with slashes.
- **Get Many** operations have **Return All** and **Limit**. Test lists have a **Simplify** option (on by default) that leaves out logs, thumbnails and the rendered step list.
- **Storage > Upload** takes a binary file from an earlier node (for example an HTTP Request node that downloads your build) or a public URL. The result contains the `tb://` app URL to use as the `app` capability in your Appium tests.
- **Screenshot > Create** starts the screenshots and returns a batch ID right away. Use a Wait node and **Screenshot > Get** to collect the images, or set a callback URL.
- Starting a tunnel needs the TestingBot tunnel binary, so the node can only list and close tunnels.

The **TestingBot** node can be used as a tool by n8n's AI Agent.

## Trigger

The **TestingBot Trigger** node starts a workflow when a test finishes on TestingBot.

Options:

- **Failed Tests Only**: only trigger for failed tests.
- **Grid**: All, Virtual (browsers, simulators and emulators) or Real Devices.
- **Name Filter**: only trigger for tests whose name matches a pattern, for example `checkout*`. Tests without a name are matched on their build.

When you activate the workflow, the trigger creates a webhook in your TestingBot account, and deleting or deactivating the workflow removes it again. While you listen for a test event in the editor, a second, temporary webhook exists for the test URL.

**TestingBot allows at most 5 webhooks per team.** If you already have 5 (see the [Integrations page](https://testingbot.com/members/integrations/webhooks)), activation fails with "You can have at most 5 webhooks. Delete one first."

Every delivery is signed. The trigger checks the `X-TestingBot-Signature` header (HMAC-SHA256 over the timestamp and the raw body, with the signing secret TestingBot returned when the webhook was created) and rejects deliveries with a wrong signature or a timestamp more than 5 minutes off.

TestingBot can only deliver to a public `http(s)` address. If your n8n runs on localhost or a private network, set `WEBHOOK_URL` to a public URL that reaches it.

The output is the TestingBot webhook payload, for example:

```json
{
  "id": "f3e57e1a-sample-test-id",
  "name": "Sample login test",
  "status": "FAILED",
  "browser_name": "googlechrome",
  "browser_version": "126",
  "browser_display_name": "Chrome 126",
  "device_name": "",
  "platform": "Windows 11",
  "duration_sec": 42,
  "build": "build-1234",
  "tags": ["smoke", "regression"],
  "errors": [],
  "creation_time": "2026-06-11T09:00:00Z",
  "completion_time": "2026-06-11T09:00:42Z",
  "user_id": 12345,
  "team_id": 12345
}
```

## Example workflows

The [`examples`](examples) folder has workflows you can import into n8n (**Workflows > Import from File**). Select your TestingBot credential on each TestingBot node after importing.

- [`mark-test-passed.json`](examples/mark-test-passed.json): gets the latest test in a build and marks it as passed.
- [`upload-app.json`](examples/upload-app.json): downloads an APK with the HTTP Request node and uploads it to TestingBot, returning its `tb://` URL.
- [`trigger-on-failed-test.json`](examples/trigger-on-failed-test.json): starts when a test fails. Replace the No Operation node with Slack, email or your issue tracker.

## Compatibility

Built and tested with n8n 3.4.5 and `n8n-workflow` 3.4. The package has no runtime dependencies.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [TestingBot REST API documentation](https://testingbot.com/support/api)
- [TestingBot webhooks](https://testingbot.com/support/api#webhooks)

## Version history

See [CHANGELOG.md](CHANGELOG.md).
