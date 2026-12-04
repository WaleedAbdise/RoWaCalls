# ROWA Calls

A two-person web app for Waleed Abdullah and Roha Nadeem. It supports browser-to-browser voice and video, incoming calls, decline and hang-up, microphone mute, camera pause, and presence. The app does not record calls. The signaling server keeps sessions and call state in memory and does not store call history.

## Run on this computer

Install Node.js 22 or newer, then run these commands from the project folder.

```sh
npm run setup
npm start
```

Open [http://localhost:3000](http://localhost:3000). The setup command creates a separate access password for each account in the ignored `.env` file. Share only Roha’s password, privately. For a local call, open the page in two browser profiles or use one normal and one private window, then sign in as different people. Wear headphones if you test with two live microphones in the same room.

Keep the signed-in page open to receive calls and tap **Enable ringer** if shown. The caller hears a ringback tone until the call is answered or ends. On phones, keep the app in the foreground for the in-page ringtone.

For system alerts when the room is closed, install ROWA Calls from **Share → Add to Home Screen** on iOS or iPadOS 16.4 or newer. Open it from its icon, sign in, and tap **Enable call alerts**. On supported desktop and Android browsers, enable alerts directly from the room. Tap an alert to open the room and answer. Turn alerts off in the room or by signing out on that device. On the HTTPS deployment, the app uses the existing Upstash database to keep opt-in subscriptions and signing keys across restarts.

During a video call, **Fullscreen** expands the stage and **Switch views** swaps the large feed and the corner preview. Open **Filters** to choose a sticker for your camera that both people can see, or try one on your partner’s camera for your view only. Drag a sticker to position it on your screen.

Open **Call settings** before or during a call to choose Balanced, Voice focus, or Music & singing. This saves your microphone preset and screen-awake preference so they load on other devices signed into the same account. The Music preset requests less browser noise filtering and volume adjustment while keeping echo control. Where available, Voice focus requests browser voice isolation. On iPhone or iPad, use **Control Center → App Controls** during a call to choose Apple’s **Voice Isolation** or **Wide Spectrum** separately.

**Keep screen awake during calls** uses the browser’s Screen Wake Lock API for a connected call while the room is visible. **Floating video** uses system picture-in-picture when the browser exposes it for the remote video.

## Deploy for two locations

Confirm that your intended use is permitted under the [UAE TDRA's VoIP rules](https://tdra.gov.ae/en/FAQs). The app has no approved-provider integration. A network, device, or local policy can prevent a call from connecting.

Both people need the same HTTPS URL. Use one always-on Node process behind an HTTPS reverse proxy and a TURN service supporting coturn-compatible temporary credentials. A TURN relay helps connect peers when direct WebRTC traffic cannot pass between networks. It does not guarantee access on either country's networks.

### Render

1. Create a [Metered Free TURN project](https://www.metered.ca/tools/openrelay/) without adding a payment method or choosing a paid plan. Copy the app name from its `<appname>.metered.live` hostname and the credential's TURN API key. The free relay has a separate 500 MB monthly data allowance. Relayed video may exhaust it well before you hit the app's time limit.
2. Create a [free Upstash Redis database](https://upstash.com/redis) and copy its REST URL and read/write REST token. Keep the database on the Free plan without adding a payment method.
3. [Deploy the ROWA Calls Blueprint on Render](https://render.com/deploy?repo=https://github.com/WaleedAbdise/RoWaCalls). Sign in, connect GitHub, and confirm the Free service plan. If asked, grant access to `WaleedAbdise/RoWaCalls`.
4. Enter the two passwords from your local `.env`, plus `METERED_TURN_APP`, `METERED_TURN_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` in Render's private environment fields. Keep the values out of GitHub.
5. Open the Render HTTPS URL after deployment succeeds. Sign in with both accounts and verify a call from your actual devices. The free service can sleep when idle, and a wake-up or restart can require signing in again.

### Monthly cutoff

Both accounts use the same 4,500-minute monthly call allowance because every accepted call uses one minute from each account per minute elapsed. The heart displays conversation minutes once, so an hour together shows 60 minutes. Its visual milestone starts at 1,000 minutes, changes to 3,000 at 1,000 minutes, and changes to 5,000 at 3,000 minutes. The call allowance still ends at 4,500 minutes and resets at midnight UTC on the first of each month. Calls can continue until the month ends or the allowance runs out. ROWA Calls extends each call’s time reservation while it is active and returns unused reserved time when the call ends normally. A server crash or database interruption can leave reserved time counted against the allowance. Hosted calls use Redis so restarts cannot reset the counter. A local test without Redis keeps the counter in memory.

This app cutoff is independent of the provider's bandwidth allowance. Cloudflare Realtime TURN meters data transfer and its standard checkout authorizes overages. The optional Cloudflare relay settings, `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_API_TOKEN`, are for deployments that accept those billing terms.

### Self-hosted Node

1. Point a domain at your HTTPS hosting server and copy the project there securely. Run `npm run setup` there to generate production passwords, or transfer the existing passwords through a secure channel.
2. Configure your relay with time-limited shared-secret authentication. For coturn, enable `use-auth-secret` and set `static-auth-secret` to a strong private secret. Configure a valid TLS certificate for the relay hostname, allow TLS/TCP and UDP as exposed by your relay URLs, and open the relay's configured allocation port range. Use an authenticated, operational TURN relay before testing remotely.
3. Add the following settings to the server's `.env`, replacing the sample hostnames and secret. The application refuses to start with an HTTPS origin and missing TLS relay or Redis settings.

   ```dotenv
   PUBLIC_ORIGIN=https://calls.example.com
   HOST=127.0.0.1
   PORT=3000
   TURN_URLS=turn:relay.example.com:3478?transport=udp,turns:relay.example.com:5349?transport=tcp
   TURN_SECRET=replace-with-the-relay-shared-secret
   UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
   UPSTASH_REDIS_REST_TOKEN=replace-with-the-read-write-rest-token
   ```

4. Run `npm start` under your host's process manager. Point your HTTPS reverse proxy to `127.0.0.1:3000`. For example, with Caddy on the same host:

   ```caddyfile
   calls.example.com {
     reverse_proxy 127.0.0.1:3000
   }
   ```

5. On your actual devices and networks, verify incoming calls, sound in both directions, and video in both directions. Grant camera and microphone access when prompted.

Server restarts end calls and require both people to sign in again. Run a single process because call state and sessions live in process memory. WebRTC encrypts media in transit. The app host and its HTTPS configuration are part of the trust boundary.

## Private photo gallery

Add JPG, PNG, WebP, AVIF, or GIF files to the local `images/` folder. Reload the signed-in room to see them. Files display in alphabetical order, with numbers sorted naturally. Use JPEG or PNG for iPhone photos in HEIC format. The app serves photos only to signed-in accounts and does not commit them to GitHub.

The deployed gallery reads from the host's own `images/` folder. For a host that can mount private files, set `GALLERY_DIRECTORY` to that mount path. Local photos are not uploaded automatically, and the Render Free deployment displays the gallery placeholder until photos are available to the server.

For Render Free, the app also reads a plaintext secret file named `rowa-gallery.json` at startup. The file is a JSON object mapping numbered JPEG filenames to Base64 image data. In Render, open the web service → **Environment** → **Secret Files** → **Add Secret File**. Set its filename to `rowa-gallery.json`, paste the bundle contents, and save to redeploy. Keep the combined size of all secret files under Render's 1 MB limit. The bundle is served through the same signed-in gallery.

### Camera and relay troubleshooting

Use **Test camera** in the room to check camera access without opening the microphone or using a relay. On Safari for Mac, open **Safari → Settings → Websites → Camera**, allow ROWA Calls, and reload. During a video call, **Switch camera** requests the opposite-facing camera on phones and tablets, or another available video device on a laptop. The browser may briefly pause video while it releases the previous camera.

Video calls request 360p at 15 FPS and apply a 350 kbps video-sender hint where supported. When an ICE credential request fails, ROWA Calls can still attempt a direct WebRTC connection using STUN. The two networks must permit a direct connection. To explicitly skip a disabled relay without enabling a paid service, set `DIRECT_ONLY=true` in Render and redeploy. To re-enable a working relay, remove that variable. A relay account whose quota is exhausted must renew or be replaced before it can carry calls again. The app retries stalled media connections and refreshes temporary relay credentials during long calls. For Cloudflare TURN, remove the Metered variables and use the Cloudflare settings described above. Cloudflare can charge for bandwidth above its included allowance.
