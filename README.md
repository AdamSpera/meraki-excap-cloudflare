# Meraki Captive Portal with Cloudflare

A Meraki click-through splash page that you set up in one file and host for free on Cloudflare Workers.

For a working example with a logo and a background image, see the [live site](https://meraki-excap-cloudflare-example.adamspera.workers.dev/) and the [repo behind it](https://github.com/AdamSpera/meraki-excap-cloudflare-example).

[![published](https://static.production.devnetcloud.com/codeexchange/assets/images/devnet-published.svg)](https://developer.cisco.com/codeexchange/github/repo/AdamSpera/meraki-excap-cloudflare)

## Deploy with an Agent

Copy and paste prompt this into your agent:

````text
Deploy the Meraki splash page from https://github.com/AdamSpera/meraki-excap-cloudflare to my Cloudflare account. Clone the repo and read its README. Ask me for the details the page needs, and keep the defaults for anything I skip. If I want something the settings can't do, make it my own page as the README describes. Deploy with `npx wrangler login` and `npx wrangler deploy`, and install Node.js first if it is missing. If a command fails, fix the cause and try once more. If it fails again, stop and show me the error. When the page is live, give me its URL and the Meraki settings from the README, filled in with that URL.
````

## Deploying Manually

**Step 1:** Click the following button, and complete the setup steps. *(optionally bind a custom domain)*

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/AdamSpera/meraki-excap-cloudflare)

**Step 2:** Clone this repository with the `git clone https://github.com/AdamSpera/meraki-excap-cloudflare` command.

**Step 3:** Edit `config.yaml` in your clone and commit. **Each commit redeploys the page.**

## Set up Meraki

In the Meraki dashboard, set the SSID's splash page to Click-through, set the custom splash URL to the page's address, and add that host to the walled garden.

We recommend a custom domain, such as `guest-wifi.example.com`, so guests see your name in place of `workers.dev`. The domain must be on your Cloudflare account. Add it in the Worker's Domains tab in Cloudflare, then use it as the custom splash URL and in the walled garden.

## config.yaml

| Setting | Use |
|---|---|
| `name` | Your organization's name |
| `title` | The page heading, such as `Guest Wi-Fi` |
| `logo` | (Optional) A URL, or a path such as `public/logo.png` |
| `color` | The color for buttons, links, and the checkbox, in quotes, such as `"#1d4ed8"` |
| `background` | (Optional) A URL, or a path such as `public/background.jpg` |
| `terms` | The terms of use link. A URL, or a path such as `public/terms.html` |
| `privacy` | The privacy link. A URL, or a path |

Put your own files in `public/`. Guests can load them before they connect. A file on another site loads only if its host is in the walled garden.

## Make It Your Own!

Edit `src/index.html` and `src/meraki.js` however you like. While the page keeps its `uses config.yaml` line, the build fills in the values from `config.yaml`. Delete that line, and the build copies the page as is and ignores `config.yaml`.
