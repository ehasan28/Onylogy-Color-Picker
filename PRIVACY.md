# Privacy Policy — Onylogy Color Picker

**Effective date:** May 26, 2026
**Last updated:** May 26, 2026

This privacy policy describes how the **Onylogy Color Picker** browser extension ("the extension", "we", "our") handles your information when you use it.

In one sentence: **Onylogy Color Picker collects no personal information, makes no network requests, and stores everything locally in your browser.**

---

## 1. Information we collect

**We do not collect any personal information.** Specifically, we do not collect:

- Personally identifiable information (name, email, phone, address)
- Authentication credentials of any kind
- Financial or payment information
- Health, fitness, or biometric information
- Personal communications (emails, messages, chats)
- Location data
- Web browsing history
- User activity, clicks, or keystrokes
- Website content from the pages you visit
- Device identifiers, IP addresses, or analytics

We do not collect this information because we do not transmit any data from your device. Everything the extension processes happens locally in your browser and never leaves it.

---

## 2. Information stored locally on your device

The extension stores the following data in your browser's local extension storage (`chrome.storage.local`) so that your preferences persist between sessions:

| What is stored | Why |
|---|---|
| **Recent picked colors** | The last 50 hex codes you picked, so they appear under "Recent" the next time you open the popup. Stored as a simple array of HEX strings. |
| **Last extracted palette** | The most recent website palette you extracted, so you can switch tabs and come back without re-running the extraction. Stored as an array of objects with hex, role, and usage statistics. |
| **Last picked color** | The single most recent color you picked, used to pre-populate the popup when you reopen it. Stored as a HEX string. |
| **Display preferences** | Your chosen default color format (HEX / RGB / HSL / OKLCH) and chosen default sampling size (1×1 / 3×3 / 5×5 / 9×9). |

This data:

- Lives only in your browser's local storage on your device
- Is **never** transmitted to us or any third party
- Is **not** synced across your devices (we do not use `chrome.storage.sync`)
- Is automatically deleted when you uninstall the extension
- Can be cleared at any time using the "Clear" button in the popup's Recent section, or by removing the extension from your browser

---

## 3. Permissions and how we use them

The extension requests three browser permissions. Each is used only for the purpose stated below.

### `activeTab`

**Used to:** read computed styles from the page, capture the visible viewport for the color sampler (via `chrome.tabs.captureVisibleTab`), and inspect element colors — but **only** on the tab you are currently on, and **only** after you explicitly trigger the extension (clicking the toolbar icon or pressing the `Alt+Shift+P` keyboard shortcut).

**Important:** the captured viewport image is processed entirely in your browser's memory to read pixel data. It is **never** saved to disk, sent to any server, or persisted in any way.

### `scripting`

**Used to:** programmatically inject the extension's content script into the tab you're currently on, when needed. This is necessary because tabs that were already open before you installed the extension don't have the content script — without this permission, you'd have to manually refresh every existing tab.

We **never** inject code into pages without your explicit action (clicking the toolbar icon or pressing the shortcut).

### `storage`

**Used to:** save your recent picked colors, last extracted palette, and display preferences locally on your device, so they persist between browser sessions. See section 2 above for the complete list.

### Permissions we explicitly do NOT request

For transparency, we want to highlight what the extension does **not** ask for:

- ❌ `<all_urls>` host permission (the "read and change all your data on the websites you visit" warning)
- ❌ `tabs` (we never read your list of open tabs)
- ❌ `cookies`
- ❌ `history`
- ❌ `webRequest` or `webRequestBlocking`
- ❌ `webNavigation`
- ❌ `identity`
- ❌ `bookmarks`
- ❌ `downloads`
- ❌ `geolocation`
- ❌ `notifications`
- ❌ `nativeMessaging`

---

## 4. Network requests

**The extension makes zero network requests.** It does not:

- Phone home for license checks
- Send telemetry, crash reports, or usage analytics
- Check for updates (Chrome handles updates through the Web Store)
- Load remote code, scripts, fonts, or stylesheets at runtime
- Make API calls to any service, ours or third-party
- Use beacons, pixels, fingerprinting, or any other tracking technology

You can verify this by inspecting the extension in Chrome DevTools' Network tab while using it, or by reading the open-source code at <https://github.com/ehasan28/onylogy-color-picker>.

---

## 5. Third-party services

We do not use any third-party services, SDKs, libraries, or APIs that transmit data. We do not share data with any third party — because we do not collect any data to share.

---

## 6. Data retention

Because all data stays on your device:

- **You** control retention. Locally stored data persists until you clear it or uninstall the extension.
- Uninstalling the extension automatically removes all locally stored data.
- The "Clear" button in the popup removes your recent colors immediately.

---

## 7. Children's privacy

The extension is not directed at children under 13. It does not knowingly collect any information from anyone — child or adult — because it does not collect any information at all.

---

## 8. Your rights

Since we do not collect, store on remote servers, or transmit any personal data:

- There is no remote account to access, modify, or delete.
- There is no data export to request — your data lives in your browser and you have full control of it.
- There is no consent to withdraw — we never sought any.

If you are subject to regulations like GDPR, CCPA, or similar, you can rest assured that this extension does not engage in any of the activities those regulations are designed to limit. We are not a "data controller" or "data processor" under those frameworks because no data ever leaves your device.

---

## 9. Security

Because the extension processes everything locally:

- There is no central database that could be breached.
- There is no transmission channel that could be intercepted.
- Your locally stored data is protected by the same browser sandbox protections that secure every other Chrome extension's storage.

The extension's source code is open and publicly auditable at <https://github.com/ehasan28/onylogy-color-picker>.

---

## 10. Changes to this policy

If we ever change how the extension handles data, we will:

1. Update this document with a new "Last updated" date at the top.
2. Bump the version number in the extension's manifest.
3. If the change involves collecting new data, request fresh permissions through the Chrome Web Store, which will require you to re-accept the extension before the update applies.

Past versions of this policy are available in the Git history at <https://github.com/ehasan28/onylogy-color-picker/commits/main/PRIVACY.md>.

---

## 11. Contact

If you have any questions or concerns about this privacy policy or the extension's privacy practices:

- **Open an issue:** <https://github.com/ehasan28/onylogy-color-picker/issues>
- **Email:** ehasan.artificial@gmail.com
- **Author:** [Ehasanul Haque](https://github.com/ehasan28)
- **Studio:** [Onylogy Studio](https://onylogy.com)

---

<sub>Onylogy Color Picker is a free, open-source Chromium extension published by Onylogy Studio. Source code is available under the MIT License at <https://github.com/ehasan28/onylogy-color-picker>.</sub>
