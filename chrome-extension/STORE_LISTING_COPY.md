# SanitiseAI - Chrome Web Store Copy

Use this copy as a base for Chrome Web Store fields.

## Short description
Sanitise sensitive text before sending prompts to AI tools.

## Detailed description
Use Quick sanitise in the extension popup to review text before pasting it into an AI chat. A website can already see drafts typed directly into its editor.

It adds a lightweight sanitise action to supported AI chat composers so you can anonymise names, emails, phone numbers, addresses, organisations, and other sensitive entities before sending.

Key features:
- One-click sanitisation in supported AI chat pages.
- Automatic mode is off by default. When enabled, supported form submissions resume without a review step. Some send controls bypass the extension.
- Context menu action for selected text in an editable prompt.
- Info tooltip with category counts, without repeating raw sensitive values.
- Privacy-first positioning with no prompt content storage.

Supported sites:
- chat.openai.com
- chatgpt.com
- claude.ai
- gemini.google.com
- perplexity.ai

How it works:
1. Paste an excerpt into Quick sanitise or a supported prompt editor.
2. Click Sanitise to send it to the SanitiseAI API over HTTPS.
3. Check the result for missed details before pasting or sending it.

## Privacy disclosure text (for listing form)
The extension checks editor state on supported sites to place the button. It sends chosen text, which may include personal data or credentials, to https://sanitiseai.com/api/anonymize on manual action or a supported submission in Automatic mode. The API processes text without saving prompt history. A daily hash based on IP address and browser information is used for rate limits. Browser storage saves the automatic-mode preference. The extension has no advertising or analytics scripts.

Privacy Policy URL:
https://sanitiseai.com/privacy

## Single purpose statement
SanitiseAI has one clear purpose: anonymise sensitive text in prompts before the prompt is sent to external AI tools.
